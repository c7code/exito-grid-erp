import { useEffect, useState } from 'react';
import { Zap, ListChecks, ArrowDownCircle, ArrowUpCircle, Paperclip, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const QUICK_ORIGIN = 'lancamento_rapido';
const selectCls = 'w-full h-10 rounded-md border border-slate-200 bg-white px-3 text-sm';
const brl = (v: any) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

interface Props {
  /** Chamado apos salvar/classificar para o Financeiro recarregar os dados. */
  onChanged?: () => void;
}

export default function QuickCashEntry({ onChanged }: Props) {
  const [openNew, setOpenNew] = useState(false);
  const [openPending, setOpenPending] = useState(false);
  const [saving, setSaving] = useState(false);

  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [costCenter, setCostCenter] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const todayStr = () => {
    const d = new Date();
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  };
  const [date, setDate] = useState(todayStr());

  const [costCenters, setCostCenters] = useState<any[]>([]);
  const [works, setWorks] = useState<any[]>([]);
  const [pending, setPending] = useState<any[]>([]);
  const [classifyId, setClassifyId] = useState<string | null>(null);
  const [clsCenter, setClsCenter] = useState('');
  const [clsWork, setClsWork] = useState('');

  const loadPending = async () => {
    try {
      const all = await api.getPayments();
      const list = (Array.isArray(all) ? all : []).filter(
        (p: any) => p.financialOrigin === QUICK_ORIGIN && !p.costCenter,
      );
      list.sort((a: any, b: any) => +new Date(b.createdAt) - +new Date(a.createdAt));
      setPending(list);
    } catch { /* silencioso */ }
  };

  useEffect(() => {
    api.getCostCenters().then((c: any) => setCostCenters((Array.isArray(c) ? c : []).filter((x: any) => x.isActive !== false))).catch(() => {});
    api.getWorks().then((w: any) => setWorks(Array.isArray(w) ? w : [])).catch(() => {});
    loadPending();
  }, []);

  const resetForm = () => { setAmount(''); setDescription(''); setCostCenter(''); setFile(null); setDate(todayStr()); };

  const handleSave = async () => {
    const value = parseFloat(amount.replace(/\./g, '').replace(',', '.'));
    if (!value || value <= 0) return toast.error('Informe o valor.');
    if (!description.trim()) return toast.error('Escreva uma descrição curta.');
    setSaving(true);
    try {
      const now = new Date((date || todayStr()) + 'T12:00:00').toISOString();
      const created = await api.createPayment({
        type,
        amount: value,
        description: description.trim(),
        category: 'other',
        status: 'paid',
        paidAmount: value,
        paidAt: now,
        dueDate: now,
        costCenter: costCenter || undefined,
        financialOrigin: QUICK_ORIGIN,
      });
      if (file && created?.id) {
        try { await api.uploadPaymentInvoice(created.id, file); }
        catch { toast.warning('Lançamento salvo, mas o anexo falhou.'); }
      }
      toast.success(type === 'expense' ? 'Saída registrada!' : 'Entrada registrada!');
      resetForm();
      setOpenNew(false);
      await loadPending();
      onChanged?.();
    } catch {
      toast.error('Erro ao salvar o lançamento.');
    } finally {
      setSaving(false);
    }
  };

  const handleClassify = async (p: any) => {
    if (!clsCenter) return toast.error('Escolha o centro de custo.');
    try {
      // O backend zera campos ausentes (datas/vinculos), entao reenviamos os existentes.
      await api.updatePayment(p.id, {
        costCenter: clsCenter,
        workId: clsWork || p.workId || null,
        clientId: p.clientId || null,
        supplierId: p.supplierId || null,
        employeeId: p.employeeId || null,
        measurementId: p.measurementId || null,
        dueDate: p.dueDate || null,
        paidAt: p.paidAt || null,
        billingDate: p.billingDate || null,
        scheduledPaymentDate: p.scheduledPaymentDate || null,
      });
      toast.success('Lançamento classificado!');
      setClassifyId(null); setClsCenter(''); setClsWork('');
      await loadPending();
      onChanged?.();
    } catch {
      toast.error('Erro ao classificar.');
    }
  };

  return (
    <>
      <Button className="bg-amber-500 hover:bg-amber-600 text-white" onClick={() => setOpenNew(true)}>
        <Zap className="w-4 h-4 mr-2" /> Lançamento rápido
      </Button>
      <Button variant="outline" onClick={() => { loadPending(); setOpenPending(true); }}>
        <ListChecks className="w-4 h-4 mr-2" /> A classificar
        {pending.length > 0 && (
          <span className="ml-2 rounded-full bg-amber-500 text-white text-xs px-2 py-0.5">{pending.length}</span>
        )}
      </Button>

      {/* ── Novo lançamento rápido ── */}
      <Dialog open={openNew} onOpenChange={setOpenNew}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader><DialogTitle>Lançamento rápido</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant={type === 'expense' ? 'default' : 'outline'}
                className={type === 'expense' ? 'bg-red-600 hover:bg-red-700' : ''} onClick={() => setType('expense')}>
                <ArrowDownCircle className="w-4 h-4 mr-2" /> Saída
              </Button>
              <Button type="button" variant={type === 'income' ? 'default' : 'outline'}
                className={type === 'income' ? 'bg-emerald-600 hover:bg-emerald-700' : ''} onClick={() => setType('income')}>
                <ArrowUpCircle className="w-4 h-4 mr-2" /> Entrada
              </Button>
            </div>
            <div>
              <Label>Valor (R$)</Label>
              <Input inputMode="decimal" placeholder="0,00" value={amount} autoFocus
                onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div>
              <Label>Data</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div>
              <Label>O que foi?</Label>
              <Input placeholder="Ex: almoço equipe, material elétrico, pix cliente João" value={description}
                onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div>
              <Label>Centro de custo (opcional)</Label>
              <select className={selectCls} value={costCenter} onChange={(e) => setCostCenter(e.target.value)}>
                <option value="">Classificar depois</option>
                {costCenters.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <Label>Anexo (opcional)</Label>
              <label className="flex items-center gap-2 text-sm text-slate-600 border border-dashed rounded-md px-3 py-2 cursor-pointer">
                <Paperclip className="w-4 h-4" />
                <span className="truncate">{file ? file.name : 'Foto ou documento'}</span>
                <input type="file" accept="image/*,application/pdf" className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] || null)} />
              </label>
            </div>
            <Button className="w-full" disabled={saving} onClick={handleSave}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Salvar'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Pendentes de classificacao ── */}
      <Dialog open={openPending} onOpenChange={setOpenPending}>
        <DialogContent className="sm:max-w-[560px] max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Lançamentos a classificar ({pending.length})</DialogTitle></DialogHeader>
          {pending.length === 0 && <p className="text-sm text-slate-500">Nada pendente.</p>}
          <div className="space-y-2">
            {pending.map((p) => (
              <div key={p.id} className="border rounded-md p-3 text-sm">
                <div className="flex justify-between gap-2">
                  <div>
                    <p className="font-medium text-slate-900">{p.description}</p>
                    <p className="text-xs text-slate-500">{new Date(p.paidAt || p.createdAt).toLocaleDateString('pt-BR')}</p>
                  </div>
                  <div className="text-right">
                    <p className={p.type === 'income' ? 'font-semibold text-emerald-600' : 'font-semibold text-red-600'}>
                      {p.type === 'income' ? '+' : '-'} {brl(p.amount)}
                    </p>
                    <Button size="sm" variant="outline" className="mt-1 h-7"
                      onClick={() => { setClassifyId(classifyId === p.id ? null : p.id); setClsCenter(''); setClsWork(''); }}>
                      Classificar
                    </Button>
                  </div>
                </div>
                {classifyId === p.id && (
                  <div className="mt-3 space-y-2">
                    <select className={selectCls} value={clsCenter} onChange={(e) => setClsCenter(e.target.value)}>
                      <option value="">Centro de custo...</option>
                      {costCenters.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                    </select>
                    <select className={selectCls} value={clsWork} onChange={(e) => setClsWork(e.target.value)}>
                      <option value="">Obra (opcional)</option>
                      {works.map((w) => <option key={w.id} value={w.id}>{w.title || w.name || w.id}</option>)}
                    </select>
                    <Button size="sm" className="w-full" onClick={() => handleClassify(p)}>Confirmar</Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
