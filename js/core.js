/* Núcleo: "banco de dados" local, utilidades, horário, Pix e WhatsApp.
   Na versão de produção, as funções DB.load/DB.save são trocadas pelas
   chamadas ao Supabase (veja README.md). */
'use strict';

const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }
};

const DB = {
  key: 'ts_db_v1',
  data: null,
  okLS: true,
  migrate(d) {
    const st = d.store;
    if (st.siteUrl === 'https://temperoesabor.com.br') st.siteUrl = '';
    ['sendGap', 'sendBatch', 'sendPause'].forEach(k => { if (!st[k]) st[k] = DEFAULT_DB.store[k]; });
    d.invites = structuredClone(DEFAULT_DB.invites);
    if (!d.template || /^Bom dia, \{nome\}/.test(d.template)) d.template = DEFAULT_DB.template;
    if (d.inviteText && /\{link\}/.test(d.inviteText)) d.inviteText = '';
    if (!d.removables) d.removables = structuredClone(DEFAULT_DB.removables);
    if (!d.admin || !d.admin.phone) d.admin = structuredClone(DEFAULT_DB.admin);
    if (!d.admin.hash) { d.admin = { phone: d.admin.phone, hash: DEFAULT_DB.admin.hash }; }
    delete d.admin.pass;
    d.customers = d.customers || []; d.orders = d.orders || []; d.broadcasts = d.broadcasts || [];
    return d;
  },
  /* primeira carga: localStorage ou dados de exemplo */
  load() {
    let d = LS.get(this.key, null);
    if (!d || d.version !== DEFAULT_DB.version) { d = structuredClone(DEFAULT_DB); d.orders = seedOrders(d); }
    this.data = this.migrate(d);
    this.okLS = LS.set(this.key, this.data);
    return this.data;
  },
  /* recarrega só se o navegador devolver dados válidos; nunca troca por dados de exemplo */
  reload() {
    const d = LS.get(this.key, null);
    if (d && d.version === DEFAULT_DB.version && Array.isArray(d.customers)) this.data = this.migrate(d);
    return this.data;
  },
  save() {
    this.okLS = LS.set(this.key, this.data);
    Cloud.push();
    if (!this.okLS && !Cloud.on) toast('Atenção: este navegador não está guardando os dados. Exporte seus clientes em CSV.');
  },
  reset() { const d = structuredClone(DEFAULT_DB); d.orders = seedOrders(d); this.data = this.migrate(d); this.save(); return this.data; }
};

/* ---------- Nuvem: guarda pedidos, clientes e cardápio fora do navegador ----------
   Na prévia do Claude usa o banco do próprio artifact (só para o dono/editores).
   No site publicado este papel é do Supabase (veja README). */
const Cloud = {
  on: false, db: null, synced: {}, queue: {}, listeners: [],
  split(d) {
    const cfg = structuredClone(d); delete cfg.orders; delete cfg.customers; delete cfg.broadcasts;
    const photos = {}; Object.keys(cfg.week).forEach(k => { photos['d' + k] = cfg.week[k].photo || ''; cfg.week[k].photo = ''; });
    return { cfg, photos };
  },
  docsOf(d) {
    const { cfg, photos } = this.split(d), out = { 'app/config': cfg };
    Object.entries(photos).forEach(([k, v]) => out['photos/' + k] = { src: v });
    d.customers.forEach(c => out['customers/' + c.id] = c);
    d.orders.forEach(o => out['orders/' + o.id] = o);
    d.broadcasts.forEach((b, i) => out['broadcasts/' + (b.id || (b.id = 'b' + Date.parse(b.at) + i))] = b);
    return out;
  },
  write(path, body) {
    const prev = this.queue[path] || Promise.resolve();
    const run = prev.then(() => body === null ? this.db.doc(path).delete() : this.db.doc(path).set(JSON.parse(JSON.stringify(body))))
      .catch(e => { if (e && e.code === 'quota_exceeded') toast('Espaço do banco cheio: remova fotos ou pedidos antigos.'); else if (e && e.code === 'unavailable') setTimeout(() => this.push(), 1500 + Math.random() * 1000); });
    this.queue[path] = run; return run;
  },
  pushT: null,
  push() {
    if (!this.on) return;
    clearTimeout(this.pushT);
    this.pushT = setTimeout(() => {
      const docs = this.docsOf(DB.data);
      Object.entries(docs).forEach(([p, b]) => { const j = JSON.stringify(b); if (this.synced[p] !== j) { this.synced[p] = j; this.write(p, b); } });
      Object.keys(this.synced).forEach(p => { if (!(p in docs) && /^(customers|orders|broadcasts)\//.test(p)) { delete this.synced[p]; this.write(p, null); } });
    }, 300);
  },
  async init(onChange) {
    try {
      if (!window.claude || typeof claude.use !== 'function') return;
      const tmo = ms => new Promise(r => setTimeout(() => r(null), ms));
      const user = await Promise.race([claude.use('user'), tmo(10000)]);
      if (!user) return;
      let can = null; try { can = await user.canEdit(); } catch { }
      if (can !== true) return;
      const db = await Promise.race([claude.use('db'), tmo(10000)]);
      if (!db) return;
      this.db = db;
      const get = q => Promise.race([q.get(), tmo(10000).then(() => { throw new Error('timeout'); })]);
      const [cfg, cs, os, bs, ps] = await Promise.all([get(db.doc('app/config')), get(db.collection('customers')), get(db.collection('orders')), get(db.collection('broadcasts')), get(db.collection('photos'))]);
      const d = DB.data;
      if (cfg.exists) {
        const c = structuredClone(cfg.data());
        if (c.version === DEFAULT_DB.version) {
          ps.docs.forEach(p => { const k = p.id.slice(1); if (c.week[k]) c.week[k].photo = p.data().src || ''; });
          c.customers = cs.docs.map(x => structuredClone(x.data()));
          c.orders = os.docs.map(x => structuredClone(x.data()));
          c.broadcasts = bs.docs.map(x => structuredClone(x.data())).sort((a, b) => a.at.localeCompare(b.at));
          // junta o que só existe neste aparelho (ex.: salvo antes da nuvem ligar)
          d.customers.forEach(x => { if (!c.customers.some(y => y.id === x.id || digits(y.phone) === digits(x.phone))) c.customers.push(x); });
          d.orders.forEach(x => { if (!c.orders.some(y => y.id === x.id)) c.orders.push(x); });
          c.seq = Math.max(c.seq || 0, d.seq || 0, ...c.orders.map(o => o.num || 0));
          DB.data = DB.migrate(c);
          const docs = this.docsOf(DB.data);
          cs.docs.forEach(x => this.synced['customers/' + x.id] = JSON.stringify(docs['customers/' + x.id]));
          os.docs.forEach(x => this.synced['orders/' + x.id] = JSON.stringify(docs['orders/' + x.id]));
          bs.docs.forEach(x => this.synced['broadcasts/' + x.id] = JSON.stringify(docs['broadcasts/' + x.id]));
          ps.docs.forEach(x => this.synced['photos/' + x.id] = JSON.stringify(docs['photos/' + x.id]));
          this.synced['app/config'] = JSON.stringify(docs['app/config']);
        }
      }
      this.on = true;
      LS.set(DB.key, DB.data);
      this.push();
      onChange && onChange();
      // tempo real: pedidos e clientes novos vindos de outro aparelho
      const live = (col, key) => db.collection(col).onSnapshot(snap => {
        let changed = false;
        snap.docChanges().forEach(ch => {
          const v = structuredClone(ch.doc.data()), arr = DB.data[key], i = arr.findIndex(x => x.id === ch.doc.id), j = JSON.stringify(v);
          if (ch.type === 'removed') { if (i >= 0 && this.synced[col + '/' + ch.doc.id]) { arr.splice(i, 1); delete this.synced[col + '/' + ch.doc.id]; changed = true; } return; }
          if (this.synced[col + '/' + ch.doc.id] === j) return;
          this.synced[col + '/' + ch.doc.id] = j;
          if (i >= 0) arr[i] = v; else arr.push(v);
          changed = true;
        });
        if (changed) { LS.set(DB.key, DB.data); onChange && onChange(); }
      }, () => { });
      this.listeners.push(live('orders', 'orders'), live('customers', 'customers'));
    } catch { /* sem nuvem: segue só com o navegador */ }
  }
};

/* ---------- formatação ---------- */
const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const money = v => BRL.format(+v || 0).replace(/ /g, ' ');
const num2 = v => (+v || 0).toFixed(2).replace('.', ',');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = p => p + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
const digits = s => String(s || '').replace(/\D/g, '');
const normPhone = v => { let d = digits(v); if (d.length >= 12 && d.startsWith('55')) d = d.slice(2); return d.replace(/^0(?=\d{10,11}$)/, ''); };
function maskPhone(v) {
  const d = digits(v).slice(0, 11);
  if (d.length <= 2) return d ? '(' + d : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}
const parseMoney = s => { const t = String(s || '').replace(/[^\d,.-]/g, ''); return +(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t) || 0; };
const DAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const DAYS3 = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

/* ---------- horário (sempre no fuso de Poços de Caldas) ---------- */
function spNow() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short' }).formatToParts(new Date()).map(x => [x.type, x.value]));
  const dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
  return { dow, min: +p.hour * 60 + +p.minute, date: `${p.year}-${p.month}-${p.day}`, hhmm: `${p.hour}:${p.minute}` };
}
const toMin = s => { const [h, m] = String(s || '0:0').split(':'); return +h * 60 + +m; };
const hfmt = s => { const [h, m] = String(s).split(':'); return +m ? `${+h}h${m}` : `${+h}h`; };

function storeState(db = DB.data) {
  const st = db.store, n = spNow(), h = st.hours[n.dow];
  let open, canToday;
  if (st.mode === 'open') { open = true; canToday = true; }
  else if (st.mode === 'closed') { open = false; canToday = false; }
  else {
    open = h.on && n.min >= toMin(h.open) && n.min < toMin(h.close);
    canToday = h.on && n.min < Math.min(toMin(st.cutoff), toMin(h.close));
  }
  let orderDow = canToday ? n.dow : null, next = null;
  for (let i = 1; i <= 7; i++) { const d = (n.dow + i) % 7; if (st.hours[d].on) { next = { dow: d, inDays: i }; break; } }
  if (orderDow === null && st.preorder && st.mode !== 'closed' && next) orderDow = next.dow;
  const preorder = orderDow !== null && orderDow !== n.dow;
  let msg;
  if (st.mode === 'closed') msg = 'Loja fechada no momento. Voltamos em breve!';
  else if (canToday) msg = `Pedidos para hoje até ${hfmt(st.cutoff)}.`;
  else if (preorder) msg = `Pedidos de hoje encerrados. Você pode encomendar para ${next.inDays === 1 ? 'amanhã' : DAYS[next.dow].toLowerCase()} (${DAYS[next.dow].toLowerCase()}), a partir das ${hfmt(st.hours[next.dow].open)}.`;
  else msg = next ? `Abrimos ${next.inDays === 1 ? 'amanhã' : DAYS[next.dow].toLowerCase()} às ${hfmt(st.hours[next.dow].open)}.` : 'Loja fechada.';
  return { open, canToday, orderDow, preorder, next, msg, now: n };
}

function hoursText(db = DB.data) {
  const hs = db.store.hours, out = [];
  let i = 1;
  const order = [1, 2, 3, 4, 5, 6, 0];
  const groups = [];
  order.forEach(d => {
    const h = hs[d], key = h.on ? h.open + '-' + h.close : 'off';
    const g = groups[groups.length - 1];
    if (g && g.key === key) g.days.push(d); else groups.push({ key, days: [d], h });
  });
  groups.forEach(g => {
    const name = g.days.length > 1 ? `${DAYS3[g.days[0]]} a ${DAYS3[g.days[g.days.length - 1]]}` : DAYS[g.days[0]];
    out.push(g.h.on ? `${name}: ${hfmt(g.h.open)} às ${hfmt(g.h.close)}` : `${name}: fechado`);
  });
  return out;
}

/* ---------- Pix (BR Code estático com valor) ---------- */
function crc16(s) {
  let c = 0xFFFF;
  for (let i = 0; i < s.length; i++) { c ^= s.charCodeAt(i) << 8; for (let j = 0; j < 8; j++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF; }
  return c.toString(16).toUpperCase().padStart(4, '0');
}
const ascii = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 .@+\-_]/g, '').toUpperCase();
function pixPayload({ key, name, city, amount, txid }) {
  const f = (id, v) => id + String(v.length).padStart(2, '0') + v;
  const k = /@/.test(key) ? key.trim() : key.trim();
  let p = f('00', '01') + f('26', f('00', 'br.gov.bcb.pix') + f('01', k)) + f('52', '0000') + f('53', '986');
  if (amount > 0) p += f('54', amount.toFixed(2));
  p += f('58', 'BR') + f('59', ascii(name).slice(0, 25) || 'LOJA') + f('60', ascii(city).slice(0, 15) || 'CIDADE') + f('62', f('05', (txid || '***').replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***')) + '6304';
  return p + crc16(p);
}
function drawQR(el, text) {
  el.innerHTML = '';
  if (window.QRCode) { try { new QRCode(el, { text, width: 152, height: 152, colorDark: '#3f2809', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M }); return; } catch { } }
  el.innerHTML = '<p class="muted" style="font-size:13px;text-align:center">QR Code indisponível. Use o Pix copia e cola.</p>';
}

/* ---------- WhatsApp ---------- */
const waLink = (phone, text) => `https://wa.me/${digits(phone)}?text=${encodeURIComponent(text)}`;
function openWA(phone, text) { const u = waLink(phone, text); let w = null; try { w = window.open(u, '_blank', 'noopener'); } catch { } return { url: u, opened: !!w }; }

/* ---------- área de transferência ---------- */
async function copyText(t, ok = 'Copiado!') {
  try { await navigator.clipboard.writeText(t); toast(ok); return true; }
  catch {
    const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
    let r = false; try { r = document.execCommand('copy'); } catch { } ta.remove();
    toast(r ? ok : 'Não deu para copiar automaticamente. Selecione e copie o texto.'); return r;
  }
}

/* ---------- toast ---------- */
let toastT;
function toast(msg, action) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button">${esc(action.label)}</button>` : ''}`;
  if (action) t.querySelector('button').onclick = () => { action.fn(); t.classList.remove('show'); };
  requestAnimationFrame(() => t.classList.add('show'));
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), action ? 5000 : 2600);
}

/* ---------- modal ---------- */
function modal(html, onMount) {
  const m = document.createElement('div'); m.className = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
  m.innerHTML = `<div>${html}</div>`; document.body.appendChild(m);
  const close = () => { m.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) close(); });
  onMount && onMount(m.firstElementChild, close);
  setTimeout(() => m.querySelector('input,select,textarea,button')?.focus(), 50);
  return close;
}
function confirmBox(text, okLabel = 'Confirmar') {
  return new Promise(res => {
    modal(`<h3>${esc(text)}</h3><div class="row" style="justify-content:flex-end;margin-top:18px"><button class="cta ghost sm" data-close>Cancelar</button><button class="cta sm" id="cfOk">${esc(okLabel)}</button></div>`, (el, close) => {
      el.querySelector('#cfOk').onclick = () => { close(); res(true); };
      el.parentElement.addEventListener('click', e => { if (e.target.closest('[data-close]') || e.target === el.parentElement) res(false); });
    });
  });
}

/* ---------- ícones ---------- */
const ICONS = {
  cart: '<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/><circle cx="10" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/>',
  dish: '<path d="M3 13h18a9 9 0 0 1-18 0z"/><path d="M12 4v2M8 5.5l.8 1.6M16 5.5l-.8 1.6"/><path d="M2 21h20"/>',
  layers: '<path d="M12 3 3 8l9 5 9-5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  cup: '<path d="M6 4h12l-1.5 16a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2z"/><path d="M6.5 9h11"/><path d="M14 4l2-3"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  pin: '<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
  truck: '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  store: '<path d="M4 10v10h16V10"/><path d="M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/><path d="M10 20v-5h4v5"/>',
  pix: '<path d="m12 3 3.5 3.5L12 10 8.5 6.5z"/><path d="m12 14 3.5 3.5L12 21l-3.5-3.5z"/><path d="M3 12l3.5-3.5L10 12l-3.5 3.5zM14 12l3.5-3.5L21 12l-3.5 3.5z"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6 15h4"/>',
  cash: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9v.01M18 15v.01"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
  bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
  send: '<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-2.7-1.1l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0-1.1-2.7H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.1-2.7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 2.7-1.1V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  out: '<path d="M15 4h4v16h-4M10 17l5-5-5-5M15 12H3"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  back: '<path d="M15 18l-6-6 6-6"/>', next: '<path d="m9 18 6-6-6-6"/>',
  heart: '<path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9z"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  map: '<path d="M9 4 3 6.5v13L9 17l6 2.5 6-2.5v-13L15 6.5z"/><path d="M9 4v13M15 6.5v13"/>',
  ig: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5v.01"/>'
};
const ic = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
const WA_ICON = '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3zm0 23.6a10.6 10.6 0 0 1-5.4-1.5l-.4-.2-3.9 1 1-3.8-.2-.4A10.6 10.6 0 1 1 16 26.6zm5.8-7.9c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.7 8.7 0 0 1-4.3-3.8c-.3-.5.3-.5.9-1.6.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4 3.6 3.6 0 0 0-1.1 2.7 6.3 6.3 0 0 0 1.3 3.3 14.4 14.4 0 0 0 5.5 4.9c2 .9 2.8.9 3.8.8a3.3 3.3 0 0 0 2.2-1.5 2.7 2.7 0 0 0 .2-1.5c-.1-.2-.3-.3-.6-.4z"/></svg>';

/* ---------- preços e textos do carrinho ---------- */
const CATS = [
  ['base', 'Base'], ['feijao', 'Feijão'], ['proteina', 'Proteína'], ['acomp', 'Acompanhamentos'], ['salada', 'Salada']
];
function findBuild(cat, id, db = DB.data) { return db.build[cat].find(x => x.id === id); }
function findProd(id, db = DB.data) { return db.drinks.find(x => x.id === id) || db.extras.find(x => x.id === id); }
function unitPrice(it, db = DB.data) {
  if (it.type === 'dia') return db.dailyPrices[it.size];
  if (it.type === 'monte') return db.sizes[it.size].price + CATS.reduce((s, [c]) => s + (it.sel[c] || []).reduce((a, id) => a + (findBuild(c, id, db)?.add || 0), 0), 0);
  return findProd(it.pid, db)?.price || 0;
}
function itemTitle(it, db = DB.data) {
  if (it.type === 'dia') return `${db.week[it.day]?.name || 'Prato do dia'} – ${it.size} (${db.sizes[it.size].label})`;
  if (it.type === 'monte') return `Marmita montada – ${it.size} (${db.sizes[it.size].label})`;
  return findProd(it.pid, db)?.name || 'Item';
}
function itemDetail(it, db = DB.data) {
  const rm = it.rm && it.rm.length ? `Sem: ${it.rm.join(', ')}` : '';
  if (it.type !== 'monte') return rm;
  return CATS.map(([c, l]) => { const names = (it.sel[c] || []).map(id => { const b = findBuild(c, id, db); return b ? b.name + (b.add ? ` (+${money(b.add)})` : '') : ''; }).filter(Boolean); return names.length ? `${l}: ${names.join(', ')}` : ''; }).filter(Boolean).concat(rm || []).join(' • ');
}

function seedOrders(db) {
  const n = spNow(), mk = (h, m) => new Date(`${n.date}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00-03:00`).toISOString();
  const it = (qty, title, detail, total, obs = '') => ({ qty, title, detail, obs, total });
  return [
    { id: 'o1', num: 98, createdAt: mk(11, 2), date: n.date, status: 'entregue', customer: { name: 'Maria Aparecida', phone: '35998761234' }, mode: 'entrega', address: { street: 'Rua Assis Figueiredo', number: '210', bairro: 'Centro', comp: 'Apto 3', ref: 'Perto da praça' }, fee: 5, items: [it(2, 'Prato do dia – M (Média)', '', 47.8, 'Sem cebola'), it(1, 'Refrigerante lata', '', 6)], subtotal: 53.8, total: 58.8, pay: { label: 'Pix (pago online)' }, sample: true },
    { id: 'o2', num: 99, createdAt: mk(11, 25), date: n.date, status: 'saiu', customer: { name: 'João Batista', phone: '35991234567' }, mode: 'entrega', address: { street: 'Rua Rio de Janeiro', number: '45', bairro: 'Jardim dos Estados', comp: '', ref: '' }, fee: 6, items: [it(1, 'Marmita montada – G (Grande)', 'Base: Arroz branco • Feijão: Feijão carioca • Proteína: Bife acebolado, Picanha na chapa (+R$ 5,00) • Acompanhamentos: Farofa, Batata frita (+R$ 2,00), Maionese, Couve refogada • Salada: Vinagrete', 33.9)], subtotal: 33.9, total: 39.9, pay: { label: 'Dinheiro – troco para R$ 50,00 (troco R$ 10,10)' }, sample: true },
    { id: 'o3', num: 100, createdAt: mk(11, 48), date: n.date, status: 'preparo', customer: { name: 'Ana Paula', phone: '35988887777' }, mode: 'retirada', address: null, fee: 0, items: [it(1, 'Prato do dia – P (Pequena)', '', 19.9), it(1, 'Pudim de leite', '', 7)], subtotal: 26.9, total: 26.9, pay: { label: 'Cartão na maquininha (débito)' }, sample: true }
  ];
}

/* Em telas pequenas as tabelas viram cartões: cada célula ganha o nome da coluna. */
function labelStack(el = document) {
  el.querySelectorAll('table.stack').forEach(t => {
    const hs = [...(t.tHead?.rows[0]?.cells || [])].map(c => c.textContent.trim());
    t.querySelectorAll('tbody tr').forEach(r => [...r.cells].forEach((c, i) => { if (!c.dataset.l) c.dataset.l = hs[i] || ''; }));
  });
}

async function passHash(p) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('tempero-e-sabor:' + p));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
