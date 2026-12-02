/* Site do cliente: abas, prato do dia, monte sua marmita, bebidas, carrinho e checkout. */
'use strict';

const Client = (() => {
  const TABS = [
    { id: 'prato-do-dia', label: 'Prato do Dia', icon: 'dish' },
    { id: 'monte-sua-marmita', label: 'Monte sua Marmita', icon: 'layers' },
    { id: 'bebidas', label: 'Bebidas e Extras', icon: 'cup' },
    { id: 'carrinho', label: 'Carrinho', icon: 'cart' }
  ];
  const DOODLE = {
    heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5-9.5-10.5A5 5 0 0 1 12 6a5 5 0 0 1 9.5 4.5C20 16 12 21 12 21z" fill="currentColor"/></svg>',
    spark: '<svg viewBox="0 0 24 24"><path d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z" fill="currentColor"/></svg>',
    leaf: '<svg viewBox="0 0 24 24"><path d="M4 20C4 9 11 4 21 3c0 10-6 17-17 17z" fill="currentColor"/><path d="M4 20 15 9" stroke="#fff" stroke-width="1.5" fill="none"/></svg>'
  };
  const MAPART = `<svg class="mapart" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" aria-label="Mapa ilustrado da localização"><rect width="600" height="400" fill="#f6ead6"/>
    <path d="M-20 300 Q150 250 300 280 T620 240 V420 H-20z" fill="#d9e8c4"/><circle cx="110" cy="90" r="60" fill="#d9e8c4"/><circle cx="500" cy="80" r="42" fill="#d9e8c4"/>
    <g stroke="#fff" stroke-linecap="round" fill="none"><path d="M-10 200 C150 170 420 230 610 180" stroke-width="26"/><path d="M290 -10 C300 120 270 260 320 410" stroke-width="18"/><path d="M-10 90 L610 130" stroke-width="10"/><path d="M120 -10 L160 410" stroke-width="10"/><path d="M460 -10 L430 410" stroke-width="10"/><path d="M-10 330 L610 360" stroke-width="10"/></g>
    <path d="M-10 200 C150 170 420 230 610 180" stroke="#f2c98f" stroke-width="2" stroke-dasharray="10 10" fill="none"/>
    <g fill="#ecd9bd">${[[40, 120, 60, 44], [190, 120, 70, 40], [350, 40, 80, 60], [500, 140, 70, 30], [190, 240, 70, 70], [350, 240, 60, 50], [40, 240, 60, 40], [480, 250, 90, 60]].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>`).join('')}</g>
    <text x="40" y="186" font-size="13" font-weight="800" fill="#a8743f" font-family="Nunito Sans,sans-serif">Av. Fosco Pardini</text>
    <g class="pin"><ellipse cx="300" cy="212" rx="18" ry="6" fill="rgba(63,40,9,.25)"/><g class="pinb"><path d="M300 210s-34-34-34-58a34 34 0 0 1 68 0c0 24-34 58-34 58z" fill="#bc5a10"/><circle cx="300" cy="152" r="15" fill="#fff"/><path d="M300 160s-8-5-8-10a4.5 4.5 0 0 1 8-2.5 4.5 4.5 0 0 1 8 2.5c0 5-8 10-8 10z" fill="#bc5a10"/></g></g>
    <circle cx="300" cy="205" r="10" fill="none" stroke="#bc5a10" stroke-width="3" class="ring"/></svg>`;
  const STEPS = ['Tamanho', 'Base', 'Feijão', 'Proteína', 'Acompanhamentos', 'Salada', 'Resumo'];
  const STEP_CAT = [null, 'base', 'feijao', 'proteina', 'acomp', 'salada', null];
  const MIN = { base: 1, feijao: 1, proteina: 1, acomp: 0, salada: 1 };

  const S = {
    tab: 'prato-do-dia', day: null,
    dia: { size: 'M', qty: 1, obs: '', rm: [] },
    b: { step: 0, size: null, sel: {}, obs: '', qty: 1, rm: [] },
    editing: null,
    cart: LS.get('ts_cart', []),
    ck: 0,
    f: Object.assign({ name: '', phone: '', mode: 'entrega', street: '', number: '', bairro: '', comp: '', ref: '', consent: true, remember: true }, LS.get('ts_cliente', {})),
    pay: { method: '', card: 'credito', troco: 'nao', trocoVal: '' },
    errs: {}, done: null
  };
  let db, st, root, lastKey = '';
  const $ = (s, el = document) => el.querySelector(s);

  /* ---------- carrinho ---------- */
  const saveCart = () => LS.set('ts_cart', S.cart);
  const cartCount = () => S.cart.reduce((a, i) => a + i.qty, 0);
  const subtotal = () => S.cart.reduce((a, i) => a + unitPrice(i) * i.qty, 0);
  const fee = () => S.f.mode === 'entrega' ? (db.bairros.find(b => b.name === S.f.bairro)?.fee || 0) : 0;
  const total = () => subtotal() + fee();
  function bump() {
    const b = $('#cartBtn'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
    if (navigator.vibrate) try { navigator.vibrate(18); } catch { }
  }
  function addToCart(item, msg) {
    if (S.editing) {
      const i = S.cart.findIndex(x => x.id === S.editing);
      if (i >= 0) S.cart[i] = Object.assign(item, { id: S.editing });
      S.editing = null; saveCart(); refreshChrome(); toast('Item atualizado no carrinho'); go('carrinho'); return;
    }
    if (item.type === 'prod') { const ex = S.cart.find(x => x.type === 'prod' && x.pid === item.pid); if (ex) ex.qty += item.qty; else S.cart.push(Object.assign(item, { id: uid('i') })); }
    else S.cart.push(Object.assign(item, { id: uid('i') }));
    saveCart(); refreshChrome(); bump();
    toast(msg || 'Adicionado ao carrinho', { label: 'Ver carrinho', fn: () => go('carrinho') });
  }

  /* ---------- chrome (header, tabs, hero) ---------- */
  function refreshChrome() {
    st = storeState(db);
    const n = cartCount();
    $('#cartN').textContent = n; $('#cartN').classList.toggle('hide', !n);
    $('#cartBtn').setAttribute('aria-label', `Carrinho, ${n} ${n === 1 ? 'item' : 'itens'}`);
    const s = $('#status'); s.className = 'status ' + (st.open ? 'open' : 'closed');
    s.innerHTML = `<i></i><span>${st.open ? 'ABERTO <em class="lg">AGORA</em>' : 'FECHADO'}</span>`; s.title = st.msg;
    $('#heroMsg').textContent = st.msg;
    document.querySelectorAll('.tab').forEach(t => { const b = t.querySelector('.b'); if (b) { b.textContent = n; b.classList.toggle('hide', !n); } });
    const bar = $('#cartbar'); bar.classList.toggle('show', n > 0 && S.tab !== 'carrinho' && !S.done);
    bar.querySelector('span').textContent = `Ver carrinho (${n})`; bar.querySelector('b').textContent = money(subtotal());
  }
  function movePill() {
    const a = document.querySelector('.tab[aria-selected=true]'), p = $('#pill');
    if (!a || !p) return;
    p.style.left = a.offsetLeft + 'px'; p.style.width = a.offsetWidth + 'px';
    const w = a.parentElement; w.scrollTo({ left: a.offsetLeft - (w.clientWidth - a.offsetWidth) / 2, behavior: 'smooth' });
  }
  function go(tab, scroll = true) {
    if (location.hash !== '#' + tab) { history.pushState(null, '', '#' + tab); }
    show(tab, scroll);
  }
  function show(tab, scroll) {
    if (!TABS.some(t => t.id === tab)) tab = 'prato-do-dia';
    S.tab = tab; S.done = tab === 'carrinho' ? S.done : null;
    document.querySelectorAll('.tab').forEach(t => t.setAttribute('aria-selected', t.dataset.tab === tab));
    movePill(); render();
    if (scroll) { const y = $('#tabs').getBoundingClientRect().top + scrollY - ($('#top')?.offsetHeight || 68); if (scrollY > y + 4 || (scroll === 'force' && y - scrollY > 8)) scrollTo({ top: y, behavior: 'smooth' }); }
  }

  function rmChips(list, rm, key) {
    const u = [...new Set(list)];
    return `<div class="rmchips">${u.map(n => `<button type="button" class="rmchip" data-${key}="${esc(n)}" aria-pressed="${rm.includes(n)}"><span class="x">✕</span>${rm.includes(n) ? 'Sem ' + esc(n.toLowerCase()) : esc(n)}</button>`).join('')}</div>`;
  }
  function bindRm(key, obj) {
    root.querySelectorAll(`[data-${key}]`).forEach(b => b.onclick = () => {
      const n = b.dataset[key]; obj.rm = obj.rm.includes(n) ? obj.rm.filter(x => x !== n) : [...obj.rm, n];
      const on = obj.rm.includes(n); b.setAttribute('aria-pressed', on); b.innerHTML = `<span class="x">✕</span>${on ? 'Sem ' + esc(n.toLowerCase()) : esc(n)}`;
    });
  }

  /* ---------- PRATO DO DIA ---------- */
  function dayList() { return [1, 2, 3, 4, 5, 6, 0].filter(d => db.store.hours[d].on && db.week[d]); }
  function dishPic(d) { const w = db.week[d]; return w.photo ? `<img src="${esc(w.photo)}" alt="${esc(w.name)}">` : ART.marmita(w.art || ['bife', 'batata'], d * 7 + 3); }
  function viewPrato() {
    const days = dayList();
    if (S.day === null || !days.includes(S.day)) S.day = st.orderDow ?? (days.includes(st.now.dow) ? st.now.dow : days[0]);
    const d = S.day, w = db.week[d], orderable = d === st.orderDow, isToday = d === st.now.dow;
    const tag = orderable ? (st.preorder ? `Encomenda para ${DAYS[d].toLowerCase()}` : 'Prato de hoje') : (isToday ? 'Hoje (pedidos encerrados)' : 'Cardápio da semana');
    const sizes = ['P', 'M', 'G'].map(k => `<button type="button" class="size" data-size="${k}" aria-pressed="${S.dia.size === k}"><b>${k}</b><span>${esc(db.sizes[k].label)} · ${esc(db.sizes[k].weight)}</span><strong class="price">${money(db.dailyPrices[k])}</strong></button>`).join('');
    return `<section class="panel wrap">
      <div class="ph"><div><h2>Prato do dia</h2><p>${esc(st.msg)}</p></div></div>
      <div class="days" role="group" aria-label="Dias da semana">${days.map(x => `<button type="button" class="day ${x === st.now.dow ? 'today' : ''}" data-day="${x}" aria-pressed="${x === d}">${DAYS3[x]}<small>${esc(db.week[x].name)}</small></button>`).join('')}</div>
      <article class="card dish">
        <div class="pic"><div class="picanim" style="display:contents">${dishPic(d)}</div><span class="tag">${esc(tag)}</span></div>
        <div class="body">
          <div><h3 style="font-size:clamp(24px,3.4vw,32px)">${esc(w.name)}</h3><p class="d" style="margin-top:8px">${esc(w.desc)}</p></div>
          <div><label class="f">Escolha o tamanho</label><div class="sizes">${sizes}</div></div>
          <div><label class="f">Quer tirar alguma coisa? <span class="muted">(toque para tirar)</span></label>${rmChips([...(w.parts || []), ...db.removables], S.dia.rm, 'drm')}</div>
          <div><label class="f" for="diaObs">Observação <span class="muted">(opcional)</span></label><textarea id="diaObs" class="inp" maxlength="140" placeholder="Ex.: sem cebola, pouco feijão…">${esc(S.dia.obs)}</textarea></div>
          <div class="row" style="justify-content:space-between">
            <div class="qty" aria-label="Quantidade"><button type="button" data-q="-1" aria-label="Diminuir">−</button><output id="diaQ">${S.dia.qty}</output><button type="button" data-q="1" aria-label="Aumentar">+</button></div>
            <button type="button" class="cta" id="addDia" style="flex:1" ${orderable ? '' : 'disabled'}>${orderable ? `${S.editing ? 'Salvar alterações' : 'Adicionar'} · <span class="price">${money(db.dailyPrices[S.dia.size] * S.dia.qty)}</span>` : 'Só para consulta'}</button>
          </div>
          ${orderable ? '' : `<p class="muted" style="font-size:14px">${st.orderDow === null ? 'No momento não estamos recebendo pedidos.' : `Hoje dá para pedir o prato de ${DAYS[st.orderDow].toLowerCase()}. Os outros dias ficam aqui para você se programar.`}</p>`}
        </div>
      </article></section>`;
  }
  function bindPrato() {
    root.querySelectorAll('.day').forEach(b => b.onclick = () => { S.day = +b.dataset.day; render(); });
    root.querySelectorAll('.size').forEach(b => b.onclick = () => { S.dia.size = b.dataset.size; render(); });
    root.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { S.dia.qty = Math.max(1, Math.min(20, S.dia.qty + +b.dataset.q)); render(); });
    $('#diaObs').oninput = e => S.dia.obs = e.target.value;
    bindRm('drm', S.dia);
    $('#addDia').onclick = () => { addToCart({ type: 'dia', day: S.day, size: S.dia.size, qty: S.dia.qty, obs: S.dia.obs.trim(), rm: S.dia.rm.slice() }, `${S.dia.qty}× ${db.week[S.day].name} (${S.dia.size}) no carrinho`); S.dia = { size: S.dia.size, qty: 1, obs: '', rm: [] }; if (S.tab === 'prato-do-dia') render(); };
  }

  /* ---------- MONTE SUA MARMITA ---------- */
  const lim = c => S.b.size ? db.sizes[S.b.size].limits[c] : 0;
  const stepDone = i => i === 0 ? !!S.b.size : i === 6 ? false : (S.b.sel[STEP_CAT[i]] || []).length >= MIN[STEP_CAT[i]] && !!S.b.size;
  const buildReady = () => [0, 1, 2, 3, 4, 5].every(stepDone);
  function buildPrice() { return S.b.size ? unitPrice({ type: 'monte', size: S.b.size, sel: S.b.sel }) : 0; }
  function viewMonte() {
    const b = S.b, i = b.step, doneN = [0, 1, 2, 3, 4, 5].filter(stepDone).length;
    const pct = Math.round((i === 6 && buildReady() ? 7 : doneN) / 7 * 100);
    let body = '';
    if (i === 0) {
      body = `<h3>Qual o tamanho da fome?</h3><p class="muted" style="margin:4px 0 14px">O tamanho define quantas opções você escolhe em cada etapa.</p><div class="sizes">${['P', 'M', 'G'].map(k => { const z = db.sizes[k], l = z.limits; return `<button type="button" class="size" data-bsize="${k}" aria-pressed="${b.size === k}"><b>${k}</b><span>${esc(z.label)} · ${esc(z.weight)}</span><strong class="price">${money(z.price)}</strong><span style="margin-top:6px">${l.proteina} proteína${l.proteina > 1 ? 's' : ''} + ${l.acomp} acomp.</span></button>`; }).join('')}</div>`;
    } else if (i < 6) {
      const c = STEP_CAT[i], sel = b.sel[c] || [], L = lim(c), hit = L > 1 && sel.length >= L;
      body = `<h3>${STEPS[i]}</h3><div class="limit ${hit ? 'hit' : ''}" style="margin-top:10px">${ic(hit ? 'info' : 'check')}<span>${hit ? `Limite atingido para o tamanho ${b.size}. Desmarque um item para trocar.` : `Escolha ${MIN[c] ? 'até' : 'até'} ${L} ${L > 1 ? 'opções' : 'opção'} · ${sel.length}/${L} selecionado${sel.length === 1 ? '' : 's'}${MIN[c] === 0 ? ' (opcional)' : ''}`}</span></div>
        <div class="opts">${db.build[c].map(o => { const on = sel.includes(o.id), dis = o.out || (!on && hit); return `<button type="button" class="opt ${o.out ? 'out' : ''}" data-opt="${o.id}" aria-pressed="${on}" ${dis ? 'disabled' : ''}>${o.out ? '<span class="so">Esgotado hoje</span>' : ''}<span class="ck">${ic('check')}</span><span><b>${esc(o.name)}</b>${o.add ? `<small class="price">+ ${money(o.add)}</small>` : ''}</span></button>`; }).join('')}</div>`;
    } else {
      body = `<h3>Resumo da sua marmita</h3><div style="margin-top:12px">${summaryList()}</div>
        <label class="f" style="margin-top:14px">Quer tirar algum tempero? <span class="muted">(toque para tirar)</span></label>${rmChips(db.removables, b.rm, 'brm')}
        <label class="f" for="bObs" style="margin-top:14px">Observação <span class="muted">(opcional)</span></label><textarea id="bObs" class="inp" maxlength="140" placeholder="Ex.: carne bem passada, sem cebola…">${esc(b.obs)}</textarea>
        <div class="row" style="margin-top:14px;justify-content:space-between"><div class="qty"><button type="button" data-bq="-1" aria-label="Diminuir">−</button><output>${b.qty}</output><button type="button" data-bq="1" aria-label="Aumentar">+</button></div>
        <button type="button" class="cta" id="addBuild" style="flex:1" ${buildReady() && st.orderDow !== null ? '' : 'disabled'}>${S.editing ? 'Salvar alterações' : 'Adicionar ao carrinho'} · <span class="price">${money(buildPrice() * b.qty)}</span></button></div>
        ${!buildReady() ? `<p class="err">Falta escolher: ${[0, 1, 2, 3, 4, 5].filter(x => !stepDone(x)).map(x => STEPS[x]).join(', ')}.</p>` : ''}${st.orderDow === null ? '<p class="err">A loja não está recebendo pedidos agora.</p>' : ''}`;
    }
    return `<section class="panel wrap">
      <div class="ph"><div><h2>Monte sua marmita</h2><p>Do seu jeito, em ${STEPS.length} passos rápidos. Dá para voltar e trocar qualquer escolha.</p></div></div>
      <div class="prog" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progresso da montagem"><i style="width:${pct}%"></i></div>
      <nav class="steps" aria-label="Etapas">${STEPS.map((s, k) => `<button type="button" class="step ${stepDone(k) ? 'done' : ''}" data-step="${k}" ${k === i ? 'aria-current="step"' : ''} ${k > 0 && !b.size ? 'disabled' : ''}><i>${stepDone(k) ? '✓' : k + 1}</i>${s}</button>`).join('')}</nav>
      <div class="bgrid"><div class="card" style="padding:clamp(16px,3vw,26px)"><div class="picanim" style="animation-name:panelIn">${body}</div>
        <div class="navbtns"><button type="button" class="cta ghost sm" id="bPrev" ${i === 0 ? 'style="visibility:hidden"' : ''}>${ic('back')} Voltar</button>${i < 6 ? `<button type="button" class="cta sm" id="bNext" ${(i === 0 && !b.size) || (i > 0 && !stepDone(i)) ? 'disabled' : ''}>${i === 5 ? 'Ver resumo' : 'Próximo'} ${ic('next')}</button>` : ''}</div></div>
        <aside class="card sum"><h3>Sua marmita</h3>${summaryList()}<div class="total"><span>Total</span><span class="price">${money(buildPrice())}</span></div><p class="muted" style="font-size:13px">Preço do tamanho + acréscimos.</p></aside></div>
    </section>`;
  }
  function summaryList() {
    const b = S.b;
    const rows = [['Tamanho', b.size ? `${b.size} – ${db.sizes[b.size].label} (${money(db.sizes[b.size].price)})` : '—']].concat(CATS.map(([c, l]) => [l, (b.sel[c] || []).map(id => { const o = findBuild(c, id); return o ? esc(o.name) + (o.add ? ` <small class="price" style="color:var(--or)">+${money(o.add)}</small>` : '') : ''; }).join(', ') || '—']));
    return `<ul>${rows.map(([a, v]) => `<li><span>${a}</span><span>${v === '—' ? '<span class="muted">—</span>' : v}</span></li>`).join('')}</ul>`;
  }
  function bindMonte() {
    const b = S.b;
    root.querySelectorAll('[data-bsize]').forEach(x => x.onclick = () => {
      b.size = x.dataset.bsize; let cut = false;
      CATS.forEach(([c]) => { const L = lim(c); if ((b.sel[c] || []).length > L) { b.sel[c] = b.sel[c].slice(0, L); cut = true; } });
      if (cut) toast(`Ajustamos suas escolhas ao limite do tamanho ${b.size}`);
      setTimeout(() => { b.step = 1; render(); }, 220); render();
    });
    root.querySelectorAll('[data-opt]').forEach(x => x.onclick = () => {
      const c = STEP_CAT[b.step], id = x.dataset.opt, o = findBuild(c, id), L = lim(c);
      let sel = (b.sel[c] || []).slice();
      if (sel.includes(id)) sel = sel.filter(s => s !== id);
      else {
        const excl = /^sem /i.test(o.name);
        if (excl) sel = [];
        else sel = sel.filter(s => !/^sem /i.test(findBuild(c, s)?.name || ''));
        if (L === 1) sel = [id]; else if (sel.length < L) sel.push(id);
      }
      b.sel[c] = sel; render();
      if (L === 1 && sel.length === 1) setTimeout(() => { if (S.tab === 'monte-sua-marmita' && b.step < 6 && STEP_CAT[b.step] === c) { b.step++; render(); } }, 380);
    });
    root.querySelectorAll('[data-step]').forEach(x => x.onclick = () => { b.step = +x.dataset.step; render(); });
    $('#bPrev') && ($('#bPrev').onclick = () => { b.step = Math.max(0, b.step - 1); render(); });
    $('#bNext') && ($('#bNext').onclick = () => { b.step = Math.min(6, b.step + 1); render(); });
    root.querySelectorAll('[data-bq]').forEach(x => x.onclick = () => { b.qty = Math.max(1, Math.min(20, b.qty + +x.dataset.bq)); render(); });
    $('#bObs') && ($('#bObs').oninput = e => b.obs = e.target.value);
    bindRm('brm', b);
    $('#addBuild') && ($('#addBuild').onclick = () => {
      addToCart({ type: 'monte', size: b.size, sel: structuredClone(b.sel), qty: b.qty, obs: b.obs.trim(), rm: b.rm.slice() }, `Marmita ${b.size} montada no carrinho`);
      S.b = { step: 0, size: null, sel: {}, obs: '', qty: 1, rm: [] }; if (S.tab === 'monte-sua-marmita') render();
    });
  }

  /* ---------- BEBIDAS E EXTRAS ---------- */
  function prodCards(list) {
    return `<div class="prods">${list.map(p => { const inC = S.cart.find(x => x.type === 'prod' && x.pid === p.id)?.qty || 0; return `<article class="card prod lift ${p.out ? 'out' : ''}"><div class="pi">${p.photo ? `<img src="${esc(p.photo)}" alt="">` : (ART.items[p.art] || ART.items.lata)}${inC ? `<span class="incart">${inC} no carrinho</span>` : ''}</div><div class="pb"><div><b>${esc(p.name)}</b><small>${esc(p.note || '')}</small><div style="font-weight:800;margin-top:4px" class="price">${p.out ? '<span class="muted">Esgotado hoje</span>' : money(p.price)}</div></div><button type="button" class="plus" data-add="${p.id}" aria-label="Adicionar ${esc(p.name)}" ${p.out || st.orderDow === null ? 'disabled style="opacity:.4"' : ''}>${ic('plus')}</button></div></article>`; }).join('')}</div>`;
  }
  function viewBebidas() {
    return `<section class="panel wrap"><div class="ph"><div><h2>Bebidas e extras</h2><p>Para acompanhar a marmita. Toque no + para adicionar.</p></div></div>
      <h3 class="sec-t">${ic('cup')} Bebidas</h3>${prodCards(db.drinks)}
      <h3 class="sec-t">${ic('heart')} Extras e sobremesas</h3>${prodCards(db.extras)}</section>`;
  }
  function bindBebidas() {
    root.querySelectorAll('[data-add]').forEach(x => x.onclick = () => { const p = findProd(x.dataset.add); addToCart({ type: 'prod', pid: p.id, qty: 1 }, `${p.name} no carrinho`); render(); });
  }

  /* ---------- CARRINHO / CHECKOUT ---------- */
  const CK = ['Itens', 'Seus dados', 'Pagamento', 'Revisão'];
  function thumb(it) {
    if (it.type === 'dia') { const w = db.week[it.day]; return w?.photo ? `<img src="${esc(w.photo)}" alt="">` : ART.marmita(w?.art || ['bife', 'batata'], it.day * 7 + 3); }
    if (it.type === 'monte') return ART.marmita(['frango', 'legumes'], 5);
    const p = findProd(it.pid); return p?.photo ? `<img src="${esc(p.photo)}" alt="">` : (ART.items[p?.art] || '');
  }
  function invalidDia() { return S.cart.filter(i => i.type === 'dia' && i.day !== st.orderDow); }
  function totalsBox(btn) {
    return `<aside class="card totals sum"><h3>Resumo</h3>
      <div><span>Subtotal</span><span class="price">${money(subtotal())}</span></div>
      <div><span>Entrega${S.f.mode === 'entrega' && S.f.bairro ? ` (${esc(S.f.bairro)})` : ''}</span><span class="price">${S.f.mode === 'retirada' ? 'Grátis (retirada)' : S.f.bairro ? money(fee()) : 'Escolha o bairro'}</span></div>
      <div class="t"><span>Total</span><span class="price">${money(total())}</span></div>${btn || ''}</aside>`;
  }
  function viewCarrinho() {
    if (S.done) return viewSuccess();
    if (!S.cart.length) return `<section class="panel wrap"><div class="card empty">${ART.empty}<h2>Seu carrinho está vazio</h2><p class="muted" style="margin:8px 0 18px">Que tal começar pelo prato do dia?</p><div class="row" style="justify-content:center"><button class="cta" data-go="prato-do-dia">Ver prato do dia</button><button class="cta ghost" data-go="monte-sua-marmita">Montar marmita</button></div></div></section>`;
    const steps = `<div class="ck-steps">${CK.map((s, i) => `<div class="${i <= S.ck ? 'on' : ''}">${s}</div>`).join('')}</div>`;
    let main = '', btn = '';
    if (S.ck === 0) {
      const bad = invalidDia();
      main = `<div style="display:grid;gap:10px">${S.cart.map(it => { const u = unitPrice(it); return `<article class="card citem"><div class="th">${thumb(it)}</div><div><b>${esc(itemTitle(it))}</b>${itemDetail(it) ? `<div class="comp">${esc(itemDetail(it))}</div>` : ''}${it.obs ? `<div class="obs">Obs.: ${esc(it.obs)}</div>` : ''}${bad.includes(it) ? `<div class="err">Este prato não está disponível para o próximo pedido. Remova ou troque.</div>` : ''}
        <div class="acts"><div class="qty sm"><button type="button" data-cq="-1" data-id="${it.id}" aria-label="Diminuir">−</button><output>${it.qty}</output><button type="button" data-cq="1" data-id="${it.id}" aria-label="Aumentar">+</button></div>${it.type !== 'prod' ? `<button type="button" class="link" data-edit="${it.id}">Editar</button>` : ''}<button type="button" class="link red" data-rm="${it.id}">Remover</button></div></div>
        <div class="price" style="font-weight:800">${money(u * it.qty)}</div></article>`; }).join('')}</div>
        <button class="link" data-go="bebidas" style="margin-top:10px">+ Adicionar bebida ou sobremesa</button>`;
      btn = `<button class="cta block" id="ckNext" ${bad.length || st.orderDow === null ? 'disabled' : ''}>Continuar</button>${st.orderDow === null ? '<p class="err">A loja não está recebendo pedidos agora.</p>' : ''}`;
    } else if (S.ck === 1) main = viewDados(), btn = `<button class="cta block" id="ckNext">Ir para pagamento</button>`;
    else if (S.ck === 2) main = viewPay(), btn = `<button class="cta block" id="ckNext">Revisar pedido</button>`;
    else main = viewReview(), btn = `<button class="cta green block" id="ckConfirm">${WA_ICON.replace('<svg', '<svg style="width:22px;height:22px"')} Confirmar pedido</button><p class="muted" style="font-size:13px;margin-top:8px">Ao confirmar, o pedido é registrado e o WhatsApp da loja abre com tudo pronto para enviar.</p>`;
    return `<section class="panel wrap"><div class="ph"><div><h2>${S.ck === 0 ? 'Seu carrinho' : CK[S.ck]}</h2>${st.preorder ? `<p>${esc(`Encomenda para ${DAYS[st.orderDow].toLowerCase()}.`)}</p>` : ''}</div>${S.ck ? `<button class="cta ghost sm" id="ckBack">${ic('back')} Voltar</button>` : ''}</div>${steps}
      <div class="cgrid"><div>${main}</div>${totalsBox(btn)}</div></section>`;
  }
  const fe = k => S.errs[k] ? `<div class="err">${esc(S.errs[k])}</div>` : '';
  const fi = (k, label, attrs = '', ph = '') => `<div><label class="f" for="f_${k}">${label}</label><input class="inp ${S.errs[k] ? 'bad' : ''}" id="f_${k}" data-f="${k}" value="${esc(S.f[k])}" placeholder="${ph}" ${attrs}>${fe(k)}</div>`;
  function viewDados() {
    const f = S.f;
    return `<div class="card" style="padding:clamp(16px,3vw,24px);display:grid;gap:14px">
      <div class="grid2">${fi('name', 'Seu nome', 'autocomplete="name" maxlength="60"', 'Como podemos te chamar?')}${fi('phone', 'WhatsApp', 'inputmode="tel" autocomplete="tel" maxlength="16"', '(35) 99999-9999')}</div>
      <div><label class="f">Como você quer receber?</label><div class="seg">
        <button type="button" class="segb" data-mode="entrega" aria-pressed="${f.mode === 'entrega'}">${ic('truck')}<span>Entrega<small>Taxa conforme o bairro</small></span></button>
        <button type="button" class="segb" data-mode="retirada" aria-pressed="${f.mode === 'retirada'}">${ic('store')}<span>Retirar no local<small>Sem taxa</small></span></button></div></div>
      ${f.mode === 'entrega' ? `<div class="grid3">${fi('street', 'Rua', 'autocomplete="address-line1" maxlength="80"', 'Rua / Avenida')}${fi('number', 'Número', 'inputmode="numeric" maxlength="8"', 'Nº')}</div>
        <div><label class="f" for="f_bairro">Bairro</label><select class="inp ${S.errs.bairro ? 'bad' : ''}" id="f_bairro" data-f="bairro"><option value="">Selecione o bairro…</option>${db.bairros.map(b => `<option value="${esc(b.name)}" ${b.name === f.bairro ? 'selected' : ''}>${esc(b.name)} – ${money(b.fee)}</option>`).join('')}</select>${fe('bairro')}<p class="muted" style="font-size:13px;margin-top:4px">Não achou seu bairro? Chame a gente no WhatsApp.</p></div>
        <div class="grid2">${fi('comp', 'Complemento <span class="muted">(opcional)</span>', 'maxlength="60"', 'Apto, bloco, casa…')}${fi('ref', 'Ponto de referência <span class="muted">(opcional)</span>', 'maxlength="80"', 'Perto de…')}</div>`
        : `<div class="box" style="margin:0">${ic('pin', '').replace('<svg', '<svg style="width:18px;height:18px;vertical-align:-3px;color:var(--or)"')} <b>Retirada:</b> ${esc(db.store.address)}</div>`}
      <label class="check"><input type="checkbox" data-fc="consent" ${f.consent ? 'checked' : ''}><span>Quero receber o cardápio do dia pelo WhatsApp. Posso sair quando quiser respondendo SAIR.</span></label>
      <label class="check" style="padding-top:0"><input type="checkbox" data-fc="remember" ${f.remember ? 'checked' : ''}><span>Lembrar meus dados neste aparelho para o próximo pedido.</span></label></div>`;
  }
  const PAY = {
    pix_now: { g: 'now', icon: 'pix', label: 'Pix', sub: 'QR Code ou copia e cola' },
    card_online: { g: 'now', icon: 'card', label: 'Cartão online', sub: 'Em breve', soon: true },
    pix_entrega: { g: 'later', icon: 'pix', label: 'Pix na entrega', sub: 'Na hora de receber' },
    maquininha: { g: 'later', icon: 'card', label: 'Cartão na maquininha', sub: 'Crédito ou débito' },
    dinheiro: { g: 'later', icon: 'cash', label: 'Dinheiro', sub: 'Com ou sem troco' }
  };
  const payBtns = g => Object.entries(PAY).filter(([, p]) => p.g === g).map(([k, p]) => `<button type="button" class="segb" data-pay="${k}" aria-pressed="${S.pay.method === k}" ${p.soon ? 'disabled style="opacity:.55;cursor:not-allowed"' : ''}>${ic(p.icon)}<span>${p.label}<small>${p.sub}</small></span></button>`).join('');
  function pixData() { return pixPayload({ key: db.store.pixKey, name: db.store.pixName, city: db.store.pixCity, amount: total(), txid: 'TS' + (db.seq + 1) }); }
  function viewPay() {
    const p = S.pay, later = S.f.mode === 'entrega' ? 'na entrega' : 'na retirada';
    let extra = '';
    if (p.method === 'pix_now') extra = `<div class="box pix"><div class="qr" id="qr"></div><div><p style="font-weight:800">Valor exato: <span class="price" style="color:var(--or);font-size:22px">${money(total())}</span></p>
      <p class="muted" style="font-size:14px;margin:6px 0 10px">Escaneie o QR Code ou use a chave. Depois de pagar, mande o comprovante no WhatsApp junto com o pedido.</p>
      <div class="keyline"><span style="flex:1">${esc(db.store.pixKey)}</span><button class="cta sm" type="button" id="cpKey">${ic('copy').replace('<svg', '<svg style="width:18px;height:18px"')} Copiar chave</button></div>
      <button class="link" type="button" id="cpPix" style="margin-top:6px">Copiar Pix copia e cola</button></div></div>`;
    if (p.method === 'card_online') extra = `<div class="box">O pagamento com cartão online fica ativo quando a loja conectar a conta do Mercado Pago.</div>`;
    if (p.method === 'maquininha') extra = `<div class="box"><label class="f">Crédito ou débito?</label><div class="seg"><button type="button" class="segb" data-card="credito" aria-pressed="${p.card === 'credito'}">${ic('card')}Crédito</button><button type="button" class="segb" data-card="debito" aria-pressed="${p.card === 'debito'}">${ic('card')}Débito</button></div></div>`;
    if (p.method === 'dinheiro') {
      const v = parseMoney(p.trocoVal), t = total();
      extra = `<div class="box"><label class="f">Precisa de troco?</label><div class="seg"><button type="button" class="segb" data-troco="nao" aria-pressed="${p.troco === 'nao'}">Não, vou pagar certinho</button><button type="button" class="segb" data-troco="sim" aria-pressed="${p.troco === 'sim'}">Sim, preciso de troco</button></div>
      ${p.troco === 'sim' ? `<div style="margin-top:12px"><label class="f" for="f_troco">Troco para quanto?</label><input class="inp ${S.errs.troco ? 'bad' : ''}" id="f_troco" inputmode="decimal" placeholder="Ex.: 100,00" value="${esc(p.trocoVal)}">${fe('troco')}<p id="trocoMsg" style="margin-top:8px;font-weight:800;color:var(--ol)">${v > t ? `Seu troco será de ${money(v - t)}` : ''}</p></div>` : ''}</div>`;
    }
    return `<div class="card" style="padding:clamp(16px,3vw,24px)"><div class="paygrp"><h4>${ic('check').replace('<svg', '<svg style="width:20px;height:20px;color:var(--ol)"')} Pagar agora (online)</h4><div class="seg">${payBtns('now')}</div>
      <h4>${ic('truck').replace('<svg', '<svg style="width:20px;height:20px;color:var(--or)"')} Pagar ${later}</h4><div class="seg">${payBtns('later')}</div></div>${fe('pay')}${extra}</div>`;
  }
  function payLabel() {
    const p = S.pay, t = total();
    if (p.method === 'pix_now') return 'Pix (pagar agora – enviar comprovante)';
    if (p.method === 'pix_entrega') return `Pix ${S.f.mode === 'entrega' ? 'na entrega' : 'na retirada'}`;
    if (p.method === 'maquininha') return `Cartão na maquininha (${p.card === 'credito' ? 'crédito' : 'débito'})`;
    if (p.method === 'dinheiro') { const v = parseMoney(p.trocoVal); return p.troco === 'sim' ? `Dinheiro – troco para ${money(v)} (troco de ${money(v - t)})` : 'Dinheiro – não precisa de troco'; }
    return '';
  }
  function addrText() { const f = S.f; return f.mode === 'retirada' ? `Retirar no local – ${db.store.address}` : `${f.street}, ${f.number} – ${f.bairro}${f.comp ? ` (${f.comp})` : ''}${f.ref ? `. Ref.: ${f.ref}` : ''}`; }
  function viewReview() {
    return `<div class="review">
      <section class="card"><h4>Itens <button class="link" data-ck="0">Alterar</button></h4><ul style="margin:0;padding-left:18px">${S.cart.map(it => `<li style="margin-bottom:6px"><b>${it.qty}× ${esc(itemTitle(it))}</b> – <span class="price">${money(unitPrice(it) * it.qty)}</span>${itemDetail(it) ? `<br><span class="muted" style="font-size:14px">${esc(itemDetail(it))}</span>` : ''}${it.obs ? `<br><span style="color:var(--or);font-size:14px;font-weight:700">Obs.: ${esc(it.obs)}</span>` : ''}</li>`).join('')}</ul></section>
      <section class="card"><h4>${S.f.mode === 'entrega' ? 'Entrega' : 'Retirada'} <button class="link" data-ck="1">Alterar</button></h4><p><b>${esc(S.f.name)}</b> · ${esc(maskPhone(S.f.phone))}</p><p class="muted">${esc(addrText())}</p>${st.preorder ? `<p style="margin-top:6px;font-weight:800;color:var(--or)">Encomenda para ${DAYS[st.orderDow].toLowerCase()}</p>` : ''}</section>
      <section class="card"><h4>Pagamento <button class="link" data-ck="2">Alterar</button></h4><p>${esc(payLabel())}</p></section></div>`;
  }
  function validate(step) {
    const f = S.f, e = {};
    if (step === 1) {
      if (f.name.trim().length < 2) e.name = 'Digite seu nome.';
      const d = digits(f.phone); if (d.length < 10 || d.length > 11) e.phone = 'Digite um WhatsApp válido com DDD.';
      if (f.mode === 'entrega') {
        if (f.street.trim().length < 3) e.street = 'Informe a rua.';
        if (!f.number.trim()) e.number = 'Informe o número (ou S/N).';
        if (!f.bairro) e.bairro = 'Selecione o bairro.';
      }
    }
    if (step === 2) {
      if (!S.pay.method) e.pay = 'Escolha a forma de pagamento.';
      if (S.pay.method === 'dinheiro' && S.pay.troco === 'sim') { const v = parseMoney(S.pay.trocoVal); if (!v) e.troco = 'Informe para quanto é o troco.'; else if (v <= total()) e.troco = `O valor precisa ser maior que o total (${money(total())}).`; }
    }
    S.errs = e; return !Object.keys(e).length;
  }
  function bindCarrinho() {
    root.querySelectorAll('[data-go]').forEach(x => x.onclick = () => go(x.dataset.go));
    root.querySelectorAll('[data-cq]').forEach(x => x.onclick = () => { const it = S.cart.find(i => i.id === x.dataset.id); it.qty = Math.max(1, Math.min(30, it.qty + +x.dataset.cq)); saveCart(); refreshChrome(); render(); });
    root.querySelectorAll('[data-rm]').forEach(x => x.onclick = () => {
      const i = S.cart.findIndex(c => c.id === x.dataset.rm), [it] = S.cart.splice(i, 1); saveCart(); refreshChrome(); render();
      toast('Item removido', { label: 'Desfazer', fn: () => { S.cart.splice(i, 0, it); saveCart(); refreshChrome(); render(); } });
    });
    root.querySelectorAll('[data-edit]').forEach(x => x.onclick = () => {
      const it = S.cart.find(i => i.id === x.dataset.edit); S.editing = it.id;
      if (it.type === 'dia') { S.day = it.day; S.dia = { size: it.size, qty: it.qty, obs: it.obs || '', rm: (it.rm || []).slice() }; go('prato-do-dia', 'force'); }
      else { S.b = { step: 6, size: it.size, sel: structuredClone(it.sel), obs: it.obs || '', qty: it.qty, rm: (it.rm || []).slice() }; go('monte-sua-marmita', 'force'); }
      toast('Editando item – salve quando terminar');
    });
    root.querySelectorAll('[data-ck]').forEach(x => x.onclick = () => { S.ck = +x.dataset.ck; render(); });
    root.querySelectorAll('[data-f]').forEach(x => x.oninput = x.onchange = () => {
      let v = x.value; if (x.dataset.f === 'phone') { v = maskPhone(normPhone(v)); x.value = v; }
      S.f[x.dataset.f] = v; if (S.errs[x.dataset.f]) { delete S.errs[x.dataset.f]; x.classList.remove('bad'); x.parentElement.querySelector('.err')?.remove(); }
      if (x.dataset.f === 'bairro') refreshTotals();
    });
    root.querySelectorAll('[data-fc]').forEach(x => x.onchange = () => S.f[x.dataset.fc] = x.checked);
    root.querySelectorAll('[data-mode]').forEach(x => x.onclick = () => { S.f.mode = x.dataset.mode; S.errs = {}; render(); });
    root.querySelectorAll('[data-pay]').forEach(x => x.onclick = () => { S.pay.method = x.dataset.pay; delete S.errs.pay; render(); });
    root.querySelectorAll('[data-card]').forEach(x => x.onclick = () => { S.pay.card = x.dataset.card; render(); });
    root.querySelectorAll('[data-troco]').forEach(x => x.onclick = () => { S.pay.troco = x.dataset.troco; render(); });
    const tr = $('#f_troco'); if (tr) tr.oninput = () => { S.pay.trocoVal = tr.value; const v = parseMoney(tr.value), t = total(); $('#trocoMsg').textContent = v > t ? `Seu troco será de ${money(v - t)}` : ''; };
    if ($('#qr')) drawQR($('#qr'), pixData());
    $('#cpKey') && ($('#cpKey').onclick = () => copyText(db.store.pixKey, 'Chave Pix copiada!'));
    $('#cpPix') && ($('#cpPix').onclick = () => copyText(pixData(), 'Pix copia e cola copiado!'));
    $('#ckBack') && ($('#ckBack').onclick = () => { S.ck--; S.errs = {}; render(); });
    $('#ckNext') && ($('#ckNext').onclick = () => {
      if (S.ck > 0 && !validate(S.ck)) { render(); const b = root.querySelector('.bad,.err'); b?.scrollIntoView({ block: 'center', behavior: 'smooth' }); b?.focus?.(); return; }
      if (S.ck === 1) persistCustomer();
      S.ck++; render(); scrollTo({ top: $('#tabs').getBoundingClientRect().top + scrollY - ($('#top')?.offsetHeight || 68), behavior: 'smooth' });
    });
    $('#ckConfirm') && ($('#ckConfirm').onclick = placeOrder);
  }
  function refreshTotals() { const a = root.querySelector('aside.totals'); if (!a) return; const btn = a.querySelector('.cta')?.outerHTML || ''; const tmp = document.createElement('div'); tmp.innerHTML = totalsBox(btn); a.replaceWith(tmp.firstElementChild); bindCarrinho(); }
  function persistCustomer() {
    const { remember, ...rest } = S.f;
    if (remember) LS.set('ts_cliente', { ...rest, remember }); else { try { localStorage.removeItem('ts_cliente'); } catch { } }
  }

  function shortItem(i) {
    if (i.type === 'prod') return { name: findProd(i.pid)?.name || 'Item', lines: [] };
    if (i.type === 'dia') return { name: `${db.week[i.day]?.name || 'Prato do dia'} (${i.size})`, lines: [] };
    const em = { base: '🍚', feijao: '🥣', proteina: '🍖', acomp: '🥔', salada: '🥗' };
    return { name: `Marmita montada (${i.size})`, lines: CATS.map(([c]) => (i.sel[c] || []).length ? `${em[c]} ${(i.sel[c] || []).map(id => findBuild(c, id)?.name).filter(Boolean).join(', ')}` : '').filter(Boolean) };
  }
  function payShort() {
    const p = S.pay;
    return { pix_now: 'Pix (já vou mandar o comprovante) ✅', pix_entrega: 'Pix na ' + (S.f.mode === 'entrega' ? 'entrega' : 'retirada'), maquininha: `Cartão na maquininha (${p.card === 'credito' ? 'crédito' : 'débito'})`, dinheiro: 'Dinheiro' }[p.method] || '';
  }
  function waMessage(o) {
    const L = [`🍛 *Oii, ${db.store.name}!* 💛`, 'Quero fazer um pedidinho:', ''];
    L.push(`🧾 *Pedido nº ${o.num}*${o.forDay ? ` · para ${o.forDay}` : ''}`);
    o.items.forEach(i => {
      const sh = i.short || { name: i.title, lines: [] };
      L.push(`▪️ ${i.qty}x ${sh.name} – ${money(i.total)}`);
      sh.lines.forEach(l => L.push(`     ${l}`));
      const rm = (i.detail.match(/Sem: (.*)$/) || [])[1];
      if (rm) L.push(`     🚫 sem ${rm.toLowerCase()}`);
      if (i.obs) L.push(`     📝 ${i.obs}`);
    });
    L.push('');
    if (o.mode === 'entrega') L.push(`🛵 *Entrega:* ${o.address.street}, ${o.address.number} – ${o.address.bairro}${o.address.comp ? ` (${o.address.comp})` : ''}${o.address.ref ? `\n     📍 ${o.address.ref}` : ''}`, `     Taxa: ${money(o.fee)}`);
    else L.push('🏪 *Vou retirar aí na loja*');
    L.push(`💰 *Total: ${money(o.total)}*`);
    L.push(`💳 *Pagamento:* ${o.pay.short || o.pay.label}`);
    if (o.pay.troco) L.push(`💵 *Troco para:* ${money(o.pay.troco)} (volta ${money(o.pay.troco - o.total)})`);
    else if (o.pay.method === 'dinheiro') L.push('💵 Não preciso de troco');
    L.push('', `🙋 ${o.customer.name} · ${maskPhone(o.customer.phone)}`, 'Obrigado! 🥰');
    return L.join('\n');
  }
  function placeOrder() {
    st = storeState(db);
    if (st.orderDow === null) { toast('A loja não está recebendo pedidos agora.'); return; }
    if (invalidDia().length) { S.ck = 0; render(); return; }
    if (!validate(1)) { S.ck = 1; render(); return; }
    if (!validate(2)) { S.ck = 2; render(); return; }
    db = DB.reload();
    const f = S.f, n = spNow();
    db.seq = (db.seq || 100) + 1;
    const o = {
      id: uid('o'), num: db.seq, createdAt: new Date().toISOString(), date: n.date, status: 'novo',
      forDay: st.preorder ? DAYS[st.orderDow].toLowerCase() : '',
      customer: { name: f.name.trim(), phone: digits(f.phone) }, mode: f.mode,
      address: f.mode === 'entrega' ? { street: f.street.trim(), number: f.number.trim(), bairro: f.bairro, comp: f.comp.trim(), ref: f.ref.trim() } : null,
      fee: fee(), items: S.cart.map(i => ({ qty: i.qty, title: itemTitle(i), detail: itemDetail(i), obs: i.obs || '', total: unitPrice(i) * i.qty, short: shortItem(i) })),
      subtotal: subtotal(), total: total(), pay: { method: S.pay.method, label: payLabel(), short: payShort(), troco: S.pay.method === 'dinheiro' && S.pay.troco === 'sim' ? parseMoney(S.pay.trocoVal) : 0 }, consent: f.consent
    };
    db.orders.push(o);
    const ph = digits(f.phone), ex = db.customers.find(c => digits(c.phone) === ph);
    if (ex) { ex.name = ex.name || o.customer.name; if (f.mode === 'entrega') ex.bairro = f.bairro; if (f.consent && !ex.optout) ex.consent = true; }
    else if (f.consent) db.customers.push({ id: uid('c'), name: o.customer.name, phone: ph, bairro: f.mode === 'entrega' ? f.bairro : '', note: '', consent: true, optout: false, origin: 'site' });
    DB.data = db; DB.save();
    persistCustomer();
    const msg = waMessage(o), wa = openWA(db.store.whatsapp, msg);
    S.done = { o, url: wa.url, opened: wa.opened, msg };
    S.cart = []; saveCart(); S.ck = 0; S.pay = { method: '', card: 'credito', troco: 'nao', trocoVal: '' };
    refreshChrome(); render(); confetti(); scrollTo({ top: $('#tabs').getBoundingClientRect().top + scrollY - ($('#top')?.offsetHeight || 68), behavior: 'smooth' });
  }
  function viewSuccess() {
    const { o, url, opened } = S.done;
    return `<section class="panel wrap"><div class="success card" style="padding:32px 20px">
      <svg class="ok" viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke="#5f7a2e" stroke-width="8"/><path d="M38 62l15 15 30-32" fill="none" stroke="#5f7a2e" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <h2>Pedido enviado!</h2><p style="font-size:18px;margin:8px 0 4px">Já já sua marmita quentinha chega aí 🍛</p>
      <p class="muted">Pedido <b>#${o.num}</b> · Total <b class="price">${money(o.total)}</b>${o.forDay ? ` · Encomenda para ${esc(o.forDay)}` : ''}</p>
      <div style="margin:22px 0 10px"><a class="cta green block" href="${esc(url)}" target="_blank" rel="noopener">${WA_ICON.replace('<svg', '<svg style="width:24px;height:24px"')} ${opened ? 'Abrir o WhatsApp de novo' : 'Enviar pedido no WhatsApp'}</a></div>
      <p class="muted" style="font-size:14px">${opened ? 'Abrimos o WhatsApp da loja com o pedido pronto. É só tocar em enviar.' : 'Toque no botão acima para mandar o pedido para a loja pelo WhatsApp.'}</p>
      <button class="link" id="cpMsg" style="margin-top:8px">Copiar texto do pedido</button>
      <div style="margin-top:20px"><button class="cta ghost" data-go="prato-do-dia">Voltar ao cardápio</button></div></div></section>`;
  }
  function confetti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = document.createElement('div'); c.className = 'confetti'; const cols = ['#bc5a10', '#d9731f', '#3f2809', '#5f7a2e', '#f2c230', '#fbe3cc'];
    c.innerHTML = Array.from({ length: 70 }, () => `<i style="left:${Math.random() * 100}%;background:${cols[Math.floor(Math.random() * cols.length)]};animation-delay:${Math.random() * .6}s;animation-duration:${2 + Math.random() * 1.6}s;transform:rotate(${Math.random() * 180}deg)"></i>`).join('');
    document.body.appendChild(c); setTimeout(() => c.remove(), 4200);
  }

  /* ---------- render ---------- */
  function render() {
    st = storeState(db);
    const v = { 'prato-do-dia': [viewPrato, bindPrato], 'monte-sua-marmita': [viewMonte, bindMonte], 'bebidas': [viewBebidas, bindBebidas], 'carrinho': [viewCarrinho, bindCarrinho] }[S.tab];
    root.innerHTML = v[0](); v[1]();
    const key = S.tab + '|' + S.day + '|' + S.b.step + '|' + S.ck + '|' + !!S.done;
    if (key === lastKey) root.firstElementChild?.classList.add('noanim'); lastKey = key;
    if (S.tab === 'carrinho' && S.done) { $('#cpMsg') && ($('#cpMsg').onclick = () => copyText(S.done.msg, 'Texto do pedido copiado!')); root.querySelectorAll('[data-go]').forEach(x => x.onclick = () => { S.done = null; go(x.dataset.go); }); }
    refreshChrome();
  }

  function shell() {
    const s = db.store, today = db.week[st.orderDow ?? st.now.dow] || db.week[1];
    document.body.className = '';
    document.getElementById('app').innerHTML = `
    <header class="top" id="top"><div class="wrap">
      <a class="brand" href="#prato-do-dia" aria-label="${esc(s.name)} – início"><img src="logo-t.png" alt=""><span><b>${esc(s.name)}</b><small>${esc(s.slogan)} · ${esc(s.city)}</small></span></a>
      <span class="status" id="status" role="status"></span>
      <a class="lockbtn" href="#admin" aria-label="Área do dono" title="Área do dono">${ic('lock')}</a>
      <button class="cartbtn" id="cartBtn" type="button">${ic('cart')}<span class="n hide" id="cartN">0</span></button>
    </div></header>
    <section class="hero"><div class="wrap">
      <div><h1>Comida caseira de verdade, <span>feita com carinho.</span></h1>
        <p class="lead">Marmitas fresquinhas todo dia em ${esc(s.city.split('/')[0])}. Peça o prato do dia ou monte a sua do seu jeito, e receba quentinha em casa ou no trabalho.</p>
        <div class="chips"><span class="chip">${ic('clock')}${esc(hoursText(db)[0])}</span><span class="chip">${ic('truck')}Entrega em ${db.bairros.length} bairros</span><span class="chip">${ic('store')}Retirada no local</span></div>
        <div class="row"><button class="cta" data-hgo="prato-do-dia">Ver o prato de hoje</button><button class="cta ghost" data-hgo="monte-sua-marmita">Monte sua marmita</button></div>
        <div class="notice">${ic('info')}<span id="heroMsg"></span></div></div>
      <div class="art floaty"><div style="position:absolute;inset:auto 8% -2% 8%;height:14%;background:radial-gradient(closest-side,rgba(63,40,9,.28),transparent);"></div>
        <div style="position:absolute;inset:6% 0 8%;display:grid;place-items:center;transform:rotate(-6deg)">${today.photo ? `<img src="${esc(today.photo)}" alt="" style="border-radius:34px;box-shadow:var(--shadow-up);max-height:100%;object-fit:cover">` : ART.marmita(today.art, 11)}</div>
        <div class="sticker" aria-hidden="true"><svg viewBox="0 0 120 120"><defs><path id="circT" d="M60 60m-43 0a43 43 0 1 1 86 0a43 43 0 1 1 -86 0"/></defs><circle cx="60" cy="60" r="58" fill="#bc5a10"/><circle cx="60" cy="60" r="52" fill="none" stroke="#fff" stroke-opacity=".35" stroke-dasharray="3 5"/><g class="spin"><text font-size="9.6" font-weight="800" fill="#fff" letter-spacing="1.1"><textPath href="#circT">FEITO COM CARINHO • COMIDA DE VÓ •</textPath></text></g><path d="M60 78s-16-9.5-16-20a8.5 8.5 0 0 1 16-4 8.5 8.5 0 0 1 16 4c0 10.5-16 20-16 20z" fill="#fff"/></svg></div>
        <span class="doodle d1">${DOODLE.heart}</span><span class="doodle d2">${DOODLE.spark}</span><span class="doodle d3">${DOODLE.leaf}</span><span class="doodle d4">${DOODLE.spark}</span><span class="doodle d5">${DOODLE.heart}</span>
        <svg class="steam" viewBox="0 0 420 360" style="position:absolute;inset:0"><path d="M150 120q-20 -30 0 -60t0 -60"/><path d="M210 110q-20 -30 0 -60t0 -60"/><path d="M270 120q-20 -30 0 -60t0 -60"/></svg></div>
    </div></section>
    <div class="marquee" aria-hidden="true"><div class="track">${Array(2).fill([...dayList().map(d => db.week[d].name), 'Feito na hora', 'Ingredientes fresquinhos', 'Tempero caseiro', 'Entrega quentinha'].map(t => `<span>${esc(t)}</span><i>${DOODLE.heart}</i>`).join('')).join('')}</div></div>
    <nav class="tabs" id="tabs" aria-label="Seções"><div class="wrap" role="tablist"><span class="pill" id="pill"></span>${TABS.map(t => `<button class="tab" role="tab" type="button" data-tab="${t.id}" aria-selected="false">${ic(t.icon)}${t.label}${t.id === 'carrinho' ? '<span class="b hide">0</span>' : ''}</button>`).join('')}</div></nav>
    <main id="main" role="tabpanel"></main>
    <section class="how band"><div class="wrap"><h2 class="reveal">Pedir é facinho</h2><p class="muted reveal" style="margin-top:6px">Em três passos a sua marmita sai do fogão direto pra sua mesa.</p>
      <div class="howgrid">${[['dish', 'Escolha', 'O prato do dia ou monte a sua com o que você mais gosta.'], ['heart', 'Do seu jeitinho', 'Tire o que não curte, escolha o tamanho e deixe uma observação.'], ['truck', 'Chega quentinha', 'Finalize e o pedido vai direto pro nosso WhatsApp. É só aguardar!']].map(([i, t, d], k) => `<div class="card howc reveal" style="transition-delay:${k * .12}s"><span class="hn">${k + 1}</span><span class="hi">${ic(i)}</span><h3>${t}</h3><p class="muted">${d}</p></div>`).join('')}</div></div></section>
    <section class="where band" id="onde-estamos"><div class="wrap wgrid">
      <div class="reveal"><h2>Onde estamos</h2><p class="lead2">${esc(s.address)}</p>
        <div class="chips" style="margin:14px 0 18px"><span class="chip">${ic('clock')}${esc(hoursText(db)[0])}</span><span class="chip">${ic('store')}Retirada no balcão</span></div>
        <div class="row"><a class="cta" href="https://www.google.com/maps/search/?api=1&query=${s.lat},${s.lng}" target="_blank" rel="noopener">${ic('map')} Abrir no Google Maps</a><a class="cta ghost" href="https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}" target="_blank" rel="noopener">${ic('pin')} Como chegar</a></div></div>
      <div class="mapcard card reveal">${s.mapEmbed ? `<iframe title="Mapa" src="https://www.google.com/maps?q=${s.lat},${s.lng}&z=16&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>` : MAPART}
        <a class="maplabel" href="https://www.google.com/maps/search/?api=1&query=${s.lat},${s.lng}" target="_blank" rel="noopener">${ic('pin')} ${esc(s.address.split(',').slice(0, 2).join(','))}</a></div>
    </div></section>
    <footer><div class="wrap">
      <div><img src="logo-t.png" alt="${esc(s.name)}"><p style="margin-top:10px">${esc(s.slogan)}. Comida caseira feita todos os dias, com ingredientes frescos.</p></div>
      <div><h4>Horários</h4>${hoursText(db).map(h => `<p>${esc(h)}</p>`).join('')}<p style="margin-top:6px">Pedidos até ${hfmt(s.cutoff)}</p></div>
      <div><h4>Contato</h4><p>${esc(s.address)}</p><p><a href="${waLink(s.whatsapp, 'Olá! Vim pelo site.')}" target="_blank" rel="noopener">WhatsApp ${esc(maskPhone(digits(s.whatsapp).slice(2)))}</a></p><p><a href="https://instagram.com/${esc(s.instagram)}" target="_blank" rel="noopener">@${esc(s.instagram)}</a></p></div>
      <div><h4>Sobre</h4><p style="font-size:14px;opacity:.85">Versão de demonstração: cardápio, preços, bairros, telefone e chave Pix são exemplos para teste.</p><p style="margin-top:8px"><a href="#admin">Área do dono (painel)</a></p></div>
    </div></footer>
    <a class="phonebtn" href="#celular">📱 Ver no celular</a>
    <a class="fab" href="${waLink(s.whatsapp, 'Olá! Vim pelo site e queria tirar uma dúvida.')}" target="_blank" rel="noopener" aria-label="Falar no WhatsApp">${WA_ICON}</a>
    <div class="cartbar" id="cartbar"><button type="button"><span></span><b class="price"></b></button></div>`;
    root = $('#main');
    $('#cartBtn').onclick = () => go('carrinho', 'force');
    $('#cartbar button').onclick = () => go('carrinho', 'force');
    document.querySelectorAll('.tab').forEach(t => t.onclick = () => go(t.dataset.tab, 'force'));
    document.querySelectorAll('[data-hgo]').forEach(t => t.onclick = () => go(t.dataset.hgo, 'force'));
    const tabsEl = $('#tabs .wrap');
    tabsEl.addEventListener('keydown', e => { if (!/Arrow(Left|Right)/.test(e.key)) return; const ts = [...document.querySelectorAll('.tab')], i = ts.findIndex(t => t.dataset.tab === S.tab), n = ts[(i + (e.key === 'ArrowRight' ? 1 : ts.length - 1)) % ts.length]; n.focus(); go(n.dataset.tab); });
  }

  function mount() {
    db = DB.data; st = storeState(db);
    shell();
    const h = location.hash.slice(1);
    show(TABS.some(t => t.id === h) ? h : 'prato-do-dia', false);
    addEventListener('resize', movePill);
    addEventListener('scroll', () => $('#top')?.classList.toggle('scrolled', scrollY > 10), { passive: true });
    setInterval(() => { if (document.getElementById('status')) refreshChrome(); }, 30000);
    document.fonts?.ready.then(movePill);
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 }) : null;
    document.querySelectorAll('.reveal').forEach(el => io ? io.observe(el) : el.classList.add('in'));
  }
  function onRoute(h) { if (TABS.some(t => t.id === h)) show(h, true); }
  function onExternal() { db = DB.data; if (root) render(); }
  return { mount, onRoute, onExternal };
})();
