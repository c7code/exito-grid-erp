import { useEffect, useState } from 'react';
import { Landmark, Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Regime = 'simples' | 'presumido' | 'real';

const REGIMES: { value: Regime; label: string }[] = [
  { value: 'simples', label: 'Simples Nacional' },
  { value: 'presumido', label: 'Lucro Presumido' },
  { value: 'real', label: 'Lucro Real' },
];

// Aliquotas sugeridas ao trocar de regime (editaveis depois)
const DEFAULTS: Record<Regime, any> = {
  simples: {},
  presumido: { pisRate: 0.65, cofinsRate: 3, irpjPresumptionPct: 32, csllPresumptionPct: 32 },
  real: { pisRate: 1.65, cofinsRate: 7.6 },
};

const FIELDS: { key: string; label: string; regimes: Regime[] }[] = [
  { key: 'simplesRate', label: 'Alíquota efetiva Simples (%)', regimes: ['simples'] },
  { key: 'irpjPresumptionPct', label: 'Presunção IRPJ (%)', regimes: ['presumido'] },
  { key: 'csllPresumptionPct', label: 'Presunção CSLL (%)', regimes: ['presumido'] },
  { key: 'pisRate', label: 'PIS (%)', regimes: ['presumido', 'real'] },
  { key: 'cofinsRate', label: 'COFINS (%)', regimes: ['presumido', 'real'] },
  { key: 'issRate', label: 'ISS (%)', regimes: ['presumido', 'real'] },
  { key: 'irpjRate', label: 'IRPJ (%)', regimes: ['presumido', 'real'] },
  { key: 'irpjAdditionalRate', label: 'Adicional IRPJ (%)', regimes: ['presumido', 'real'] },
  { key: 'irpjAdditionalMonthlyThreshold', label: 'Limite adicional / mês (R$)', regimes: ['presumido', 'real'] },
  { key: 'csllRate', label: 'CSLL (%)', regimes: ['presumido', 'real'] },
];

const brl = (v: any) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

interface Props {
  onRegimeChange?: (regime: Regime) => void;
}

export default function TaxPanel({ onRegimeChange }: Props) {
  const [settings, setSettings] = useState<any>(null);
  const [competence, setCompetence] = useState(new Date().toISOString().substring(0, 7));
  const [estimate, setEstimate] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadEstimate = async (comp = competence) => {
    setLoading(true);
    try { setEstimate(await api.getTaxEstimate(comp)); } catch { setEstimate(null); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    api.getTaxSettings()
      .then((s: any) => { setSettings(s); onRegimeChange?.(s.regime); })
      .catch(() => toast.error('Não foi possível carregar a configuração tributária.'));
  }, []);

  useEffect(() => { if (settings) loadEstimate(); }, [competence, settings?.regime]);

  const chooseRegime = (r: Regime) => setSettings({ ...settings, ...DEFAULTS[r], regime: r });

  const save = async () => {
    setSaving(true);
    try {
      const s = await api.updateTaxSettings(settings);
      setSettings(s);
      onRegimeChange?.(s.regime);
      toast.success('Regime tributário salvo!');
      await loadEstimate();
    } catch {
      toast.error('Erro ao salvar o regime.');
    } finally { setSaving(false); }
  };

  if (!settings) {
    return <div className="flex items-center text-slate-500 text-sm"><Loader2 className="w-4 h-4 animate-spin mr-2" /> Carregando tributos...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2"><Landmark className="w-5 h-5" /> Tributos da empresa</h2>
          <p className="text-sm text-slate-500">Escolha o regime e o sistema ajusta a estimativa de impostos.</p>
        </div>
      </div>

      <div className="rounded-xl border bg-white p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {REGIMES.map((r) => (
            <Button key={r.value} type="button" variant={settings.regime === r.value ? 'default' : 'outline'}
              className={settings.regime === r.value ? 'bg-amber-600 hover:bg-amber-700' : ''}
              onClick={() => chooseRegime(r.value)}>
              {r.label}
            </Button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {FIELDS.filter((f) => f.regimes.includes(settings.regime)).map((f) => (
            <div key={f.key} className="space-y-1">
              <Label className="text-xs text-slate-600">{f.label}</Label>
              <Input inputMode="decimal" value={settings[f.key] ?? ''}
                onChange={(e) => setSettings({ ...settings, [f.key]: e.target.value.replace(',', '.') })} />
            </div>
          ))}
        </div>

        <Button onClick={save} disabled={saving}>
          {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />} Salvar regime e alíquotas
        </Button>
      </div>

      <div className="rounded-xl border bg-white p-4 space-y-3">
        <div className="flex items-end justify-between flex-wrap gap-2">
          <h3 className="font-semibold text-slate-900">Estimativa do mês</h3>
          <div>
            <Label className="text-xs text-slate-600">Competência</Label>
            <Input type="month" value={competence} onChange={(e) => setCompetence(e.target.value)} />
          </div>
        </div>

        {loading && <Loader2 className="w-4 h-4 animate-spin" />}
        {estimate && (
          <>
            <div className="grid grid-cols-3 gap-3 text-sm">
              <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Receita</p><p className="font-semibold text-emerald-600">{brl(estimate.revenue)}</p></div>
              <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Tributos estimados</p><p className="font-semibold text-red-600">{brl(estimate.total)}</p></div>
              <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Carga efetiva</p><p className="font-semibold">{estimate.effectiveRate}%</p></div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-slate-500 border-b"><th className="py-2">Tributo</th><th>Base</th><th>Alíq.</th><th className="text-right">Valor</th></tr></thead>
                <tbody>
                  {estimate.lines.map((l: any, i: number) => (
                    <tr key={i} className="border-b last:border-0">
                      <td className="py-2 pr-2">{l.name}</td><td>{brl(l.base)}</td><td>{l.rate}%</td>
                      <td className="text-right font-medium">{brl(l.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="text-xs text-slate-500 list-disc pl-4 space-y-1">
              {estimate.notes.map((n: string, i: number) => <li key={i}>{n}</li>)}
              <li className="font-medium">{estimate.disclaimer}</li>
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
