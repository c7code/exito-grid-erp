import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Loader2, CheckCircle2, AlertTriangle, ShoppingCart } from 'lucide-react';

const API_BASE = (() => {
  const c = import.meta.env.VITE_API_URL;
  if (c) { const r = c.replace(/\/+$/, ''); return r.endsWith('/api') ? r : r + '/api'; }
  return '/api';
})();

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const toNumber = (s: string): number | null => {
  const t = s.trim().replace(/[R$\s]/g, '');
  if (!t) return null;
  const n = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
  return isNaN(n) || n < 0 ? NaN : n;
};
const fmtInput = (n: number | null) => (n === null || n === undefined ? '' : String(n).replace('.', ','));

async function api(path: string, method = 'GET', body?: any) {
  const res = await fetch(`${API_BASE}/purchase-link/${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.message || 'Erro');
  }
  return res.json();
}

type Row = { ref: number | null; id: string; description: string; unit: string; quantity: number; price: string; supplier: string; notes: string; saved: 'idle' | 'saving' | 'ok' | 'error'; open: boolean };

export default function PublicPurchaseQuote() {
  const { token } = useParams();
  const [data, setData] = useState<any>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState('');
  const [finishing, setFinishing] = useState(false);
  const [finished, setFinished] = useState(false);
  const [filter, setFilter] = useState<'all' | 'pending'>('all');
  const timers = useRef<Record<string, any>>({});

  useEffect(() => {
    api(`${token}`).then((d) => {
      setData(d);
      setFinished(d.status === 'done');
      setRows(d.items.map((i: any) => ({
        ref: i.referenceUnitPrice ?? null, id: i.id, description: i.description, unit: i.unit || 'un', quantity: i.quantity,
        price: fmtInput(i.costUnitPrice), supplier: i.supplier || '', notes: i.notes || '', saved: 'idle', open: !!(i.supplier || i.notes),
      })));
    }).catch(() => setError('Link inválido ou expirado. Peça um novo link.'));
  }, [token]);

  const patchRow = (id: string, p: Partial<Row>) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...p } : r)));

  const save = async (r: Row, overrides: Partial<Row> = {}) => {
    const row = { ...r, ...overrides };
    const price = toNumber(row.price);
    if (Number.isNaN(price)) { patchRow(r.id, { saved: 'error' }); return; }
    patchRow(r.id, { saved: 'saving' });
    try {
      await api(`${token}/items/${r.id}`, 'PATCH', { costUnitPrice: price, supplier: row.supplier, notes: row.notes, bought: price !== null });
      patchRow(r.id, { saved: 'ok' });
      setFinished(false);
    } catch (e: any) {
      patchRow(r.id, { saved: 'error' });
      if (/encerrada/i.test(e.message)) setData((d: any) => ({ ...d, readOnly: true }));
    }
  };

  const clearRow = async (r: Row) => {
    if (!window.confirm('Apagar o preço e o fornecedor deste item?')) return;
    clearTimeout(timers.current[r.id]);
    patchRow(r.id, { price: '', supplier: '', notes: '', open: false });
    await save(r, { price: '', supplier: '', notes: '' });
  };

  // salva automaticamente ao parar de digitar
  const scheduleSave = (r: Row, p: Partial<Row>) => {
    const next = { ...r, ...p };
    patchRow(r.id, { ...p, saved: 'idle' });
    clearTimeout(timers.current[r.id]);
    timers.current[r.id] = setTimeout(() => save(next), 900);
  };

  const finish = async () => {
    setFinishing(true);
    try { await api(`${token}/finish`, 'POST'); setFinished(true); window.scrollTo({ top: 0, behavior: 'smooth' }); } catch { setError('Não foi possível concluir. Tente novamente.'); }
    setFinishing(false);
  };

  if (error && !data) return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
      <div className="text-center max-w-sm"><AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-3" /><p className="text-slate-700 text-lg">{error}</p></div>
    </div>
  );
  if (!data) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-amber-500" /></div>;

  const readOnly = data.readOnly;
  const suppliers = Array.from(new Set(rows.map((r) => r.supplier.trim()).filter(Boolean)));
  const filled = rows.filter((r) => toNumber(r.price) !== null && !Number.isNaN(toNumber(r.price))).length;
  const pct = rows.length ? Math.round((filled / rows.length) * 100) : 0;
  const totalCost = rows.reduce((s, r) => { const p = toNumber(r.price); return s + (p && !Number.isNaN(p) ? p * r.quantity : 0); }, 0);
  const shown = rows.filter((r) => filter === 'all' || toNumber(r.price) === null);

  return (
    <div className="min-h-screen bg-slate-50 pb-32">
      <div className="bg-slate-900 text-white px-4 py-4 sticky top-0 z-10 shadow">
        <div className="max-w-xl mx-auto">
          <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold uppercase tracking-wide"><ShoppingCart className="w-4 h-4" /> Cotação de compras</div>
          <h1 className="text-lg font-bold leading-tight mt-1">{data.title}</h1>
          {data.buyerName && <p className="text-slate-300 text-sm">Olá, {data.buyerName}!</p>}
          <div className="mt-3">
            <div className="flex justify-between text-sm mb-1"><span>{filled} de {rows.length} preenchidos</span><span className="font-semibold">{pct}%</span></div>
            <div className="h-2 bg-slate-700 rounded-full overflow-hidden"><div className="h-full bg-amber-400 transition-all" style={{ width: `${pct}%` }} /></div>
          </div>
        </div>
      </div>

      <datalist id="fornecedores">{suppliers.map((n) => <option key={n} value={n} />)}</datalist>
      <div className="max-w-xl mx-auto px-3 pt-4 space-y-3">
        {readOnly && <div className="bg-slate-200 text-slate-700 rounded-xl p-3 text-sm">Esta cotação foi encerrada. Só é possível visualizar.</div>}
        {finished && !readOnly && (
          <div className="bg-green-50 border border-green-200 text-green-800 rounded-xl p-3 text-sm flex gap-2"><CheckCircle2 className="w-5 h-5 shrink-0" /> Cotação enviada! Se precisar ajustar algum preço, é só alterar e ela é salva sozinha.</div>
        )}
        <p className="text-slate-600 text-sm px-1">Digite o <b>preço de 1 unidade</b> de cada item. Salva sozinho — não precisa apertar nada.</p>

        <div className="flex gap-2">
          <button onClick={() => setFilter('all')} className={`flex-1 py-2 rounded-lg text-sm font-medium border ${filter === 'all' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600'}`}>Todos ({rows.length})</button>
          <button onClick={() => setFilter('pending')} className={`flex-1 py-2 rounded-lg text-sm font-medium border ${filter === 'pending' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600'}`}>Faltam ({rows.length - filled})</button>
        </div>

        {shown.map((r) => {
          const p = toNumber(r.price);
          const invalid = Number.isNaN(p);
          const done = p !== null && !invalid;
          return (
            <div key={r.id} className={`bg-white rounded-2xl border-2 p-4 ${done ? 'border-green-300' : 'border-slate-200'}`}>
              <div className="flex justify-between gap-2">
                <p className="font-semibold text-slate-800 leading-snug">{r.description}</p>
                {done && <CheckCircle2 className="w-6 h-6 text-green-500 shrink-0" />}
              </div>
              <p className="text-slate-500 mt-1">Quantidade: <b className="text-slate-800 text-lg">{r.quantity} {r.unit}</b></p>
              {r.ref !== null && r.ref !== undefined && (
                <p className="mt-2 text-sm bg-blue-50 text-blue-800 rounded-lg px-3 py-2">Valor de referência: <b>{brl(r.ref)}</b> por {r.unit}</p>
              )}
              <label className="block text-sm text-slate-600 mt-3 mb-1">Preço de 1 {r.unit} (R$)</label>
              <input
                type="text" inputMode="decimal" placeholder="0,00" disabled={readOnly}
                value={r.price}
                onChange={(e) => scheduleSave(r, { price: e.target.value.replace(/[^0-9.,]/g, '') })}
                onBlur={() => { clearTimeout(timers.current[r.id]); if (r.saved === 'idle') save(r); }}
                className={`w-full h-14 text-2xl font-semibold px-4 rounded-xl border-2 outline-none focus:border-amber-500 ${invalid ? 'border-red-400' : 'border-slate-300'}`}
              />
              <div className="flex justify-between items-center mt-2 min-h-[24px] text-sm">
                <span className="text-slate-600">{done && r.quantity !== 1 ? <>Total: <b>{brl((p as number) * r.quantity)}</b></> : ''}</span>
                <span className={r.saved === 'ok' ? 'text-green-600' : r.saved === 'error' ? 'text-red-600' : 'text-slate-400'}>
                  {r.saved === 'saving' ? 'Salvando...' : r.saved === 'ok' ? '✓ Salvo' : r.saved === 'error' ? 'Erro ao salvar — confira o valor' : invalid ? 'Valor inválido' : ''}
                </span>
              </div>
              <label className="block text-sm text-slate-600 mt-3 mb-1">Fornecedor / loja (onde comprou)</label>
              <input list="fornecedores" placeholder="Ex.: Eletrocenter" disabled={readOnly} value={r.supplier}
                onChange={(e) => scheduleSave(r, { supplier: e.target.value })}
                className="w-full h-12 px-3 rounded-xl border border-slate-300 outline-none focus:border-amber-500" />
              {suppliers.length > 0 && !readOnly && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {suppliers.filter((n) => n !== r.supplier).slice(0, 6).map((n) => (
                    <button key={n} onClick={() => { patchRow(r.id, { supplier: n }); save(r, { supplier: n }); }}
                      className="px-3 py-1.5 rounded-full bg-slate-100 text-slate-700 text-sm active:bg-slate-200">{n}</button>
                  ))}
                </div>
              )}
              <label className="block text-sm text-slate-600 mt-3 mb-1">Observação (opcional)</label>
              <textarea rows={2} placeholder="Ex.: prazo de entrega, marca, condição de pagamento" disabled={readOnly} value={r.notes}
                onChange={(e) => scheduleSave(r, { notes: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:border-amber-500" />
              {!readOnly && (
                <div className="flex gap-2 mt-4">
                  <button onClick={() => { clearTimeout(timers.current[r.id]); save(r); }}
                    className="flex-1 h-12 rounded-xl bg-amber-500 text-white font-bold active:bg-amber-600">Salvar</button>
                  <button onClick={() => clearRow(r)} disabled={!r.price && !r.supplier && !r.notes}
                    className="h-12 px-5 rounded-xl border-2 border-red-300 text-red-600 font-semibold disabled:opacity-40 active:bg-red-50">Excluir</button>
                </div>
              )}
            </div>
          );
        })}
        {shown.length === 0 && <p className="text-center text-slate-500 py-8">🎉 Todos os itens foram preenchidos!</p>}
      </div>

      {!readOnly && (
        <div className="fixed bottom-0 inset-x-0 bg-white border-t shadow-lg p-3">
          <div className="max-w-xl mx-auto">
            <div className="flex justify-between text-sm text-slate-600 mb-2"><span>Total informado</span><b className="text-slate-900 text-base">{brl(totalCost)}</b></div>
            <button onClick={finish} disabled={finishing || filled === 0}
              className="w-full h-14 rounded-xl bg-green-600 text-white text-lg font-bold disabled:opacity-50 active:bg-green-700">
              {finishing ? 'Enviando...' : filled < rows.length ? `Enviar mesmo assim (${filled}/${rows.length})` : '✓ Terminei, enviar'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
