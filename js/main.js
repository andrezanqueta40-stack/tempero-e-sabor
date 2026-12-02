/* Roteamento simples por hash: #admin abre o painel; o resto é o site do cliente. */
'use strict';
{
  DB.load();
  let mode = null;
  const inPhone = (() => { try { return window.parent !== window && !!window.parent.document.getElementById('phoneFrame'); } catch { return false; } })();
  if (inPhone) document.documentElement.classList.add('inphone');
  let phoneOn = false;
  function phone(view) {
    phoneOn = true; if (mode === 'admin') Admin.unmount(); mode = 'phone';
    document.getElementById('app').innerHTML = `<div class="phonepage">
      <div class="phside"><img src="logo-t.png" alt="" style="width:84px;border-radius:18px;background:#fff;padding:4px;box-shadow:var(--shadow)">
        <h2>Veja como fica no celular</h2><p class="muted">Tudo funciona aqui dentro: role, toque nas abas, monte a marmita e faça um pedido de teste.</p>
        <div class="phbtns"><button class="cta" data-ph="prato-do-dia">Site do cliente</button><button class="cta ghost" data-ph="admin">Painel do dono</button><button class="cta ghost" data-ph="reload">Recarregar</button></div>
        <a class="link" href="#prato-do-dia" id="phExit">← Voltar para a versão de computador</a></div>
      <div class="device"><div class="notch"></div><div class="sbar"><span id="phClock"></span><span>📶 🔋</span></div><iframe id="phoneFrame" title="Site no celular" src="index.html#${view}"></iframe><div class="homebar"></div></div></div>`;
    const f = document.getElementById('phoneFrame');
    document.querySelectorAll('[data-ph]').forEach(b => b.onclick = () => { if (b.dataset.ph === 'reload') f.contentWindow.location.reload(); else { f.src = 'index.html#' + b.dataset.ph; try { f.contentWindow.location.hash = b.dataset.ph; } catch {} } });
    const tick = () => { const n = spNow(); const c = document.getElementById('phClock'); if (c) c.textContent = n.hhmm; };
    tick(); clearInterval(phone.t); phone.t = setInterval(tick, 20000);
  }
  const route = () => {
    const h = location.hash.slice(1);
    if (h === 'celular' && !inPhone) { phone('prato-do-dia'); return; }
    if (phoneOn && mode === 'phone') { phoneOn = false; mode = null; }
    const want = h === 'admin' ? 'admin' : 'client';
    if (want !== mode) {
      if (mode === 'admin') Admin.unmount();
      mode = want;
      document.getElementById('toast')?.classList.remove('show');
      document.querySelectorAll('.confetti,.modal').forEach(x => x.remove());
      (want === 'admin' ? Admin : Client).mount();
      scrollTo(0, 0);
    } else if (want === 'client') Client.onRoute(h);
  };
  addEventListener('hashchange', route);
  addEventListener('popstate', route);
  addEventListener('storage', e => {
    if (e.key !== DB.key) return;
    DB.reload();
    (mode === 'admin' ? Admin : Client).onExternal();
  });
  route();
  Cloud.init(() => (mode === 'admin' ? Admin : Client).onExternal());
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch {}
  }
}
