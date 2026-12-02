import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomBytes } from 'crypto';
import { PurchaseRequest, PurchaseRequestItem } from './purchase-request.entity';
import { Proposal } from '../proposals/proposal.entity';

const num = (v: any) => (v === null || v === undefined || v === '' ? null : Number(v));

@Injectable()
export class PurchaseRequestsService {
  constructor(
    @InjectRepository(PurchaseRequest) private reqRepo: Repository<PurchaseRequest>,
    @InjectRepository(PurchaseRequestItem) private itemRepo: Repository<PurchaseRequestItem>,
    @InjectRepository(Proposal) private proposalRepo: Repository<Proposal>,
  ) {}

  // ── ADMIN ──────────────────────────────────────────────────────────────
  async create(proposalId: string, buyerName?: string, showReferencePrice = false) {
    const proposal = await this.proposalRepo.findOne({ where: { id: proposalId }, relations: ['items'] });
    if (!proposal) throw new NotFoundException('Proposta não encontrada');
    const leaf = (proposal.items || []).filter((i: any) => !i.isBundleParent);
    if (leaf.length === 0) throw new BadRequestException('A proposta não tem itens');

    const request = await this.reqRepo.save(this.reqRepo.create({
      proposalId,
      token: randomBytes(18).toString('hex'),
      title: proposal.title,
      buyerName: buyerName || null,
      showReferencePrice: !!showReferencePrice,
      status: 'open',
    }));
    await this.itemRepo.save(leaf.map((i: any, idx: number) => this.itemRepo.create({
      requestId: request.id,
      proposalItemId: i.id,
      description: i.description,
      unit: i.unit,
      quantity: Number(i.quantity || 1),
      soldUnitPrice: Number(i.overridePrice ?? i.unitPrice ?? 0),
      sortOrder: idx,
    })));
    return this.findOne(request.id);
  }

  async listByProposal(proposalId: string) {
    const list = await this.reqRepo.find({ where: { proposalId }, order: { createdAt: 'DESC' } });
    return Promise.all(list.map((r) => this.findOne(r.id)));
  }

  async findOne(id: string) {
    const r = await this.reqRepo.findOne({ where: { id }, relations: ['items'] });
    if (!r) throw new NotFoundException('Cotação não encontrada');
    r.items = (r.items || []).sort((a, b) => a.sortOrder - b.sortOrder);
    const priced = r.items.filter((i) => i.costUnitPrice !== null && i.costUnitPrice !== undefined);
    const totalSold = r.items.reduce((s, i) => s + Number(i.soldUnitPrice) * Number(i.quantity), 0);
    const totalCost = priced.reduce((s, i) => s + Number(i.costUnitPrice) * Number(i.quantity), 0);
    const soldPriced = priced.reduce((s, i) => s + Number(i.soldUnitPrice) * Number(i.quantity), 0);
    return {
      ...r,
      summary: {
        itemCount: r.items.length,
        pricedCount: priced.length,
        totalSold,
        totalCost,
        marginValue: soldPriced - totalCost,
        marginPercent: soldPriced > 0 ? ((soldPriced - totalCost) / soldPriced) * 100 : 0,
      },
    };
  }

  async setStatus(id: string, status: string) {
    if (!['open', 'done', 'closed'].includes(status)) throw new BadRequestException('Status inválido');
    const r = await this.reqRepo.findOne({ where: { id } });
    if (!r) throw new NotFoundException('Cotação não encontrada');
    r.status = status;
    await this.reqRepo.save(r);
    return this.findOne(id);
  }

  async setSettings(id: string, data: { showReferencePrice?: boolean; buyerName?: string }) {
    const r = await this.reqRepo.findOne({ where: { id } });
    if (!r) throw new NotFoundException('Cotação não encontrada');
    if (data.showReferencePrice !== undefined) r.showReferencePrice = !!data.showReferencePrice;
    if (data.buyerName !== undefined) r.buyerName = data.buyerName || (null as any);
    await this.reqRepo.save(r);
    return this.findOne(id);
  }

  async remove(id: string) {
    await this.itemRepo.delete({ requestId: id });
    await this.reqRepo.delete({ id });
    return { ok: true };
  }

  // ── PÚBLICO (comprador) — não expõe preço de venda ──────────────────────
  private async byToken(token: string) {
    const r = await this.reqRepo.findOne({ where: { token }, relations: ['items'] });
    if (!r) throw new NotFoundException('Link inválido');
    return r;
  }

  async publicGet(token: string) {
    const r = await this.byToken(token);
    return {
      title: r.title,
      buyerName: r.buyerName,
      status: r.status,
      readOnly: r.status === 'closed',
      showReferencePrice: !!r.showReferencePrice,
      items: (r.items || []).sort((a, b) => a.sortOrder - b.sortOrder).map((i) => ({
        id: i.id,
        description: i.description,
        unit: i.unit,
        quantity: Number(i.quantity),
        referenceUnitPrice: r.showReferencePrice ? Number(i.soldUnitPrice) : null,
        costUnitPrice: num(i.costUnitPrice),
        supplier: i.supplier,
        notes: i.notes,
        bought: i.bought,
      })),
    };
  }

  async publicUpdateItem(token: string, itemId: string, data: any) {
    const r = await this.byToken(token);
    if (r.status === 'closed') throw new BadRequestException('Esta cotação foi encerrada');
    const item = (r.items || []).find((i) => i.id === itemId);
    if (!item) throw new NotFoundException('Item não encontrado');
    if ('costUnitPrice' in data) {
      const v = num(data.costUnitPrice);
      if (v !== null && (isNaN(v) || v < 0)) throw new BadRequestException('Preço inválido');
      item.costUnitPrice = v as any;
    }
    if ('supplier' in data) item.supplier = data.supplier ? String(data.supplier).slice(0, 120) : (null as any);
    if ('notes' in data) item.notes = data.notes ? String(data.notes).slice(0, 500) : (null as any);
    if ('bought' in data) item.bought = !!data.bought;
    await this.itemRepo.save(item);
    if (r.status === 'done') { r.status = 'open'; await this.reqRepo.save(r); }
    return { ok: true };
  }

  async publicFinish(token: string) {
    const r = await this.byToken(token);
    if (r.status === 'closed') throw new BadRequestException('Esta cotação foi encerrada');
    r.status = 'done';
    r.completedAt = new Date();
    await this.reqRepo.save(r);
    return { ok: true };
  }
}
