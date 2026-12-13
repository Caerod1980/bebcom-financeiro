import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Wallet, TrendingUp, AlertTriangle, SlidersHorizontal, BarChart3, CalendarClock, ArrowLeftRight, Trophy, Activity, Target, Receipt } from 'lucide-react';
import { questionLibrary, buildQuestion } from './iaQuestionLibrary';

const icons = { FC: Wallet, TM: TrendingUp, RO: AlertTriangle, CD: SlidersHorizontal, DRE: BarChart3, CP: CalendarClock, CT: ArrowLeftRight, RF: Trophy, SF: Activity, PD: Target, MOV: Receipt };
const months = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const fieldClass = 'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800';
const localDate = (d) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const isYear = (p) => p.startsWith('ano');
const isMonth = (p) => p.startsWith('mês');
const isDate = (p) => p.startsWith('data');

function prepare(query, values, today) {
  if (!query) return '';
  const rules = query.rules || {};
  const formatted = { ...values };
  const periods = [];
  for (const p of query.parameters) {
    const v = String(values[p] || '').trim();
    if (!v) throw new Error(`Preencha: ${p}.`);
    if (isYear(p)) {
      const y = Number(v);
      if (!/^\d{4}$/.test(v) || y < (rules.minYear || 2021) || (!rules.allowFuture && y > today.getFullYear())) throw new Error('Ano fora do intervalo permitido.');
    }
    if (isMonth(p)) {
      const suffix = p.slice(3);
      const y = Number(values['ano' + suffix] || values.ano);
      const m = months.indexOf(v);
      if (m < 0 || !y) throw new Error('Selecione mês e ano.');
      const index = y * 12 + m;
      const current = today.getFullYear() * 12 + today.getMonth();
      if ((!rules.allowFuture && index > current) || (rules.closedMonths && index >= current)) throw new Error('Selecione uma competência permitida.');
      periods.push({ y, m, index });
    }
    if (isDate(p)) {
      const d = new Date(v + 'T00:00:00');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(d.getTime()) || localDate(d) !== v || (!rules.allowFuture && v > localDate(today))) throw new Error('Data inválida ou futura.');
      formatted[p] = v.split('-').reverse().join('/');
    }
    if (p === 'percentual') {
      if (!/^\d+(,\d+|\.\d+)?$/.test(v) || Number(v.replace(',','.')) <= 0 || Number(v.replace(',','.')) > 100) throw new Error('Informe um percentual maior que zero e até 100.');
      formatted[p] = v.replace('.', ',');
    }
  }
  if (values['data inicial'] && values['data final'] && values['data inicial'] > values['data final']) throw new Error('A data final deve ser igual ou posterior à inicial.');
  if (rules.sameYear && periods.length === 2 && periods[0].y !== periods[1].y) throw new Error('Selecione períodos do mesmo ano.');
  if (rules.ascending && periods.length === 2 && periods[0].index >= periods[1].index) throw new Error('O período analisado deve ser posterior ao período base.');
  if (query.parameters.includes('N')) {
    const n = Number(values.N);
    if (!Number.isInteger(n) || n < 1 || n > 31 || periods.some(({y,m}) => n > new Date(y,m+1,0).getDate() || (y === today.getFullYear() && m === today.getMonth() && n > today.getDate()))) throw new Error('Dia de corte inválido para os períodos selecionados.');
  }
  return buildQuestion(query, formatted);
}

export default function IAQuestionLibrary({ onSelect, disabled = false }) {
  const [open, setOpen] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [queryId, setQueryId] = useState('');
  const [values, setValues] = useState({});
  const today = new Date();
  const category = questionLibrary.find(g => g.id === categoryId);
  const query = category?.questions.find(q => q.id === queryId);
  const rules = query?.rules || {};
  let preview = '', error = '';
  if (query) { try { preview = prepare(query, values, today); } catch (e) { error = e.message; } }
  const setField = (p,v) => setValues(prev => ({ ...prev, [p]: v }));
  const minYear = rules.minYear || 2021;
  const maxYear = today.getFullYear() + (rules.allowFuture ? 5 : 0);
  const years = Array.from({length: Math.max(0,maxYear-minYear+1)}, (_,i) => String(maxYear-i));
  return (
    <section className="mb-4 rounded-xl border border-amber-200 bg-white">
      <button type="button" aria-expanded={open} onClick={() => setOpen(v => !v)} className="flex w-full items-center gap-3 rounded-xl bg-amber-50 px-4 py-3 text-left text-amber-800">
        <BookOpen className="h-5 w-5 shrink-0" />
        <span className="flex-1"><span className="block text-sm font-semibold">Biblioteca de consultas</span><span className="block text-xs">Perguntas oficiais da IA Bebcom</span></span>
        {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </button>
      {open && <div className="space-y-4 p-3 sm:p-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {questionLibrary.map(g => { const Icon = icons[g.id] || BookOpen; return <button key={g.id} type="button" aria-pressed={categoryId === g.id} onClick={() => { setCategoryId(g.id); setQueryId(''); setValues({}); }} className={`flex min-w-0 flex-col items-center gap-2 rounded-xl border p-3 text-center text-xs ${categoryId === g.id ? 'border-amber-400 bg-amber-50 text-amber-800' : 'border-gray-200 text-gray-700 hover:bg-gray-50'}`}><Icon className="h-5 w-5 text-amber-600"/><span>{g.label}</span></button>; })}
        </div>
        {category && <label className="block space-y-1 text-sm font-medium text-gray-700">Consulta<select className={fieldClass} value={queryId} onChange={e => {setQueryId(e.target.value);setValues({});}}><option value="">Selecione uma pergunta</option>{category.questions.map(q => <option key={q.id} value={q.id}>{q.label}</option>)}</select></label>}
        {query && <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {query.parameters.map(p => { const choices = rules.choices?.[p] || (isMonth(p) ? months : isYear(p) ? years : null); return <label key={p} className="min-w-0 space-y-1 text-sm font-medium text-gray-700"><span className="block capitalize">{p === 'N' ? 'Dia de corte' : p === 'termo' ? 'Descrição' : p}</span>{choices ? <select className={fieldClass} value={values[p] || ''} onChange={e => setField(p,e.target.value)}><option value="">Selecione</option>{choices.map(v => <option key={v} value={v}>{v}</option>)}</select> : <input className={fieldClass} type={isDate(p) ? 'date' : p === 'N' ? 'number' : 'text'} inputMode={p === 'percentual' ? 'decimal' : undefined} min={p === 'N' ? 1 : undefined} max={p === 'N' ? 31 : isDate(p) && !rules.allowFuture ? localDate(today) : undefined} value={values[p] || ''} onChange={e => setField(p,e.target.value)} />}</label>; })}
          </div>
          {rules.note && <p className="text-xs text-gray-600">{rules.note}</p>}
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm text-gray-800"><span className="mb-1 block text-xs font-semibold text-gray-500">Pergunta preparada</span>{preview || error}</div>
          <button type="button" disabled={disabled || !preview || typeof onSelect !== 'function'} onClick={() => {onSelect(preview);setOpen(false);}} className="w-full rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50">Utilizar pergunta</button>
        </>}
      </div>}
    </section>
  );
}
