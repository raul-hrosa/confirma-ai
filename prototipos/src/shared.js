/* ===== Dados e estado compartilhados pelos 3 protótipos (dados fictícios) ===== */
const PRO = { name: 'Camila Duarte', first: 'Camila', role: 'Personal trainer', handle: 'camila.treina' };
const SERVICES = [
  { id: 's1', name: 'Treino individual', min: 50, price: 120 },
  { id: 's2', name: 'Avaliação física', min: 30, price: 80 },
  { id: 's3', name: 'Aula experimental', min: 40, price: 0 },
];
const WD = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const WDL = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const MON = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MONL = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const BASE_TIMES = ['07:00', '08:00', '09:00', '10:00', '11:00', '15:00', '16:00', '17:00', '18:00', '19:00'];
const pad = (n) => String(n).padStart(2, '0');
const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function hash(s) { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }

function buildDays() {
  const out = [];
  const d = new Date(); d.setHours(12, 0, 0, 0);
  while (out.length < 9) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() === 0) continue; // sem domingo
    const key = keyOf(d);
    let times = d.getDay() === 6 ? BASE_TIMES.slice(0, 4) : BASE_TIMES;
    let slots = times.map((t) => ({ t, taken: hash(key + t) % 100 < 38 }));
    if (slots.filter((s) => !s.taken).length < 3) slots = slots.map((s, i) => ({ ...s, taken: i % 3 === 1 }));
    out.push({ key, wd: WD[d.getDay()], wdl: WDL[d.getDay()], d: d.getDate(), m: MON[d.getMonth()], ml: MONL[d.getMonth()], slots });
  }
  return out;
}
const DAYS = buildDays();
const dayByKey = (k) => DAYS.find((x) => x.key === k);
const svcById = (id) => SERVICES.find((s) => s.id === id);
const brl = (n) => (n === 0 ? 'Grátis' : 'R$ ' + n.toFixed(0).replace('.', ',') + ',00');
const endTime = (t, min) => { const [h, m] = t.split(':').map(Number); const e = h * 60 + m + min; return `${pad(Math.floor(e / 60))}:${pad(e % 60)}`; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shortDate = (day) => `${pad(day.d)}/${pad(MON.indexOf(day.m) + 1)}`;

/* Atendimentos de exemplo na agenda da profissional */
const SEED = {};
SEED[DAYS[0].key] = [
  { id: 'a1', t: '08:00', name: 'Marina Alves', svc: 's1', status: 'confirmed', phone: '(11) 91234-0011' },
  { id: 'a2', t: '10:00', name: 'Rafael Costa', svc: 's2', status: 'scheduled', phone: '(11) 98888-2210' },
  { id: 'a3', t: '17:00', name: 'Letícia Prado', svc: 's1', status: 'scheduled', phone: '(21) 97777-3302' },
];
SEED[DAYS[1].key] = [
  { id: 'a4', t: '09:00', name: 'Bruno Teixeira', svc: 's1', status: 'confirmed', phone: '(11) 95555-8890' },
  { id: 'a5', t: '18:00', name: 'Paula Mendes', svc: 's3', status: 'scheduled', phone: '(11) 94444-1100' },
];
SEED[DAYS[2].key] = [{ id: 'a6', t: '07:00', name: 'Diego Ramos', svc: 's1', status: 'scheduled', phone: '(11) 93333-7765' }];

/* Estado */
const S = {
  view: 'cliente', // cliente | link | painel
  step: 0, // 0 serviço, 1 dia, 2 horário, 3 dados, 4 pronto
  svc: null, day: null, time: null,
  name: '', phone: '', consent: true,
  // agendamento usado nas telas "link do cliente" e "painel"
  booked: { id: 'me', name: 'Juliana', phone: '(11) 91234-5678', svc: 's1', day: DAYS[0].key, t: '09:00', status: 'scheduled', demo: true },
  linkMode: 'main', // main | cancel | remarcar
  rDay: null,
  painelDay: DAYS[0].key,
  ptab: 'agenda',
  sheet: null, // id do atendimento com a mensagem de lembrete aberta
  toast: '',
};

function slotsOf(dayKey) { return (dayByKey(dayKey) || { slots: [] }).slots; }
function appointmentsOf(dayKey) {
  const list = [...(SEED[dayKey] || [])];
  const b = S.booked;
  if (b && b.day === dayKey) list.push({ id: b.id, t: b.t, name: b.name, svc: b.svc, status: b.status, phone: b.phone, mine: true });
  return list.sort((a, b2) => a.t.localeCompare(b2.t));
}
function reminderText(a, dayKey) {
  const day = dayByKey(dayKey);
  const first = a.name.split(' ')[0];
  return `Olá, ${first}! Lembrando do seu horário com ${PRO.name} em ${shortDate(day)}/${new Date().getFullYear()} às ${a.t}.\nConfirme ou cancele aqui: agenda.app/c/x7Kq2mP9vL`;
}

let _render = () => {};
function setRender(fn) { _render = fn; }
function go(patch) { Object.assign(S, patch); _render(); }
let _toastTimer;
function toast(msg) { S.toast = msg; _render(); clearTimeout(_toastTimer); _toastTimer = setTimeout(() => { S.toast = ''; _render(); }, 2600); }

const ACTIONS = {
  view: (v) => go({ view: v, linkMode: 'main', sheet: null }),
  svc: (id) => go({ svc: id, step: 1, day: null, time: null }),
  day: (k) => go({ day: k, time: null, step: 2 }),
  time: (t) => go({ time: t, step: 3 }),
  back: () => go({ step: Math.max(0, S.step - 1) }),
  step: (n) => go({ step: Number(n) }),
  book: () => {
    if (S.name.trim().length < 2 || S.phone.replace(/\D/g, '').length < 10) { toast('Informe seu nome e o WhatsApp com DDD.'); return; }
    S.booked = { id: 'me', name: S.name.trim(), phone: S.phone, svc: S.svc, day: S.day, t: S.time, status: 'scheduled' };
    S.painelDay = S.day;
    go({ step: 4, linkMode: 'main' });
  },
  again: () => go({ step: 0, svc: null, day: null, time: null }),
  openlink: () => go({ view: 'link', linkMode: 'main' }),
  confirm: () => { S.booked.status = 'confirmed'; toast('Presença confirmada. Até lá!'); },
  askcancel: () => go({ linkMode: 'cancel' }),
  docancel: () => { S.booked.status = 'cancelled'; go({ linkMode: 'main' }); toast('Agendamento cancelado.'); },
  keep: () => go({ linkMode: 'main' }),
  remarcar: () => go({ linkMode: 'remarcar', rDay: null }),
  rday: (k) => go({ rDay: k }),
  rtime: (t) => { S.booked.day = S.rDay; S.booked.t = t; S.booked.status = 'scheduled'; S.painelDay = S.rDay; go({ linkMode: 'main' }); toast('Horário remarcado. Confirme sua presença.'); },
  pday: (k) => go({ painelDay: k, sheet: null }),
  reminder: (id) => go({ sheet: id }),
  closesheet: () => go({ sheet: null }),
  ptab: (t) => go({ ptab: t, sheet: null }),
  copylink: () => toast('Link copiado: confirma.app/' + PRO.handle),
  openwa: () => { S.sheet = null; toast('Abriria o WhatsApp com a mensagem pronta.'); },
  mark: (id) => { const a = id === 'me' ? S.booked : null; if (a) a.status = 'confirmed'; else { for (const k in SEED) SEED[k].forEach((x) => { if (x.id === id) x.status = 'confirmed'; }); } toast('Marcado como confirmado.'); },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  e.preventDefault();
  const fn = ACTIONS[el.dataset.act];
  if (fn) fn(el.dataset.arg);
});
document.addEventListener('input', (e) => {
  const f = e.target.dataset && e.target.dataset.field;
  if (f) S[f] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
});
document.addEventListener('change', (e) => {
  const f = e.target.dataset && e.target.dataset.field;
  if (f && e.target.type === 'checkbox') S[f] = e.target.checked;
});
