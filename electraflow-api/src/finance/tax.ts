import { Injectable, Controller, Get, Put, Body, Query, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Payment, PaymentType, PaymentStatus } from './payment.entity';
import { TaxSettings } from './tax-settings.entity';

const NUM_FIELDS = [
  'simplesRate', 'irpjPresumptionPct', 'csllPresumptionPct', 'pisRate', 'cofinsRate', 'issRate',
  'irpjRate', 'irpjAdditionalRate', 'irpjAdditionalMonthlyThreshold', 'csllRate',
];

@Injectable()
export class TaxService {
  constructor(
    @InjectRepository(TaxSettings) private settingsRepo: Repository<TaxSettings>,
    @InjectRepository(Payment) private paymentRepo: Repository<Payment>,
  ) {}

  async getSettings(): Promise<TaxSettings> {
    const rows = await this.settingsRepo.find({ order: { updatedAt: 'ASC' }, take: 1 });
    if (rows[0]) return this.normalize(rows[0]);
    return this.normalize(await this.settingsRepo.save(this.settingsRepo.create({})));
  }

  async updateSettings(data: Partial<TaxSettings>): Promise<TaxSettings> {
    const current = await this.getSettings();
    if (data.regime && ['simples', 'presumido', 'real'].includes(data.regime)) current.regime = data.regime;
    for (const f of NUM_FIELDS) {
      if (data[f] !== undefined && data[f] !== null && data[f] !== '' && !isNaN(Number(data[f]))) current[f] = Number(data[f]);
    }
    return this.normalize(await this.settingsRepo.save(current));
  }

  private normalize(s: TaxSettings): TaxSettings {
    for (const f of NUM_FIELDS) s[f] = Number(s[f]);
    return s;
  }

  /** Estimativa mensal de tributos. competence = 'YYYY-MM'. */
  async estimate(competence?: string) {
    const s = await this.getSettings();
    const comp = /^\d{4}-\d{2}$/.test(competence || '') ? competence! : new Date().toISOString().substring(0, 7);
    const [y, m] = comp.split('-').map(Number);
    const start = new Date(y, m - 1, 1);
    const end = new Date(y, m, 1);

    const payments = await this.paymentRepo
      .createQueryBuilder('p')
      .where('p.status != :cancelled', { cancelled: PaymentStatus.CANCELLED })
      .andWhere('COALESCE(p."paidAt", p."dueDate", p."createdAt") >= :start AND COALESCE(p."paidAt", p."dueDate", p."createdAt") < :end', { start, end })
      .getMany();

    const revenue = payments.filter((p) => p.type === PaymentType.INCOME).reduce((a, p) => a + Number(p.amount || 0), 0);
    // despesas operacionais (exclui impostos para nao contar duas vezes)
    const expenses = payments
      .filter((p) => p.type === PaymentType.EXPENSE && p.category !== ('tax' as any))
      .reduce((a, p) => a + Number(p.amount || 0), 0);

    const r2 = (n: number) => Math.round(n * 100) / 100;
    const lines: { name: string; base: number; rate: number; amount: number }[] = [];
    const notes: string[] = [];
    const line = (name: string, base: number, rate: number) => lines.push({ name, base: r2(base), rate, amount: r2((base * rate) / 100) });
    const irpjCsll = (lucroBase: number, label: string) => {
      const irpj = (lucroBase * s.irpjRate) / 100 + Math.max(0, lucroBase - s.irpjAdditionalMonthlyThreshold) * (s.irpjAdditionalRate / 100);
      lines.push({ name: `IRPJ (${s.irpjRate}% + adicional ${s.irpjAdditionalRate}% acima de R$ ${s.irpjAdditionalMonthlyThreshold.toLocaleString('pt-BR')}/mes) - ${label}`, base: r2(lucroBase), rate: s.irpjRate, amount: r2(irpj) });
    };

    if (s.regime === 'simples') {
      line('DAS (Simples Nacional)', revenue, s.simplesRate);
      notes.push('Aliquota efetiva informada manualmente. Ajuste conforme o anexo e a faixa (RBT12).');
    } else if (s.regime === 'presumido') {
      line('PIS (cumulativo)', revenue, s.pisRate);
      line('COFINS (cumulativo)', revenue, s.cofinsRate);
      if (s.issRate > 0) line('ISS (servicos)', revenue, s.issRate);
      const baseIrpj = (revenue * s.irpjPresumptionPct) / 100;
      irpjCsll(baseIrpj, `base presumida ${s.irpjPresumptionPct}%`);
      const baseCsll = (revenue * s.csllPresumptionPct) / 100;
      line(`CSLL - base presumida ${s.csllPresumptionPct}%`, baseCsll, s.csllRate);
      notes.push('IRPJ e CSLL sao apurados por trimestre; aqui e a estimativa mensal (adicional proporcional a R$ 20 mil/mes).');
      notes.push('Se houver retencoes na fonte nas notas, elas abatem o valor a pagar.');
    } else {
      line('PIS (nao cumulativo)', revenue, s.pisRate);
      line('COFINS (nao cumulativo)', revenue, s.cofinsRate);
      if (s.issRate > 0) line('ISS (servicos)', revenue, s.issRate);
      const lucro = Math.max(0, revenue - expenses);
      irpjCsll(lucro, 'lucro estimado = receitas - despesas do mes');
      line('CSLL - lucro estimado', lucro, s.csllRate);
      notes.push('Lucro Real: PIS/COFINS aqui sem creditos de insumos (valor maximo). IRPJ/CSLL usam receitas menos despesas lancadas.');
      notes.push('Confirme PIS 1,65% e COFINS 7,6% nas aliquotas ao usar este regime.');
    }

    const total = r2(lines.reduce((a, l) => a + l.amount, 0));
    return {
      competence: comp,
      regime: s.regime,
      revenue: r2(revenue),
      expenses: r2(expenses),
      lines,
      total,
      effectiveRate: revenue > 0 ? r2((total / revenue) * 100) : 0,
      notes,
      disclaimer: 'Estimativa gerencial. Nao substitui a apuracao do contador.',
    };
  }
}

@Controller('finance/tax')
@UseGuards(JwtAuthGuard)
export class TaxController {
  constructor(private taxService: TaxService) {}

  @Get('settings')
  getSettings() { return this.taxService.getSettings(); }

  @Put('settings')
  updateSettings(@Body() body: any) { return this.taxService.updateSettings(body); }

  @Get('estimate')
  estimate(@Query('competence') competence?: string) { return this.taxService.estimate(competence); }
}
