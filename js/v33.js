// Vet Medical · tema dia/noite, cursor de patinha e pegada, placa do topo, letreiro 24h e topo que recolhe
(() => {
  const html = document.documentElement;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');

  // ---- tema: o ícone mostra o DESTINO (lua quando é dia, sol quando é noite)
  const bt = document.getElementById('tema');
  const rotula = () => {
    if (!bt) return;
    const noite = html.dataset.tema === 'noite';
    bt.setAttribute('aria-label', noite ? 'Mudar para o dia' : 'Mudar para a noite');
    bt.setAttribute('title', noite ? 'Ir para o dia' : 'Ir para a noite');
  };
  const faixa = document.querySelector('.faixa');
  window.vmTema = (destino) => {
    html.dataset.tema = destino || (html.dataset.tema === 'noite' ? 'dia' : 'noite');
    rotula();
    if (faixa && !reduz.matches) {
      faixa.animate([
        { transform: 'translateX(-120%) skewX(-12deg)', opacity: 0 },
        { transform: 'translateX(40%) skewX(-12deg)', opacity: 1, offset: .35 },
        { transform: 'translateX(260%) skewX(-12deg)', opacity: 0 }
      ], { duration: 900, easing: 'cubic-bezier(.4,0,.2,1)' });
    }
    const h1 = document.querySelector('.texto h1');
    if (h1) h1.animate([{ opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: reduz.matches ? 300 : 600, delay: reduz.matches ? 0 : 450, easing: 'ease-out', fill: 'backwards' });
  };
  if (bt) bt.addEventListener('click', () => window.vmTema());
  rotula();

  // ---- seletor cão/gato por silhuetas
  document.querySelectorAll('[data-seletor]').forEach((g) => {
    const alvo = document.querySelector(g.dataset.seletor);
    g.querySelectorAll('.sil').forEach((b) => b.addEventListener('click', () => {
      g.querySelectorAll('.sil').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      if (alvo) { alvo.dataset.esp = b.dataset.e; alvo.dispatchEvent(new CustomEvent('troca-esp', { detail: b.dataset.e })); }
    }));
  });

  // ---- cursor de patinha: só com mouse; pegada ao clicar (some sozinha)
  const ligaPata = () => html.classList.toggle('pata', mouse.matches);
  ligaPata(); mouse.addEventListener('change', ligaPata);
  const pegadaSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><ellipse cx="12" cy="16" rx="5.4" ry="4.4"/><ellipse cx="5.2" cy="10.4" rx="2.2" ry="2.7"/><ellipse cx="9.4" cy="6.4" rx="2.3" ry="2.8"/><ellipse cx="14.8" cy="6.4" rx="2.3" ry="2.8"/><ellipse cx="19" cy="10.4" rx="2.2" ry="2.7"/></g></svg>';
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || !mouse.matches || reduz.matches) return;
    if (html.classList.contains('modal-aberto') || e.target.closest('input, textarea, dialog')) return;
    const p = document.createElement('span');
    p.className = 'pegada'; p.innerHTML = pegadaSvg;
    p.style.left = e.clientX + 'px'; p.style.top = e.clientY + 'px';
    document.body.appendChild(p);
    p.addEventListener('animationend', () => p.remove());
  });
  // qualquer <dialog> aberto devolve a seta do sistema
  new MutationObserver(() => html.classList.toggle('modal-aberto', !!document.querySelector('dialog[open]')))
    .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });

  // ---- 1 Agendar por vez: a placa do topo só aparece quando NENHUMA placa do conteúdo está na tela
  // e quando a pessoa não está dentro da própria seção de agendar
  const topo = document.querySelector('.topo'), palco = document.querySelector('.palco');
  const vista = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight && getComputedStyle(el).visibility !== 'hidden'; };
  const confPlaca = () => {
    const outras = [...document.querySelectorAll('main .placa')].some(vista);
    const ag = document.getElementById('agendar'); let dentro = false;
    if (ag) { const r = ag.getBoundingClientRect(); dentro = r.top < innerHeight * .5 && r.bottom > innerHeight * .5; }
    html.classList.toggle('placa-fora', !outras && !dentro);
  };
  // ---- topo: veste as cores da seção que está embaixo dele (fundo e tinta da própria seção, contraste garantido)
  const VARS = ['--fundo', '--tinta', '--tinta2', '--linha', '--acento', '--acento-txt', '--argola', '--marca-fundo', '--marca-tinta', '--placa', '--placa-tinta', '--logo'];
  let secAnt = null;
  const confTopo = () => {
    if (!topo) return;
    const y = Math.min(innerHeight - 1, (topo.getBoundingClientRect().height || 70) / 2);
    const sec = [...document.querySelectorAll('main > section, body > footer')].find((s) => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom > y; }) || null;
    if (sec === secAnt) return; secAnt = sec;
    const cs = sec ? getComputedStyle(sec) : null;
    VARS.forEach((v) => { const val = cs && cs.getPropertyValue(v).trim(); if (val) topo.style.setProperty(v, val); else topo.style.removeProperty(v); });
    topo.dataset.secao = sec ? sec.id || sec.tagName.toLowerCase() : '';
  };
  window.vmTopoCores = () => { secAnt = undefined; confTopo(); };
  new MutationObserver(() => { window.vmTopoCores(); confPlaca(); }).observe(html, { attributes: true, attributeFilter: ['data-tema'] });

  // ---- topo: recolhe ao descer e volta ao subir; fora do alto ganha o fundo da seção
  let yAnt = scrollY, pedido = false;
  const quadro = () => {
    pedido = false; const y = scrollY, lim = 60;
    if (topo) {
      if (y > yAnt + 4 && y > lim) topo.classList.add('recolhe'); else if (y < yAnt - 4 || y <= lim) topo.classList.remove('recolhe');
      topo.classList.toggle('solto', y > lim);
    }
    yAnt = y; confTopo(); confPlaca();
  };
  addEventListener('scroll', () => { if (pedido) return; pedido = true; requestAnimationFrame(quadro); }, { passive: true });
  addEventListener('resize', () => { secAnt = undefined; quadro(); });
  const mainEl = document.querySelector('main');
  if (mainEl) new MutationObserver(() => { if (!pedido) { pedido = true; requestAnimationFrame(quadro); } }).observe(mainEl, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  quadro();

  // ---- letreiro "24h": aparece INTEIRO ou não aparece. Confere caixa do texto, botões, base, topo
  // e os pixels do cão e do gato (alfa do recorte); se algo encostar, apaga.
  const letreiro = document.querySelector('.letreiro');
  const alfa = {};
  const carrega = (n) => new Promise((ok) => { if (alfa[n]) return ok(alfa[n]); const im = new Image(); im.src = `img/${n}.webp`;
    im.onload = () => { const c = document.createElement('canvas'); c.width = 180; c.height = 225; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 180, 225); alfa[n] = x.getImageData(0, 0, 180, 225).data; ok(alfa[n]); };
    im.onerror = () => ok(null); });
  const cruza = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  window.vmLetreiro = async () => {
    if (!letreiro || !palco) return null;
    letreiro.classList.remove('apaga');
    // caixa da TINTA (não a da linha): métrica real dos glifos, mais o traço e 3 px de folga
    const cv = document.createElement('canvas').getContext('2d'); let L = null;
    for (const no of [letreiro.firstChild, letreiro.querySelector('small')]) {
      const el = no.nodeType === 3 ? letreiro : no, cs = getComputedStyle(el), tx = no.textContent;
      cv.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; cv.letterSpacing = cs.letterSpacing;
      const mt = cv.measureText(tx), rg = document.createRange(); rg.selectNodeContents(no); const q = rg.getBoundingClientRect();
      const base = q.top + mt.fontBoundingBoxAscent + (q.height - mt.fontBoundingBoxAscent - mt.fontBoundingBoxDescent) / 2, f = 3 + parseFloat(cs.webkitTextStrokeWidth || 0);
      const k = { left: q.left - f, right: q.right + f, top: base - mt.actualBoundingBoxAscent - f, bottom: base + mt.actualBoundingBoxDescent + f };
      L = L ? { left: Math.min(L.left, k.left), right: Math.max(L.right, k.right), top: Math.min(L.top, k.top), bottom: Math.max(L.bottom, k.bottom) } : k;
    }
    const P = palco.getBoundingClientRect();
    const r = { caixa: [L.left, L.top, L.right, L.bottom].map(Math.round), batidas: [] };
    if (L.left < P.left || L.right > P.right || L.top < P.top || L.bottom > P.bottom) r.batidas.push('fora da abertura');
    for (const sel of ['.texto h1', '.texto .lead', '.bts .placa', '.bts .emerg', '.base .fatos', '.base .silhuetas', '.topo']) {
      const el = document.querySelector(sel); if (el && cruza(L, el.getBoundingClientRect())) r.batidas.push(sel);
    }
    const pet = document.querySelector('.pet').getBoundingClientRect();
    for (const n of ['cao', 'gato']) {
      const d = await carrega(n); if (!d) continue; let n0 = 0;
      for (let y = L.top; y <= L.bottom; y += 2) for (let x = L.left; x <= L.right; x += 2) {
        if (x < pet.left || x >= pet.right || y < pet.top || y >= pet.bottom) continue;
        const i = (Math.floor((y - pet.top) / pet.height * 225) * 180 + Math.floor((x - pet.left) / pet.width * 180)) * 4 + 3;
        if (d[i] > 24) n0++;
      }
      r[n] = n0; if (n0) r.batidas.push(n + ' cobre ' + n0 + ' pontos');
    }
    r.inteiro = r.batidas.length === 0;
    letreiro.classList.toggle('apaga', !r.inteiro);
    return r;
  };
  if (letreiro) {
    let t; const confere = () => { clearTimeout(t); t = setTimeout(window.vmLetreiro, 120); };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => window.vmLetreiro());
    addEventListener('resize', confere);
  }
})();
