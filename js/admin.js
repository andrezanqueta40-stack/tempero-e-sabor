/* Painel do dono (#admin): pedidos, cardápio, clientes, disparo do cardápio e configurações. */
'use strict';

const Admin = (() => {
  const TABS = [['pedidos', 'Pedidos', 'list'], ['cardapio', 'Cardápio', 'dish'], ['clientes', 'Clientes', 'users'], ['disparo', 'Enviar cardápio', 'send'], ['config', 'Loja e entrega', 'gear']];
  const STATUS = [['novo', 'Novo'], ['preparo', 'Em preparo'], ['saiu', 'Saiu para entrega'], ['entregue', 'Entregue'], ['cancelado', 'Cancelado']];
  const A = { kind: 'convite', inv: 0, tab: 'pedidos', date: null, fst: 'todos', q: '', cf: 'todos', aud: 'todos', bairros: [], run: null, sound: LS.get('ts_sound', false), seen: null };
  let db, root, audioCtx, pollT;
  const $ = (s, el = document) => el.querySelector(s);
  const authed = () => { if (A._auth) return true; try { return sessionStorage.getItem('ts_adm') === '1'; } catch { return false; } };

  /* ---------- som de novo pedido ---------- */
  function beep() {
    if (!A.sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const t = audioCtx.currentTime;
      [880, 1175, 1568].forEach((f, i) => { const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t + i * .16); g.gain.linearRampToValueAtTime(.25, t + i * .16 + .02); g.gain.exponentialRampToValueAtTime(.001, t + i * .16 + .3); o.connect(g).connect(audioCtx.destination); o.start(t + i * .16); o.stop(t + i * .16 + .32); });
    } catch { }
  }

  /* ---------- salvar campos (data-p="caminho.do.campo") ---------- */
  function setPath(path, val) { const ks = path.split('.'); let o = db; ks.slice(0, -1).forEach(k => o = o[k]); o[ks[ks.length - 1]] = val; }
  let saveT;
  function persist(msg = 'Salvo') { DB.data = db; DB.save(); clearTimeout(saveT); saveT = setTimeout(() => toast(msg + ' ✓'), 250); }
  function bindFields(el = root) {
    el.querySelectorAll('[data-p]').forEach(x => {
      const ev = x.type === 'checkbox' || x.tagName === 'SELECT' || x.type === 'time' ? 'change' : 'change';
      x.addEventListener(ev, () => {
        let v = x.type === 'checkbox' ? x.checked : x.value;
        if (x.dataset.t === 'money') { v = parseMoney(v); x.value = num2(v); }
        if (x.dataset.t === 'int') { v = Math.max(0, parseInt(v) || 0); x.value = v; }
        if (x.dataset.t === 'phone') v = digits(v);
        setPath(x.dataset.p, v); persist();
        if (x.dataset.rr) render();
      });
    });
  }

  /* ---------- login ---------- */
  function viewLogin() {
    document.getElementById('app').innerHTML = `<div class="login"><form class="card" id="lf" novalidate>
      <img src="logo-t.png" alt="Tempero & Sabor"><h2 style="font-size:28px">Área do dono</h2>
      <div style="text-align:left"><label class="f" for="lu">WhatsApp do dono</label><input class="inp" id="lu" autocomplete="username" inputmode="tel" maxlength="16" placeholder="(35) 99999-9999" required></div>
      <div style="text-align:left"><label class="f" for="lp">Senha</label><input class="inp" id="lp" type="password" autocomplete="current-password" required><div class="err" id="le"></div></div>
      <button class="cta block">Entrar</button>
      <a class="link" href="#prato-do-dia">← Voltar ao site</a></form></div>`;
    $('#lu').oninput = e => e.target.value = maskPhone(e.target.value);
    $('#lf').onsubmit = async e => {
      e.preventDefault();
      const wait = (A.lockUntil || 0) - Date.now();
      if (wait > 0) { $('#le').textContent = `Muitas tentativas. Tente de novo em ${Math.ceil(wait / 1000)}s.`; return; }
      const ok = normPhone($('#lu').value) === digits(db.admin.phone) && (await passHash($('#lp').value)) === db.admin.hash;
      if (ok) { A.tries = 0; A._auth = true; try { sessionStorage.setItem('ts_adm', '1'); } catch { } mount(); return; }
      A.tries = (A.tries || 0) + 1;
      if (A.tries >= 5) { A.lockUntil = Date.now() + 60000 * Math.min(10, A.tries - 4); }
      $('#le').textContent = A.tries >= 5 ? 'Muitas tentativas erradas. Aguarde um minuto.' : 'Número ou senha incorretos.'; $('#lp').classList.add('bad'); $('#lp').value = '';
    };
  }

  /* ---------- PEDIDOS ---------- */
  function ordersOf(date) { return db.orders.filter(o => o.date === date).sort((a, b) => b.createdAt.localeCompare(a.createdAt)); }
  function viewPedidos() {
    const all = ordersOf(A.date), list = A.fst === 'todos' ? all : all.filter(o => o.status === A.fst);
    const valid = all.filter(o => o.status !== 'cancelado'), sold = valid.reduce((s, o) => s + o.total, 0);
    const open = all.filter(o => ['novo', 'preparo', 'saiu'].includes(o.status)).length;
    return `<div class="kpis"><div class="card kpi"><small>Pedidos no dia</small><b>${all.length}</b></div><div class="card kpi"><small>Total vendido</small><b class="price">${money(sold)}</b></div><div class="card kpi"><small>Em andamento</small><b>${open}</b></div><div class="card kpi"><small>Ticket médio</small><b class="price">${money(valid.length ? sold / valid.length : 0)}</b></div></div>
      <div class="filters"><input type="date" class="inp" id="fdate" value="${A.date}" style="width:auto;min-height:40px"><button class="fchip" data-fst="todos" aria-pressed="${A.fst === 'todos'}">Todos (${all.length})</button>${STATUS.map(([k, l]) => `<button class="fchip" data-fst="${k}" aria-pressed="${A.fst === k}">${l} (${all.filter(o => o.status === k).length})</button>`).join('')}
        <span style="margin-left:auto" class="row"><button class="cta ${A.sound ? 'ghost' : ''} sm" id="snd">${ic('bell').replace('<svg', '<svg style="width:18px;height:18px"')} ${A.sound ? 'Som ligado' : 'Ativar som de alerta'}</button></span></div>
      ${list.length ? `<div class="olist">${list.map(orderCard).join('')}</div>` : `<div class="card empty">${ART.empty}<h3>Nenhum pedido ${A.fst === 'todos' ? 'neste dia' : 'com esse status'}</h3><p class="muted" style="margin-top:6px">Os pedidos feitos no site aparecem aqui na hora.</p></div>`}`;
  }
  function orderCard(o) {
    const i = STATUS.findIndex(s => s[0] === o.status), next = i < 3 ? STATUS[i + 1] : null;
    const t = new Date(o.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
    return `<article class="card ord ${o.status === 'novo' && A.fresh?.includes(o.id) ? 'new' : ''}"><header><h3>#${o.num} <small class="muted" style="font-size:15px">${t}</small></h3><span class="badge st-${o.status}">${STATUS[i][1]}</span></header>
      ${o.forDay ? `<div class="badge st-novo" style="justify-self:start">Encomenda para ${esc(o.forDay)}</div>` : ''}
      <div><b>${esc(o.customer.name)}</b> · <a href="${waLink('55' + o.customer.phone, `Olá, ${o.customer.name.split(' ')[0]}! Aqui é da ${db.store.name}, sobre o seu pedido #${o.num}.`)}" target="_blank" rel="noopener" style="color:#1f8f4e;font-weight:800">${esc(maskPhone(o.customer.phone))}</a></div>
      <div class="meta">${o.mode === 'entrega' ? `🛵 ${esc(o.address.street)}, ${esc(o.address.number)} – <b>${esc(o.address.bairro)}</b>${o.address.comp ? ` · ${esc(o.address.comp)}` : ''}${o.address.ref ? `<br>Ref.: ${esc(o.address.ref)}` : ''}` : '🏪 Retirada no local'}</div>
      <ul>${o.items.map(it => `<li><b>${it.qty}×</b> ${esc(it.title)}${it.detail ? `<br><small class="muted">${esc(it.detail)}</small>` : ''}${it.obs ? `<br><small style="color:var(--or);font-weight:800">Obs.: ${esc(it.obs)}</small>` : ''}</li>`).join('')}</ul>
      <div class="meta">💳 ${esc(o.pay.label)}</div>
      <div class="row" style="justify-content:space-between"><b class="price" style="font-size:20px">${money(o.total)}</b><span class="row" style="gap:6px">${o.status !== 'cancelado' && o.status !== 'entregue' ? `<button class="link red" data-cancel="${o.id}">Cancelar</button>` : ''}${next ? `<button class="cta sm" data-adv="${o.id}">${next[1]} →</button>` : ''}</span></div></article>`;
  }
  function bindPedidos() {
    $('#fdate').onchange = e => { A.date = e.target.value || spNow().date; render(); };
    root.querySelectorAll('[data-fst]').forEach(b => b.onclick = () => { A.fst = b.dataset.fst; render(); });
    $('#snd').onclick = () => { A.sound = !A.sound; LS.set('ts_sound', A.sound); if (A.sound) beep(); render(); };
    root.querySelectorAll('[data-adv]').forEach(b => b.onclick = () => { const o = db.orders.find(x => x.id === b.dataset.adv), i = STATUS.findIndex(s => s[0] === o.status); o.status = STATUS[i + 1][0]; persist('Status atualizado'); render(); });
    root.querySelectorAll('[data-cancel]').forEach(b => b.onclick = async () => { if (!(await confirmBox('Cancelar este pedido?', 'Sim, cancelar'))) return; db.orders.find(x => x.id === b.dataset.cancel).status = 'cancelado'; persist('Pedido cancelado'); render(); });
  }

  /* ---------- CARDÁPIO ---------- */
  const sw = (p, on, rr = '', cls = '') => `<label class="sw ${cls}"><input type="checkbox" data-p="${p}" ${on ? 'checked' : ''} ${rr ? 'data-rr="1"' : ''}><span></span></label>`;
  const mi = (p, v, w = '110px') => `<input class="inp price" data-p="${p}" data-t="money" value="${num2(v)}" inputmode="decimal" style="width:${w}">`;
  function viewCardapio() {
    const days = [1, 2, 3, 4, 5, 6, 0];
    const cat = (c, l) => `<div class="card asec"><h3>${l}</h3><div class="scroll"><table class="tbl stack"><thead><tr><th>Item</th><th>Acréscimo (R$)</th><th>Esgotado hoje</th><th></th></tr></thead><tbody>${db.build[c].map((o, i) => `<tr><td><input class="inp" data-p="build.${c}.${i}.name" value="${esc(o.name)}"></td><td>${mi(`build.${c}.${i}.add`, o.add)}</td><td>${sw(`build.${c}.${i}.out`, o.out, '', 'red')}</td><td><button class="ibtn" data-del="build.${c}.${i}" aria-label="Remover">${ic('trash')}</button></td></tr>`).join('')}</tbody></table></div><button class="link" data-addi="build.${c}">+ Adicionar item</button></div>`;
    const prod = (k, l) => `<div class="card asec"><h3>${l}</h3><div class="scroll"><table class="tbl stack"><thead><tr><th>Nome</th><th>Descrição</th><th>Preço (R$)</th><th>Esgotado</th><th></th></tr></thead><tbody>${db[k].map((o, i) => `<tr><td><input class="inp" data-p="${k}.${i}.name" value="${esc(o.name)}"></td><td><input class="inp" data-p="${k}.${i}.note" value="${esc(o.note || '')}"></td><td>${mi(`${k}.${i}.price`, o.price)}</td><td>${sw(`${k}.${i}.out`, o.out, '', 'red')}</td><td><button class="ibtn" data-del="${k}.${i}" aria-label="Remover">${ic('trash')}</button></td></tr>`).join('')}</tbody></table></div><button class="link" data-addi="${k}">+ Adicionar</button></div>`;
    return `<div class="card asec"><h3>Prato do dia – cardápio da semana</h3><p class="muted" style="margin:-6px 0 12px">As alterações aparecem no site na hora. Fotos: até ~1 MB, formato JPG ou PNG.</p>
      <div style="display:grid;gap:12px">${days.map(d => { const w = db.week[d]; return `<div class="card" style="padding:14px;display:grid;grid-template-columns:110px minmax(0,1fr);gap:14px;box-shadow:none"><div><div style="width:110px;height:84px;border-radius:12px;overflow:hidden;background:#f6d9b8;display:grid;place-items:center">${w.photo ? `<img src="${esc(w.photo)}" alt="" style="width:100%;height:100%;object-fit:cover">` : ART.marmita(w.art, d * 7 + 3).replace('<svg', '<svg style="width:96px"')}</div><label class="link" style="display:block;cursor:pointer">Trocar foto<input type="file" accept="image/*" data-photo="${d}" class="sr"></label>${w.photo ? `<button class="link red" data-nophoto="${d}">Remover foto</button>` : ''}</div>
        <div style="display:grid;gap:8px"><div class="row" style="justify-content:space-between"><b>${DAYS[d]}</b><span class="muted" style="font-size:13px">${db.store.hours[d].on ? 'Aberto' : 'Fechado neste dia'}</span></div><input class="inp" data-p="week.${d}.name" value="${esc(w.name)}" aria-label="Nome do prato de ${DAYS[d]}"><textarea class="inp" data-p="week.${d}.desc" aria-label="Descrição de ${DAYS[d]}" style="min-height:60px">${esc(w.desc)}</textarea></div></div>`; }).join('')}</div></div>
      <div class="card asec"><h3>Preços do prato do dia</h3><div class="row">${['P', 'M', 'G'].map(k => `<label style="display:grid;gap:4px"><span class="f" style="margin:0">${k} – ${esc(db.sizes[k].label)}</span>${mi(`dailyPrices.${k}`, db.dailyPrices[k], '130px')}</label>`).join('')}</div></div>
      <div class="card asec"><h3>Monte sua marmita – tamanhos, preços e limites</h3><div class="scroll"><table class="tbl"><thead><tr><th>Tam.</th><th>Nome</th><th>Peso</th><th>Preço</th>${CATS.map(([, l]) => `<th>${l.slice(0, 8)}${l.length > 8 ? '.' : ''}</th>`).join('')}</tr></thead><tbody>${['P', 'M', 'G'].map(k => { const z = db.sizes[k]; return `<tr><td><b>${k}</b></td><td><input class="inp" data-p="sizes.${k}.label" value="${esc(z.label)}" style="width:100px"></td><td><input class="inp" data-p="sizes.${k}.weight" value="${esc(z.weight)}" style="width:80px"></td><td>${mi(`sizes.${k}.price`, z.price, '96px')}</td>${CATS.map(([c]) => `<td><input class="inp" data-p="sizes.${k}.limits.${c}" data-t="int" value="${z.limits[c]}" inputmode="numeric" style="width:62px"></td>`).join('')}</tr>`; }).join('')}</tbody></table></div><p class="muted" style="font-size:13px;margin-top:8px">Os limites dizem quantas opções o cliente pode marcar em cada etapa.</p></div>
      ${CATS.map(([c, l]) => cat(c, l)).join('')}${prod('drinks', 'Bebidas')}${prod('extras', 'Extras e sobremesas')}`;
  }
  function resizeImg(file) {
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, 900 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * s; c.height = im.height * s; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .78)); }; im.onerror = rej; im.src = r.result; }; r.onerror = rej; r.readAsDataURL(file); });
  }
  function bindCardapio() {
    root.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
      const ks = b.dataset.del.split('.'), i = +ks.pop(); let arr = db; ks.forEach(k => arr = arr[k]);
      if (!(await confirmBox(`Remover "${arr[i].name}"?`, 'Remover'))) return; arr.splice(i, 1); persist('Removido'); render();
    });
    root.querySelectorAll('[data-addi]').forEach(b => b.onclick = () => {
      const ks = b.dataset.addi.split('.'); let arr = db; ks.forEach(k => arr = arr[k]);
      arr.push(ks[0] === 'build' ? { id: uid('x'), name: 'Novo item', add: 0, out: false } : { id: uid('x'), name: 'Novo item', note: '', price: 0, art: ks[0] === 'drinks' ? 'lata' : 'pudim', out: false });
      persist('Item adicionado'); render(); setTimeout(() => { const ins = root.querySelectorAll(`[data-p^="${b.dataset.addi}.${arr.length - 1}.name"]`); ins[0]?.focus(); ins[0]?.select(); }, 50);
    });
    root.querySelectorAll('[data-photo]').forEach(inp => inp.onchange = async () => { const f = inp.files[0]; if (!f) return; try { db.week[inp.dataset.photo].photo = await resizeImg(f); persist('Foto atualizada'); render(); } catch { toast('Não foi possível ler essa imagem.'); } });
    root.querySelectorAll('[data-nophoto]').forEach(b => b.onclick = () => { db.week[b.dataset.nophoto].photo = ''; persist('Foto removida'); render(); });
  }

  /* ---------- CLIENTES ---------- */
  function showHl() { setTimeout(() => { const r = root.querySelector('tr.hl'); r && r.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 60); setTimeout(() => { A.hl = []; }, 3000); }
  const cleanCust = () => db.customers.slice().sort((a, b) => (b.created || 0) - (a.created || 0)).filter(c => {
    const q = A.q.toLowerCase(); if (q && !(`${c.name} ${c.phone} ${c.bairro}`.toLowerCase().includes(q) || digits(c.phone).includes(digits(q) || '¬'))) return false;
    return A.cf === 'todos' || (A.cf === 'ok' && c.consent && !c.optout) || (A.cf === 'sem' && !c.consent) || (A.cf === 'sair' && c.optout);
  });
  function viewClientes() {
    const list = cleanCust(), ok = db.customers.filter(c => c.consent && !c.optout).length;
    return `<div class="kpis"><div class="card kpi"><small>Clientes cadastrados</small><b>${db.customers.length}</b></div><div class="card kpi"><small>Recebem o cardápio</small><b>${ok}</b></div><div class="card kpi"><small>Pediram para sair</small><b>${db.customers.filter(c => c.optout).length}</b></div></div>
      <div class="filters"><div style="position:relative;flex:1;min-width:200px"><input class="inp" id="cq" placeholder="Buscar por nome, WhatsApp ou bairro" value="${esc(A.q)}" style="padding-left:40px"><span style="position:absolute;left:12px;top:13px;width:20px;color:var(--br-soft)">${ic('search')}</span></div>
        ${[['todos', 'Todos'], ['ok', 'Recebem cardápio'], ['sem', 'Sem consentimento'], ['sair', 'Não enviar mais']].map(([k, l]) => `<button class="fchip" data-cf="${k}" aria-pressed="${A.cf === k}">${l}</button>`).join('')}</div>
      <div class="row" style="margin-bottom:12px"><button class="cta sm" id="cadd">${ic('plus').replace('<svg', '<svg style="width:18px;height:18px"')} Novo cliente</button><button class="cta ghost sm" id="cbulk">${ic('list').replace('<svg', '<svg style="width:18px;height:18px"')} Colar vários números</button><label class="cta ghost sm" style="cursor:pointer">${ic('upload').replace('<svg', '<svg style="width:18px;height:18px"')} Importar CSV<input type="file" accept=".csv,text/csv" id="cimp" class="sr"></label><button class="cta ghost sm" id="cexp">${ic('download').replace('<svg', '<svg style="width:18px;height:18px"')} Exportar CSV</button></div>
      <div class="card asec scroll" style="padding:8px 12px">${list.length ? `<table class="tbl stack"><thead><tr><th>Nome</th><th>WhatsApp</th><th>Bairro</th><th>Cardápio no WhatsApp</th><th>Origem</th><th></th></tr></thead><tbody>${list.map(c => `<tr class="${(A.hl || []).includes(c.id) ? 'hl' : ''}"><td><b>${esc(c.name)}</b>${c.note ? `<br><small class="muted">${esc(c.note)}</small>` : ''}</td><td class="price">${esc(maskPhone(c.phone))}</td><td>${esc(c.bairro || '—')}</td><td>${c.optout ? '<span class="badge st-cancelado">Não enviar mais</span>' : c.consent ? '<span class="badge st-entregue">Aceita</span>' : '<span class="badge st-preparo">Sem consentimento</span>'}</td><td>${c.origin === 'site' ? 'Site' : c.origin === 'csv' ? 'Planilha' : 'Manual'}</td><td><span class="row" style="gap:6px;flex-wrap:nowrap"><button class="ibtn" data-cedit="${c.id}" aria-label="Editar">${ic('edit')}</button><button class="ibtn" data-cdel="${c.id}" aria-label="Excluir">${ic('trash')}</button></span></td></tr>`).join('')}</tbody></table>` : '<p class="muted" style="padding:20px;text-align:center">Nenhum cliente encontrado.</p>'}</div>
      <p class="muted" style="font-size:13px">LGPD: só recebem o cardápio clientes com consentimento e que não pediram para sair. Formato do CSV: nome, whatsapp, bairro, observacao, aceita_cardapio (sim/não).</p>`;
  }
  function custForm(c) {
    const isNew = !c; c = c || { id: uid('c'), name: '', phone: '', bairro: '', note: '', consent: true, optout: false, origin: 'manual' };
    modal(`<h3>${isNew ? 'Novo cliente' : 'Editar cliente'}</h3><form id="cf" style="display:grid;gap:12px;margin-top:14px" novalidate>
      <div><label class="f" for="cn">Nome</label><input class="inp" id="cn" value="${esc(c.name)}" maxlength="60"><div class="err" id="cne"></div></div>
      <div><label class="f" for="cp">WhatsApp</label><input class="inp" id="cp" value="${esc(maskPhone(c.phone))}" inputmode="tel" maxlength="16" placeholder="(35) 99999-9999"><div class="err" id="cpe"></div></div>
      <div><label class="f" for="cb">Bairro</label><select class="inp" id="cb"><option value="">—</option>${db.bairros.map(b => `<option ${b.name === c.bairro ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select></div>
      <div><label class="f" for="co">Observação</label><input class="inp" id="co" value="${esc(c.note)}" maxlength="120"></div>
      <label class="check"><input type="checkbox" id="cc" ${c.consent ? 'checked' : ''}><span>Aceita receber o cardápio pelo WhatsApp (consentimento – LGPD)</span></label>
      <label class="check" style="padding-top:0"><input type="checkbox" id="cx" ${c.optout ? 'checked' : ''}><span>Não enviar mais (descadastro)</span></label>
      <div class="row" style="justify-content:flex-end"><button type="button" class="cta ghost sm" data-close>Cancelar</button><button class="cta sm">Salvar</button></div></form>`, (el, close) => {
      el.querySelector('#cp').oninput = e => e.target.value = maskPhone(normPhone(e.target.value) || e.target.value);
      el.querySelector('#cf').onsubmit = e => {
        e.preventDefault(); const name = el.querySelector('#cn').value.trim(), ph = normPhone(el.querySelector('#cp').value); let bad = false;
        el.querySelector('#cne').textContent = name.length < 2 ? (bad = true, 'Digite o nome.') : '';
        el.querySelector('#cpe').textContent = ph.length < 10 || ph.length > 11 ? (bad = true, 'Número incompleto. Digite DDD + número, ex.: (35) 99883-6935.') : db.customers.some(x => x.id !== c.id && digits(x.phone) === ph) ? (bad = true, 'Já existe um cliente com esse WhatsApp.') : '';
        if (bad) return;
        Object.assign(c, { name, phone: ph, bairro: el.querySelector('#cb').value, note: el.querySelector('#co').value.trim(), consent: el.querySelector('#cc').checked, optout: el.querySelector('#cx').checked });
        if (isNew) { c.created = Date.now(); db.customers.push(c); A.q = ''; A.cf = 'todos'; }
        A.hl = [c.id]; persist(isNew ? `${name} foi salvo(a)` : 'Cliente atualizado'); close(); render(); showHl();
      };
    });
  }
  function parseCSV(t) {
    const delim = (t.split('\n')[0].match(/;/g) || []).length > (t.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < t.length; i++) { const ch = t[i]; if (q) { if (ch === '"' && t[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; } else if (ch === '"') q = true; else if (ch === delim) { row.push(cur); cur = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; } else cur += ch; }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(r => r.some(x => x.trim()));
  }
  function toCSV() { const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`; return ['nome,whatsapp,bairro,observacao,aceita_cardapio,nao_enviar'].concat(db.customers.map(c => [c.name, maskPhone(c.phone), c.bairro, c.note, c.consent ? 'sim' : 'não', c.optout ? 'sim' : 'não'].map(q).join(','))).join('\n'); }
  function bindClientes() {
    const cq = $('#cq'); cq.oninput = () => { A.q = cq.value; const pos = cq.selectionStart; render(); const n = $('#cq'); n.focus(); n.setSelectionRange(pos, pos); };
    root.querySelectorAll('[data-cf]').forEach(b => b.onclick = () => { A.cf = b.dataset.cf; render(); });
    $('#cadd').onclick = () => custForm();
    $('#cbulk').onclick = () => modal(`<h3>Colar vários clientes</h3><p class="muted" style="margin:6px 0 10px;font-size:14px">Um por linha. Pode ser só o número ou "Nome, número". Ex.:<br>Maria, (35) 99876-1234<br>35991234567</p>
      <textarea class="inp" id="bl" style="min-height:180px" placeholder="Nome, número"></textarea>
      <label class="check"><input type="checkbox" id="bc" checked><span>Esses clientes aceitaram receber mensagens da loja pelo WhatsApp (LGPD)</span></label>
      <div class="err" id="ble"></div><div class="row" style="justify-content:flex-end;margin-top:10px"><button class="cta ghost sm" data-close>Cancelar</button><button class="cta sm" id="bok">Salvar clientes</button></div>`, (el, close) => {
      el.querySelector('#bok').onclick = () => {
        let add = 0, dup = 0, bad = 0; const hl = []; const consent = el.querySelector('#bc').checked;
        el.querySelector('#bl').value.split('\n').map(l => l.trim()).filter(Boolean).forEach(l => {
          const m = l.match(/^(.*?)[,;\-–]?\s*(\+?[\d\s().-]{10,})\s*$/); const ph = normPhone(m ? m[2] : l);
          if (ph.length < 10 || ph.length > 11) { bad++; return; }
          if (db.customers.some(c => digits(c.phone) === ph)) { dup++; return; }
          const name = (m && m[1] ? m[1] : '').replace(/[,;\-–]\s*$/, '').trim() || 'Cliente ' + ph.slice(-4);
          const nc = { id: uid('c'), name, phone: ph, bairro: '', note: '', consent, optout: false, origin: 'manual', created: Date.now() + add }; db.customers.push(nc); hl.push(nc.id); add++;
        });
        if (!add && !dup) { el.querySelector('#ble').textContent = 'Nenhum número válido encontrado (use DDD + número).'; return; }
        A.q = ''; A.cf = 'todos'; A.hl = hl; persist(`${add} cliente(s) salvo(s)`); close(); render(); showHl();
        if (dup || bad) toast(`${add} salvo(s) · ${dup} já existia(m) · ${bad} inválido(s)`);
      };
    });
    root.querySelectorAll('[data-cedit]').forEach(b => b.onclick = () => custForm(db.customers.find(c => c.id === b.dataset.cedit)));
    root.querySelectorAll('[data-cdel]').forEach(b => b.onclick = async () => { const c = db.customers.find(x => x.id === b.dataset.cdel); if (!(await confirmBox(`Excluir ${c.name}? Essa ação não pode ser desfeita.`, 'Excluir'))) return; db.customers = db.customers.filter(x => x !== c); persist('Cliente excluído'); render(); });
    $('#cimp').onchange = async e => {
      const f = e.target.files[0]; if (!f) return; const rows = parseCSV(await f.text()); let add = 0, upd = 0, bad = 0;
      const head = rows[0].map(h => h.toLowerCase().trim()); const hasHead = head.some(h => /nome|whats|telefone/.test(h));
      const ix = k => hasHead ? head.findIndex(h => h.includes(k)) : { nome: 0, whats: 1, bairro: 2, obs: 3, aceita: 4 }[k];
      (hasHead ? rows.slice(1) : rows).forEach(r => {
        const name = (r[ix('nome')] || '').trim(), ph = normPhone(r[ix('whats')] ?? r[ix('telefone')]);
        if (name.length < 2 || ph.length < 10 || ph.length > 11) { bad++; return; }
        const ac = ix('aceita') >= 0 ? /^(s|sim|y|yes|1|true)/i.test((r[ix('aceita')] || '').trim()) : false;
        const ex = db.customers.find(c => digits(c.phone) === ph);
        if (ex) { ex.name = name; ex.bairro = r[ix('bairro')]?.trim() || ex.bairro; upd++; }
        else { db.customers.push({ id: uid('c'), name, phone: ph, bairro: (r[ix('bairro')] || '').trim(), note: (r[ix('obs')] || '').trim(), consent: ac, optout: false, origin: 'csv', created: Date.now() + add }); add++; }
      });
      persist('Importação concluída'); render();
      modal(`<h3>Importação concluída</h3><p style="margin:10px 0">${add} novo(s), ${upd} atualizado(s)${bad ? `, ${bad} linha(s) ignorada(s) por nome ou WhatsApp inválido` : ''}.</p><p class="muted" style="font-size:14px">Clientes importados sem a coluna "aceita_cardapio = sim" ficam sem consentimento e não recebem o cardápio até você marcar.</p><div class="row" style="justify-content:flex-end;margin-top:14px"><button class="cta sm" data-close>Ok</button></div>`);
    };
    $('#cexp').onclick = () => {
      const csv = toCSV(); let ok = false;
      try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })); a.download = 'clientes-tempero-e-sabor.csv'; document.body.appendChild(a); a.click(); a.remove(); ok = true; } catch { }
      modal(`<h3>Exportar clientes</h3><p class="muted" style="margin:8px 0">${ok ? 'O download começou. Se não aparecer, copie o conteúdo abaixo e cole numa planilha.' : 'Copie o conteúdo abaixo e cole numa planilha.'}</p><textarea class="inp" style="min-height:200px;font-size:13px" readonly>${esc(csv)}</textarea><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="cta ghost sm" data-close>Fechar</button><button class="cta sm" id="cpcsv">Copiar</button></div>`, el => el.querySelector('#cpcsv').onclick = () => copyText(csv, 'CSV copiado!'));
    };
  }

  /* ---------- DISPARO DO CARDÁPIO ---------- */
  function sendDay() { const st = storeState(db); return st.orderDow ?? st.now.dow; }
  const curTpl = () => A.kind === 'convite' ? (db.inviteText || db.invites[A.inv % db.invites.length]) + db.inviteFoot : db.template;
  const greet = () => { const m = spNow().min; return m < 720 ? 'Bom dia' : m < 1080 ? 'Boa tarde' : 'Boa noite'; };
  function fillMsg(tpl, c) {
    const d = db.week[sendDay()], s = db.store;
    return tpl.replace(/\{nome\}/g, (c?.name || 'cliente').split(' ')[0]).replace(/\{loja\}/g, s.name).replace(/\{prato\}/g, d?.name || '').replace(/\{p\}/g, num2(db.dailyPrices.P)).replace(/\{m\}/g, num2(db.dailyPrices.M)).replace(/\{g\}/g, num2(db.dailyPrices.G)).replace(/\{pedir\}/g, s.siteUrl ? `pelo site ${s.siteUrl}` : 'respondendo esta mensagem').replace(/\{link\}/g, s.siteUrl || 'aqui pelo WhatsApp').replace(/\{saudacao\}/g, greet()).replace(/\{horario\}/g, hfmt(s.cutoff));
  }
  const eligible = () => db.customers.filter(c => c.consent && !c.optout && (A.aud === 'todos' || A.bairros.includes(c.bairro)));
  function viewDisparo() {
    if (A.run) return viewRun();
    const el = eligible(), d = db.week[sendDay()], usedB = [...new Set(db.customers.map(c => c.bairro).filter(Boolean))];
    return `<div class="card asec" style="background:linear-gradient(135deg,#fff,#fff3e4)"><div class="row" style="justify-content:space-between"><div><h3 style="margin:0">📲 ${A.kind === 'convite' ? 'Convidar clientes para pedir' : 'Enviar cardápio de ' + (sendDay() === spNow().dow ? 'hoje' : DAYS[sendDay()].toLowerCase())}</h3><p class="muted">Prato: <b>${esc(d?.name || '—')}</b> · ${el.length} cliente(s) vão receber</p></div><button class="cta" id="startSend" ${el.length ? '' : 'disabled'}>${ic('send').replace('<svg', '<svg style="width:20px;height:20px"')} Enviar para ${el.length} cliente(s)</button></div></div>
      <div class="bgrid" style="grid-template-columns:minmax(0,1fr) minmax(0,420px)"><div>
        <div class="card asec"><h3>Para quem</h3><div class="filters"><button class="fchip" data-aud="todos" aria-pressed="${A.aud === 'todos'}">Todos com consentimento</button><button class="fchip" data-aud="bairro" aria-pressed="${A.aud === 'bairro'}">Escolher bairros</button></div>
          ${A.aud === 'bairro' ? `<div class="filters">${usedB.map(b => `<button class="fchip" data-bb="${esc(b)}" aria-pressed="${A.bairros.includes(b)}">${esc(b)}</button>`).join('')}</div>` : ''}<p class="muted" style="font-size:13px">Quem pediu para sair ou não deu consentimento nunca entra na lista.</p></div>
        <div class="card asec"><h3>Tipo de mensagem</h3><div class="filters"><button class="fchip" data-kind="convite" aria-pressed="${A.kind === 'convite'}">💛 Convite fofo</button><button class="fchip" data-kind="cardapio" aria-pressed="${A.kind === 'cardapio'}">🍛 Cardápio do dia</button></div>
          ${A.kind === 'convite' ? `<button class="cta block" id="genInv" style="margin-top:4px">✨ Gerar mensagem fofa</button><p class="muted" style="font-size:13px;margin-top:6px">Cada clique cria um convite diferente. Você pode ajustar o texto abaixo.</p>` : ''}</div>
        <div class="card asec"><h3>Mensagem</h3><textarea class="inp" id="tpl" style="min-height:150px">${esc(A.kind === 'convite' ? (db.inviteText || db.invites[A.inv % db.invites.length]) : db.template)}</textarea><p class="muted" style="font-size:13px;margin-top:6px">Variáveis: {saudacao} {nome} {loja} {prato} {p} {m} {g} {pedir} {horario}</p><button class="link" id="tplReset">Restaurar texto padrão</button></div>
        <div class="card asec"><h3>Mandar para todos de uma vez (grátis)</h3><p style="font-size:15px">Use a <b>lista de transmissão</b> do WhatsApp Business: você manda uma vez e a mensagem chega para todos da lista, cada um no seu privado.</p>
          <ol style="font-size:14px;padding-left:20px;margin:8px 0;color:var(--br2)"><li>Copie a mensagem abaixo.</li><li>No WhatsApp Business: ⋮ → Nova transmissão → escolha os clientes (até 256 por lista).</li><li>Cole e envie. Só recebe quem salvou o número da loja na agenda.</li></ol>
          <div class="row"><button class="cta sm" id="cpBroad">${ic('copy').replace('<svg', '<svg style="width:18px;height:18px"')} Copiar mensagem</button><button class="cta ghost sm" id="cpNums">Copiar números dos clientes</button></div></div>
        <div class="card asec"><h3>Como enviar</h3><div class="seg" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">
          ${db.store.apiUrl ? '' : '<!--'}<button type="button" class="segb" data-smode="auto" aria-pressed="${sendMode() === 'auto'}">${ic('send')}<span>Automático, sem abrir o WhatsApp<small>${db.store.apiUrl ? 'Conectado. Clique em enviar e o site manda para todos, um por vez, com pausa.' : 'Precisa conectar a API oficial do WhatsApp (Meta). Toque para ver como.'}</small></span></button>
          ${db.store.apiUrl ? '' : '-->'}<button type="button" class="segb" data-smode="manual" aria-pressed="${sendMode() === 'manual'}">${WA_ICON.replace('<svg', '<svg style="width:26px;height:26px;color:#1f8f4e"')}<span>Pelo WhatsApp, um por vez (grátis)<small>Abre a conversa de cada cliente com a mensagem pronta e você toca em enviar.</small></span></button></div>
          ${sendMode() === 'auto' && !db.store.apiUrl ? `<div class="box"><b>Ainda não conectado.</b><p style="font-size:14px;margin-top:6px">Para o site enviar sozinho, sem abrir o WhatsApp, é preciso a API oficial do WhatsApp Business (Meta): número comercial verificado, modelo de mensagem aprovado pela Meta e o servidor do site com o token. Quando estiver pronto, cole aqui o endereço do servidor de envio:</p><input class="inp" data-p="store.apiUrl" data-rr="1" placeholder="https://seusite.com.br/api/whatsapp" style="margin-top:8px"></div>` : ''}
          ${sendMode() === 'auto' ? `<div style="margin-top:12px"><label class="f" for="apik">Chave do painel (PAINEL_CHAVE)</label><input class="inp" id="apik" type="password" data-p="store.apiKey" value="${esc(db.store.apiKey || '')}" placeholder="a mesma senha longa colocada no servidor">${db.store.apiUrl ? `<p class="muted" style="font-size:13px;margin-top:6px">Servidor: ${esc(db.store.apiUrl)} · <button class="link" data-p-clear="1" id="apiClear">desconectar</button></p>` : ''}</div>` : ''}</div>
        <div class="card asec"><h3>Ritmo do envio</h3><p class="muted" style="font-size:14px;margin:-4px 0 10px">Mandar aos poucos protege o número contra travamento e bloqueio.</p><div class="row">
          <label style="display:grid;gap:4px"><span class="f" style="margin:0">Pausa entre clientes (seg.)</span><input class="inp" data-p="store.sendGap" data-t="int" value="${db.store.sendGap || 30}" inputmode="numeric" style="width:120px"></label>
          <label style="display:grid;gap:4px"><span class="f" style="margin:0">Mensagens por lote</span><input class="inp" data-p="store.sendBatch" data-t="int" value="${db.store.sendBatch || 10}" inputmode="numeric" style="width:120px"></label>
          <label style="display:grid;gap:4px"><span class="f" style="margin:0">Descanso entre lotes (min.)</span><input class="inp" data-p="store.sendPause" data-t="int" value="${db.store.sendPause || 5}" inputmode="numeric" style="width:120px"></label></div></div>
        <div class="card asec"><h3>Envio agendado</h3><div class="row"><label class="row" style="gap:10px">${sw('store.autoSend', db.store.autoSend)}<span>Enviar automaticamente nos dias de funcionamento às</span></label><input type="time" class="inp" data-p="store.sendTime" value="${esc(db.store.sendTime)}" style="width:auto"></div><p class="muted" style="font-size:13px;margin-top:8px">O agendamento roda no servidor e só funciona com a API oficial configurada. Até lá, use o envio assistido.</p></div>
      </div><div><div class="card asec" style="position:sticky;top:90px"><h3>Prévia</h3><p class="muted" style="font-size:13px;margin-bottom:10px">Como ${esc(el[0]?.name.split(' ')[0] || 'o cliente')} vai receber:</p><div class="msgprev" id="prev">${esc(fillMsg(curTpl(), el[0]))}</div></div></div></div>
      <div class="card asec"><h3>Histórico de envios</h3>${db.broadcasts.length ? `<div class="scroll"><table class="tbl stack"><thead><tr><th>Data</th><th>Mensagem</th><th>Público</th><th>Abertos no WhatsApp</th><th>Pulados</th><th>Modo</th></tr></thead><tbody>${db.broadcasts.slice().reverse().map(b => `<tr><td>${new Date(b.at).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</td><td>${esc(b.dish)}</td><td>${b.total}</td><td>${b.sent}</td><td>${b.skipped}</td><td>${b.mode}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Nenhum envio ainda.</p>'}</div>`;
  }
  /* Envio aos poucos: pausa entre clientes e um descanso a cada lote, para o WhatsApp não travar nem bloquear o número. */
  const sendMode = () => db.store.apiUrl ? (A.smode || 'auto') : 'manual';  // sem servidor da API: sempre o modo grátis, um por vez
  const gapMs = () => Math.max(10, +db.store.sendGap || 30) * 1000;
  const batchN = () => Math.max(1, +db.store.sendBatch || 10);
  const pauseMs = () => Math.max(1, +db.store.sendPause || 5) * 60000;
  const saveRun = () => LS.set('ts_run', A.run);
  function nextAt() {
    const r = A.run; if (!r.last) return 0;
    return r.last + (r.inBatch >= batchN() ? pauseMs() : gapMs());
  }
  const fmtWait = ms => { const t = Math.ceil(ms / 1000), m = Math.floor(t / 60), x = t % 60; return m ? `${m}min ${String(x).padStart(2, '0')}s` : `${x}s`; };
  function viewRun() {
    const r = A.run, okN = r.list.filter(x => x.st === 'ok').length, skN = r.list.filter(x => x.st === 'skip').length, flN = r.list.filter(x => x.st === 'fail').length, done = okN + skN + flN, pct = Math.round(done / r.list.length * 100), nx = r.list.find(x => !x.st);
    return `<div class="card asec"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${r.mode === 'auto' ? 'Enviando automático, aos poucos' : 'Enviando aos poucos'}</h3><span class="row" style="gap:6px">${r.mode === 'auto' ? `<button class="cta ghost sm" id="pauseRun">${r.paused ? 'Continuar' : 'Pausar'}</button>` : ''}<button class="cta ghost sm" id="endRun">Parar e salvar</button></span></div>
      <div class="prog" style="margin-top:14px"><i style="width:${pct}%"></i></div><p class="muted" style="margin-bottom:14px"><b>${okN}</b> enviada(s) · ${skN} pulada(s)${flN ? ` · ${flN} falhou/falharam` : ''} · ${r.list.length - done} faltando</p>
      ${nx ? `<div id="sendBox"></div>
        <div class="msgprev" style="margin-top:12px;max-width:none">${esc(nx.msg)}</div>` : `<div class="box" style="text-align:center"><b>Pronto! Todos os clientes da lista receberam o convite.</b><p class="muted" style="font-size:14px;margin-top:4px">Toque em "Parar e salvar" para guardar no histórico.</p></div>`}
      <p class="muted" style="font-size:13px;margin-top:12px">🐢 Pausa de ${Math.round(gapMs() / 1000)}s entre cada cliente e descanso de ${Math.round(pauseMs() / 60000)} min a cada ${batchN()} mensagens. Isso evita que o WhatsApp trave ou bloqueie o número. Dá para fechar e continuar depois: o envio fica salvo.</p>
      <div class="sendlist" style="margin-top:14px">${r.list.map((x, i) => `<div class="sendrow"><div><b>${i + 1}. ${esc(x.c.name)}</b><br><small class="muted">${esc(maskPhone(x.c.phone))}${x.c.bairro ? ' · ' + esc(x.c.bairro) : ''}</small></div>${x.st === 'ok' ? '<span class="badge st-entregue">Enviada ✓</span>' : x.st === 'skip' ? '<span class="badge st-cancelado">Pulada</span>' : x.st === 'fail' ? '<span class="badge st-cancelado" style="color:var(--red)">Falhou</span>' : x === nx ? '<span class="badge st-novo">Próxima</span><button class="link red" data-skip="' + x.c.id + '">Pular</button>' : '<button class="link red" data-skip="' + x.c.id + '">Pular</button>'}</div>`).join('')}</div></div>`;
  }
  let runT;
  function tickRun() {
    const box = $('#sendBox'); if (!box || !A.run) { clearInterval(runT); return; }
    const nx = A.run.list.find(x => !x.st); if (!nx) return;
    const wait = nextAt() - Date.now();
    if (wait > 0) {
      const pause = A.run.inBatch >= batchN();
      const html = `<div class="cta block" style="background:#efe2cf;color:var(--br);box-shadow:none;cursor:default">⏳ ${pause ? 'Descansando um pouquinho' : 'Aguarde'}: próximo em ${fmtWait(wait)}</div>`;
      box.innerHTML = html; box.dataset.k = 'wait';
    } else if (A.run.mode === 'auto') {
      if (A.run.busy || A.run.paused) { box.innerHTML = `<div class="cta block" style="background:#efe2cf;color:var(--br);box-shadow:none;cursor:default">${A.run.paused ? '⏸️ Pausado' : '📤 Enviando para ' + esc(nx.c.name.split(' ')[0]) + '…'}</div>`; return; }
      sendAuto(nx);
    } else if (box.dataset.k !== 'go:' + nx.c.id) {
      box.dataset.k = 'go:' + nx.c.id;
      box.innerHTML = `<a class="cta green block" id="nextCli" href="${esc(waLink('55' + nx.c.phone, nx.msg))}" target="_blank" rel="noopener">${WA_ICON.replace('<svg', '<svg style="width:22px;height:22px"')} Enviar para ${esc(nx.c.name.split(' ')[0])}</a>`;
      $('#nextCli').onclick = () => {
        const r = A.run; if (r.inBatch >= batchN()) r.inBatch = 0;
        nx.st = 'ok'; r.last = Date.now(); r.inBatch = (r.inBatch || 0) + 1; saveRun();
        setTimeout(render, 80);
      };
    }
  }
  async function sendAuto(nx) {
    const r = A.run; r.busy = true; tickRun();
    if (r.inBatch >= batchN()) r.inBatch = 0;
    try {
      const res = await fetch(db.store.apiUrl.replace(/\/$/, '') + '/send', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-painel-chave': db.store.apiKey || '' }, body: JSON.stringify({ to: '55' + nx.c.phone, name: nx.c.name, text: nx.msg, kind: r.kind, params: { nome: nx.c.name.split(' ')[0], ...r.params } }) });
      nx.st = res.ok ? 'ok' : 'fail';
    } catch { nx.st = 'fail'; }
    r.busy = false; r.last = Date.now(); r.inBatch = (r.inBatch || 0) + 1; saveRun(); render();
  }
  function finishRun() {
    const r = A.run; if (!r) return;
    if (r.list.some(x => x.st)) db.broadcasts.push({ id: uid('b'), at: r.at, dish: r.kind === 'convite' ? 'Convite' : r.dish, total: r.list.length, sent: r.list.filter(x => x.st === 'ok').length, skipped: r.list.filter(x => x.st === 'skip' || x.st === 'fail').length, mode: r.mode === 'auto' ? 'Automático' : 'Aos poucos' });
    A.run = null; try { localStorage.removeItem('ts_run'); } catch { } persist('Envio salvo no histórico');
  }
  function bindDisparo() {
    if (A.run) {
      root.querySelectorAll('[data-skip]').forEach(b => b.onclick = () => { const x = A.run.list.find(y => y.c.id === b.dataset.skip); if (x) x.st = 'skip'; saveRun(); render(); });
      $('#endRun').onclick = () => { finishRun(); render(); };
      $('#pauseRun') && ($('#pauseRun').onclick = () => { A.run.paused = !A.run.paused; saveRun(); render(); });
      clearInterval(runT); tickRun(); runT = setInterval(tickRun, 1000);
      return;
    }
    $('#apiClear') && ($('#apiClear').onclick = () => { db.store.apiUrl = ''; persist('Servidor desconectado'); render(); });
    root.querySelectorAll('[data-smode]').forEach(b => b.onclick = () => { A.smode = b.dataset.smode; render(); });
    root.querySelectorAll('[data-kind]').forEach(b => b.onclick = () => { A.kind = b.dataset.kind; render(); });
    $('#genInv') && ($('#genInv').onclick = () => { A.inv = (A.inv + 1 + Math.floor(Math.random() * (db.invites.length - 1))) % db.invites.length; db.inviteText = ''; persist('Nova mensagem gerada'); render(); const p = $('#prev'); p.style.animation = 'none'; void p.offsetWidth; p.style.animation = 'pop .45s var(--ease)'; });
    const tpl = $('#tpl'); tpl.oninput = () => { if (A.kind === 'convite') db.inviteText = tpl.value; else db.template = tpl.value; $('#prev').textContent = fillMsg(curTpl(), eligible()[0]); clearTimeout(tpl._t); tpl._t = setTimeout(() => { DB.data = db; DB.save(); }, 400); };
    $('#cpBroad').onclick = () => copyText(fillMsg(curTpl(), { name: 'pessoal' }).replace(/^(Oii|Oi|Olá|Psiu|Bom dia|Boa tarde|Boa noite), pessoal!/, '$1, pessoal!'), 'Mensagem copiada! Cole na lista de transmissão.');
    $('#cpNums').onclick = () => copyText(eligible().map(c => `${c.name}: +55 ${maskPhone(c.phone)}`).join('\n'), 'Números copiados!');
    $('#tplReset').onclick = () => { if (A.kind === 'convite') db.inviteText = ''; else db.template = DEFAULT_DB.template; persist('Texto restaurado'); render(); };
    root.querySelectorAll('[data-aud]').forEach(b => b.onclick = () => { A.aud = b.dataset.aud; render(); });
    root.querySelectorAll('[data-bb]').forEach(b => b.onclick = () => { const v = b.dataset.bb; A.bairros = A.bairros.includes(v) ? A.bairros.filter(x => x !== v) : [...A.bairros, v]; render(); });
    $('#startSend').onclick = () => {
      const list = eligible(); if (!list.length) return;
      if (sendMode() === 'auto' && !db.store.apiUrl) { toast('Conecte a API oficial do WhatsApp primeiro, ou escolha "Pelo WhatsApp, um por vez".'); return; }
      A.run = { at: new Date().toISOString(), dish: db.week[sendDay()]?.name || '', list: list.map(c => ({ c: { id: c.id, name: c.name, phone: c.phone, bairro: c.bairro }, msg: fillMsg(curTpl(), c), st: '' })), kind: A.kind, last: 0, inBatch: 0, mode: sendMode(), params: { prato: db.week[sendDay()]?.name || '', loja: db.store.name } };
      saveRun(); render(); scrollTo({ top: 0, behavior: 'smooth' });
    };
  }

  /* ---------- CONFIG ---------- */
  function viewConfig() {
    const s = db.store, st = storeState(db);
    return `<div class="card asec"><h3>Loja aberta ou fechada</h3><p class="muted" style="margin:-6px 0 12px">Agora: <b style="color:${st.open ? 'var(--ol)' : 'var(--red)'}">${st.open ? 'ABERTO' : 'FECHADO'}</b> · ${esc(st.msg)}</p>
      <div class="seg" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr))">${[['auto', 'Automático', 'Segue os horários'], ['open', 'Abrir agora', 'Ignora o horário'], ['closed', 'Fechar agora', 'Não recebe pedidos']].map(([k, l, d]) => `<button class="segb" data-mode="${k}" aria-pressed="${s.mode === k}"><span>${l}<small>${d}</small></span></button>`).join('')}</div></div>
      <div class="card asec"><h3>Dias e horários de funcionamento</h3><div class="scroll"><table class="tbl"><tbody>${[1, 2, 3, 4, 5, 6, 0].map(d => { const h = s.hours[d]; return `<tr><td style="width:56px">${sw(`store.hours.${d}.on`, h.on, '1')}</td><td><b>${DAYS[d]}</b></td><td><input type="time" class="inp" data-p="store.hours.${d}.open" value="${h.open}" ${h.on ? '' : 'disabled'} style="width:auto"></td><td>às</td><td><input type="time" class="inp" data-p="store.hours.${d}.close" value="${h.close}" ${h.on ? '' : 'disabled'} style="width:auto"></td></tr>`; }).join('')}</tbody></table></div>
        <div class="row" style="margin-top:12px"><label class="f" for="cut" style="margin:0">Horário limite para pedidos</label><input id="cut" type="time" class="inp" data-p="store.cutoff" value="${s.cutoff}" style="width:auto"></div>
        <label class="row" style="margin-top:12px;gap:10px">${sw('store.preorder', s.preorder)}<span>Aceitar encomendas para o próximo dia aberto quando os pedidos do dia acabarem</span></label></div>
      <div class="card asec"><h3>Dados da loja</h3><div class="grid2">
        <div><label class="f">Nome</label><input class="inp" data-p="store.name" value="${esc(s.name)}"></div><div><label class="f">Slogan</label><input class="inp" data-p="store.slogan" value="${esc(s.slogan)}"></div>
        <div><label class="f">WhatsApp da loja (com 55 + DDD)</label><input class="inp" data-p="store.whatsapp" data-t="phone" value="${esc(s.whatsapp)}" inputmode="tel"></div><div><label class="f">Instagram (sem @)</label><input class="inp" data-p="store.instagram" value="${esc(s.instagram)}"></div>
        <div><label class="f">Endereço</label><input class="inp" data-p="store.address" value="${esc(s.address)}"></div><div><label class="f">Link do site <span class="muted">(deixe vazio até publicar)</span></label><input class="inp" data-p="store.siteUrl" value="${esc(s.siteUrl)}" placeholder="https://…"></div></div></div>
      <div class="card asec"><h3>Pix</h3><div class="grid2"><div><label class="f">Chave Pix</label><input class="inp" data-p="store.pixKey" value="${esc(s.pixKey)}"></div><div><label class="f">Nome do recebedor (até 25 letras)</label><input class="inp" data-p="store.pixName" value="${esc(s.pixName)}" maxlength="25"></div><div><label class="f">Cidade do recebedor</label><input class="inp" data-p="store.pixCity" value="${esc(s.pixCity)}" maxlength="15"></div></div><p class="muted" style="font-size:13px;margin-top:8px">O QR Code do checkout é gerado com essa chave e o valor exato do pedido.</p></div>
      <div class="card asec"><h3>Bairros atendidos e taxas de entrega</h3><div class="scroll"><table class="tbl stack"><thead><tr><th>Bairro</th><th>Taxa (R$)</th><th></th></tr></thead><tbody>${db.bairros.map((b, i) => `<tr><td><input class="inp" data-p="bairros.${i}.name" value="${esc(b.name)}"></td><td>${mi(`bairros.${i}.fee`, b.fee)}</td><td><button class="ibtn" data-delb="${i}" aria-label="Remover">${ic('trash')}</button></td></tr>`).join('')}</tbody></table></div><button class="link" id="addb">+ Adicionar bairro</button></div>
      <div class="card asec"><h3>Acesso do dono</h3><form id="pwf" novalidate style="display:grid;gap:10px;max-width:420px">
        <div><label class="f" for="pw0">Senha atual</label><input class="inp" id="pw0" type="password" autocomplete="current-password"></div>
        <div><label class="f" for="pw1">Nova senha (mínimo 6 caracteres)</label><input class="inp" id="pw1" type="password" autocomplete="new-password"></div>
        <div><label class="f" for="pw2">Repita a nova senha</label><input class="inp" id="pw2" type="password" autocomplete="new-password"><div class="err" id="pwe"></div></div>
        <div><label class="f" for="pwp">Número de login do dono</label><input class="inp" id="pwp" value="${esc(maskPhone(db.admin.phone))}" inputmode="tel" maxlength="16"></div>
        <button class="cta sm">Salvar acesso</button></form></div>
      <div class="card asec"><h3>Dados de demonstração</h3><p class="muted" style="margin-bottom:10px">Apaga pedidos, clientes e alterações feitas neste navegador e volta aos dados de exemplo.</p><button class="cta ghost sm" id="reset">Restaurar dados de exemplo</button></div>`;
  }
  function bindConfig() {
    root.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { db.store.mode = b.dataset.mode; persist(b.dataset.mode === 'open' ? 'Loja aberta' : b.dataset.mode === 'closed' ? 'Loja fechada' : 'Horário automático'); render(); });
    root.querySelectorAll('[data-delb]').forEach(b => b.onclick = async () => { const x = db.bairros[+b.dataset.delb]; if (!(await confirmBox(`Remover o bairro ${x.name}?`, 'Remover'))) return; db.bairros.splice(+b.dataset.delb, 1); persist('Bairro removido'); render(); });
    $('#pwp').oninput = e => e.target.value = maskPhone(normPhone(e.target.value));
    $('#pwf').onsubmit = async e => {
      e.preventDefault(); const er = $('#pwe'), p0 = $('#pw0').value, p1 = $('#pw1').value, p2 = $('#pw2').value, ph = normPhone($('#pwp').value);
      if ((await passHash(p0)) !== db.admin.hash) { er.textContent = 'A senha atual está errada.'; return; }
      if (ph.length < 10 || ph.length > 11) { er.textContent = 'Número de login incompleto (use DDD).'; return; }
      if (p1 || p2) { if (p1.length < 6) { er.textContent = 'A nova senha precisa ter pelo menos 6 caracteres.'; return; } if (p1 !== p2) { er.textContent = 'As duas senhas novas não são iguais.'; return; } db.admin.hash = await passHash(p1); }
      db.admin.phone = ph; er.textContent = ''; persist('Acesso atualizado'); render();
    };
    $('#addb').onclick = () => { db.bairros.push({ name: 'Novo bairro', fee: 0 }); persist('Bairro adicionado'); render(); };
    $('#reset').onclick = async () => { if (!(await confirmBox('Restaurar todos os dados de exemplo?', 'Restaurar'))) return; db = DB.reset(); toast('Dados de exemplo restaurados'); render(); };
  }

  /* ---------- shell ---------- */
  function render() {
    db = DB.data;
    const n = db.orders.filter(o => o.date === spNow().date && o.status === 'novo').length;
    document.querySelectorAll('.atab').forEach(t => { t.setAttribute('aria-selected', t.dataset.at === A.tab); const b = t.querySelector('.b'); if (b) { b.textContent = n; b.classList.toggle('hide', !n); } });
    const st = storeState(db), s = $('#astatus'); s.className = 'status ' + (st.open ? 'open' : 'closed'); s.innerHTML = `<i></i><span>${st.open ? 'ABERTO' : 'FECHADO'}</span>`;
    const v = { pedidos: [viewPedidos, bindPedidos], cardapio: [viewCardapio, bindCardapio], clientes: [viewClientes, bindClientes], disparo: [viewDisparo, bindDisparo], config: [viewConfig, bindConfig] }[A.tab];
    root.innerHTML = `<div class="panel ${A.lastTab === A.tab ? 'noanim' : ''}" style="padding-top:8px">${v[0]()}</div>`; A.lastTab = A.tab; v[1](); bindFields(); labelStack(root);
  }
  function checkNew() {
    const fresh = DB.data; const ids = fresh.orders.map(o => o.id);
    const added = A.seen ? ids.filter(id => !A.seen.includes(id)) : [];
    A.seen = ids;
    if (added.length) { db = fresh; A.fresh = added; beep(); toast(`🔔 ${added.length === 1 ? 'Novo pedido chegou!' : added.length + ' novos pedidos!'}`); render(); document.title = `(${added.length}) Novo pedido – Painel`; setTimeout(() => document.title = 'Painel – Tempero & Sabor', 8000); }
  }
  function mount() {
    db = DB.data;
    if (!authed()) return viewLogin();
    A.date = A.date || spNow().date; A.seen = db.orders.map(o => o.id);
    if (!A.run) { const r = LS.get('ts_run', null); if (r && Array.isArray(r.list) && r.list.some(x => !x.st)) { A.run = r; r.busy = false; if (r.mode === 'auto') r.paused = true; } }
    document.getElementById('app').innerHTML = `<div class="adm"><header class="top"><div class="wrap"><a class="brand" href="#admin"><img src="logo-t.png" alt=""><span><b>Painel</b><small>${esc(db.store.name)}</small></span></a><span class="status" id="astatus"></span><a class="cta sm ghost" href="#prato-do-dia" style="background:transparent;color:#fff;border-color:rgba(255,255,255,.3)">Ver site</a><button class="ibtn" id="logout" aria-label="Sair" style="background:transparent;color:#fff;border-color:rgba(255,255,255,.3)">${ic('out')}</button></div></header>
      <div class="wrap"><nav class="atabs" role="tablist">${TABS.map(([k, l, i]) => `<button class="atab" role="tab" data-at="${k}" aria-selected="false">${ic(i).replace('<svg', '<svg style="width:18px;height:18px"')}${l}${k === 'pedidos' ? '<span class="b hide"></span>' : ''}</button>`).join('')}</nav><div id="aroot"></div></div></div>`;
    root = $('#aroot');
    document.querySelectorAll('.atab').forEach(t => t.onclick = () => { A.tab = t.dataset.at; render(); scrollTo({ top: 0, behavior: 'smooth' }); });
    $('#logout').onclick = () => { try { sessionStorage.removeItem('ts_adm'); } catch { } A._auth = false; location.hash = 'prato-do-dia'; };
    document.title = 'Painel – Tempero & Sabor';
    render();
    clearInterval(pollT); pollT = setInterval(() => { const ss = $('#astatus'); if (ss) { const st = storeState(db); ss.className = 'status ' + (st.open ? 'open' : 'closed'); } }, 30000);
  }
  function unmount() { clearInterval(pollT); clearInterval(runT); }
  function onExternal() {
    if (!root || !authed() || !document.body.contains(root)) return;
    const before = A.seen && A.seen.length; checkNew();
    const typing = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.querySelector('.modal');
    if (!typing && !A.run && A.seen && A.seen.length === before) render();
  }
  return { mount, unmount, onExternal };
})();
