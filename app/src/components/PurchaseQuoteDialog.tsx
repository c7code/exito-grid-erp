import { useEffect, useState, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Loader2, Copy, MessageCircle, RefreshCw, ShoppingCart, Trash2, Lock, Unlock } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/api';

const brl = (v: number) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const STATUS: Record<string, { label: string; cls: string }> = {
  open: { label: 'Em preenchimento', cls: 'bg-amber-100 text-amber-700' },
  done: { label: 'Comprador concluiu', cls: 'bg-green-100 text-green-700' },
  closed: { label: 'Encerrada', cls: 'bg-slate-200 text-slate-600' },
};

export default function PurchaseQuoteDialog({ proposal, open, onClose }: { proposal: any; open: boolean; onClose: () => void }) {
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [buyer, setBuyer] = useState('');
  const [creating, setCreating] = useState(false);
  const [showRef, setShowRef] = useState(false);

  const load = useCallback(async () => {
    if (!proposal?.id) return;
    setLoading(true);
    try { setList(await api.getPurchaseRequests(proposal.id)); } catch { toast.error('Erro ao carregar cotações'); }
    setLoading(false);
  }, [proposal?.id]);

  useEffect(() => { if (open) load(); }, [open, load]);

  const create = async () => {
    setCreating(true);
    try { await api.createPurchaseRequest(proposal.id, buyer.trim() || undefined, showRef); setBuyer(''); await load(); toast.success('Link gerado!'); }
    catch (e: any) { toast.error(e?.response?.data?.message || 'Erro ao gerar link'); }
    setCreating(false);
  };

  const linkOf = (r: any) => `${window.location.origin}/compras/${r.token}`;
  const copy = (r: any) => { navigator.clipboard.writeText(linkOf(r)); toast.success('Link copiado!'); };
  const whats = (r: any) => {
    const msg = `Olá${r.buyerName ? ' ' + r.buyerName : ''}! Preciso que você cotie os itens da obra "${r.title}". Abra o link e coloque o preço de cada item: ${linkOf(r)}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
  };
  const toggleRef = async (r: any) => { await api.updatePurchaseRequestSettings(r.id, { showReferencePrice: !r.showReferencePrice }); load(); };
  const setStatus = async (r: any, status: string) => { await api.setPurchaseRequestStatus(r.id, status); load(); };
  const remove = async (r: any) => { if (!confirm('Excluir esta cotação e os preços informados?')) return; await api.deletePurchaseRequest(r.id); load(); };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-4xl max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-teal-600 rounded-lg flex items-center justify-center"><ShoppingCart className="w-5 h-5 text-white" /></div>
            <div>
              <DialogTitle>Cotação de compras</DialogTitle>
              <DialogDescription>{proposal?.proposalNumber} — {proposal?.title}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="border rounded-xl p-3 bg-slate-50 flex flex-col sm:flex-row gap-2 sm:items-center flex-wrap">
          <Input placeholder="Nome do comprador (opcional, ex.: Pai)" value={buyer} onChange={(e) => setBuyer(e.target.value)} className="sm:max-w-xs bg-white" />
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input type="checkbox" checked={showRef} onChange={(e) => setShowRef(e.target.checked)} className="w-4 h-4" />
            Mostrar meu valor orçado ao comprador (referência)
          </label>
          <Button onClick={create} disabled={creating} className="bg-emerald-600 hover:bg-emerald-700 gap-2">
            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShoppingCart className="w-4 h-4" />} Gerar novo link
          </Button>
          <Button variant="ghost" size="sm" onClick={load} className="sm:ml-auto gap-1"><RefreshCw className="w-4 h-4" /> Atualizar</Button>
        </div>

        {loading && list.length === 0 && <div className="py-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-slate-400" /></div>}
        {!loading && list.length === 0 && <p className="text-center text-slate-500 py-6 text-sm">Nenhum link gerado ainda. Gere um e envie para quem vai comprar.</p>}

        {list.map((r) => {
          const s = r.summary || {};
          const st = STATUS[r.status] || STATUS.open;
          return (
            <div key={r.id} className="border rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className={st.cls + ' border-0'}>{st.label}</Badge>
                <span className="text-sm text-slate-600">{r.buyerName || 'Comprador'} · {s.pricedCount}/{s.itemCount} itens com preço</span>
                <div className="ml-auto flex gap-1 flex-wrap">
                  <Button size="sm" variant="outline" className="gap-1" onClick={() => copy(r)}><Copy className="w-3.5 h-3.5" /> Copiar link</Button>
                  <Button size="sm" className="gap-1 bg-green-600 hover:bg-green-700" onClick={() => whats(r)}><MessageCircle className="w-3.5 h-3.5" /> WhatsApp</Button>
                  {r.status === 'closed'
                    ? <Button size="sm" variant="outline" className="gap-1" onClick={() => setStatus(r, 'open')}><Unlock className="w-3.5 h-3.5" /> Reabrir</Button>
                    : <Button size="sm" variant="outline" className="gap-1" onClick={() => setStatus(r, 'closed')}><Lock className="w-3.5 h-3.5" /> Encerrar</Button>}
                  <Button size="sm" variant="ghost" className="text-red-500" onClick={() => remove(r)}><Trash2 className="w-3.5 h-3.5" /></Button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer w-fit">
                <input type="checkbox" checked={!!r.showReferencePrice} onChange={() => toggleRef(r)} className="w-4 h-4" />
                Comprador vê meu valor orçado como referência
                <span className={r.showReferencePrice ? 'text-amber-600 text-xs font-medium' : 'text-green-600 text-xs font-medium'}>{r.showReferencePrice ? '(visível)' : '(oculto)'}</span>
              </label>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                <div className="bg-slate-50 rounded-lg p-2"><div className="text-slate-500 text-xs">Orçado (venda)</div><b>{brl(s.totalSold)}</b></div>
                <div className="bg-slate-50 rounded-lg p-2"><div className="text-slate-500 text-xs">Custo informado</div><b>{brl(s.totalCost)}</b></div>
                <div className="bg-slate-50 rounded-lg p-2"><div className="text-slate-500 text-xs">Margem (itens cotados)</div><b className={s.marginValue >= 0 ? 'text-green-600' : 'text-red-600'}>{brl(s.marginValue)}</b></div>
                <div className="bg-slate-50 rounded-lg p-2"><div className="text-slate-500 text-xs">Margem %</div><b className={s.marginValue >= 0 ? 'text-green-600' : 'text-red-600'}>{Number(s.marginPercent || 0).toFixed(1)}%</b></div>
              </div>

              {(s.categoryTotals || []).length > 0 && (
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="text-slate-500 self-center">Itens avulsos por categoria:</span>
                  {s.categoryTotals.map((c: any) => (
                    <span key={c.category} className="bg-blue-50 text-blue-700 rounded-full px-2.5 py-1 font-medium">{c.category}: {brl(c.total)}</span>
                  ))}
                  {s.extraCost > 0 && <span className="bg-amber-50 text-amber-700 rounded-full px-2.5 py-1 font-medium">Custos extras (sem vínculo): {brl(s.extraCost)}</span>}
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-xs text-slate-500 border-b">
                    <th className="py-1.5 pr-2">Item</th><th className="pr-2 text-right">Qtd</th><th className="pr-2 text-right">Orçado</th><th className="pr-2 text-right">Custo</th><th className="pr-2 text-right">Diferença</th><th>Fornecedor</th>
                  </tr></thead>
                  <tbody>
                    {r.items.map((i: any) => {
                      const sold = Number(i.soldUnitPrice) * Number(i.quantity);
                      const extra = !!i.addedByBuyer;
                      const parentDesc = i.linkedItemId ? r.items.find((x: any) => x.id === i.linkedItemId)?.description : null;
                      const has = i.costUnitPrice !== null && i.costUnitPrice !== undefined;
                      const cost = has ? Number(i.costUnitPrice) * Number(i.quantity) : 0;
                      const diff = sold - cost;
                      return (
                        <tr key={i.id} className="border-b last:border-0">
                          <td className="py-1.5 pr-2 max-w-[260px]">{i.description}{extra && (<><span className="ml-1 text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded align-middle">avulso{i.category ? ' · ' + i.category : ''}</span>{parentDesc && <div className="text-[11px] text-slate-400">parte de: {parentDesc}</div>}{!parentDesc && <div className="text-[11px] text-slate-400">custo extra</div>}</>)}</td>
                          <td className="pr-2 text-right whitespace-nowrap">{Number(i.quantity)} {i.unit}</td>
                          <td className="pr-2 text-right whitespace-nowrap">{extra ? <span className="text-slate-300">—</span> : brl(sold)}</td>
                          <td className="pr-2 text-right whitespace-nowrap">{has ? brl(cost) : <span className="text-slate-300">—</span>}</td>
                          <td className={`pr-2 text-right whitespace-nowrap ${!has || extra ? 'text-slate-300' : diff >= 0 ? 'text-green-600' : 'text-red-600'}`}>{has && !extra ? brl(diff) : '—'}</td>
                          <td className="text-slate-500 text-xs">{i.supplier || ''}{i.notes ? ` · ${i.notes}` : ''}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </DialogContent>
    </Dialog>
  );
}
