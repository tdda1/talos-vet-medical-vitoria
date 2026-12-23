/* Vet Medical · site v3 · comportamento (sem biblioteca) */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const html = document.documentElement;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const WA = 'https://wa.me/5527995021742?text=';
  const q = new URLSearchParams(location.search);
  const agoraHM = () => q.get('hora') || new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }).format(new Date());
  const ORIENTA = 'Orienta, não diagnostica. Não substitui a consulta.';
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- hora real de Vitória ---------- */
  const pintaAgora = () => $$('[data-agora]').forEach((e) => { e.textContent = `Plantão aberto agora · ${agoraHM()} em Vitória`; });
  pintaAgora(); if (!q.get('hora')) setInterval(pintaAgora, 30000);

  /* ---------- filme: sai com Enter, Esc, toque ou clique; rede de segurança no CSS (3,4 s) ---------- */
  const filme = $('#filme');
  const tiraFilme = () => html.classList.add('sem-vinheta');
  if (filme && !html.classList.contains('sem-vinheta')) {
    filme.addEventListener('click', tiraFilme);
    addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === 'Escape') tiraFilme(); }, { once: true });
    setTimeout(tiraFilme, 4200);
  }

  /* ---------- claro e escuro ---------- */
  const bModo = $('#modo');
  const pintaModo = () => { const claro = html.dataset.modo === 'claro'; bModo.setAttribute('aria-pressed', String(claro)); bModo.setAttribute('aria-label', claro ? 'Mudar para o modo escuro' : 'Mudar para o modo claro'); };
  bModo.addEventListener('click', () => { html.dataset.modo = html.dataset.modo === 'claro' ? 'escuro' : 'claro'; try { localStorage.setItem('vet-modo', html.dataset.modo); } catch (e) {} pintaModo(); desenhaMonitor(); desenhaLuz(); desenhaMapa(); });
  pintaModo();

  /* ---------- topo, progresso e capítulo atual ---------- */
  const topo = $('#topo'), palcoIn = $('#palco-in'), palco = $('#inicio');
  const navLinks = $$('.topo nav a');
  const secoes = $$('main > section');
  let lido = 0, pedido = false;
  function aoRolar() {
    pedido = false;
    const y = scrollY, H = document.documentElement.scrollHeight - innerHeight;
    lido = H > 0 ? Math.min(1, y / H) : 0;
    topo.classList.toggle('cheio', y > 40);
    if (!reduz && innerWidth > 760) {   // o palco encolhe ao sair, sem prender a rolagem
      const p = Math.min(1, Math.max(0, y / palco.offsetHeight));
      palcoIn.style.transform = `scale(${1 - p * 0.08})`; palcoIn.style.borderRadius = `${p * 48}px`;
    }
    let atual = null; for (const s of secoes) { const r = s.getBoundingClientRect(); if (r.top < innerHeight * 0.4 && r.bottom > innerHeight * 0.4) atual = s.id; }
    navLinks.forEach((a) => a.setAttribute('aria-current', String(a.getAttribute('href') === '#' + atual)));
    desenhaMonitor();
  }
  addEventListener('scroll', () => { if (!pedido) { pedido = true; requestAnimationFrame(aoRolar); } }, { passive: true });
  addEventListener('resize', () => { tamanhoCanvas(); aoRolar(); desenhaLuz(); desenhaMapa(); });

  /* ---------- canvas 1: o monitor do plantão (a linha de ECG enche com a leitura) ---------- */
  const mon = $('#monitor'), mctx = mon.getContext('2d');
  function tamanhoCanvas() { const d = Math.min(2, devicePixelRatio || 1); for (const c of [mon, luz, mapaC]) { const r = c.getBoundingClientRect(); c.width = Math.max(1, Math.round(r.width * d)); c.height = Math.max(1, Math.round(r.height * d)); c._d = d; } }
  let fase = 0, voltaFase = 0;
  // ECG com símbolos: os picos ímpares viram um desenho no próprio traço (coração, a pata do monograma, peixe)
  const FORMA = ['coracao', 'pata', 'peixe'];
  function simbolo(p, tipo, xc, base, s) {
    if (tipo === 'coracao') {   // o traço sobe pela ponta, contorna o coração e volta à ponta
      const k = s / 29; p.lineTo(xc, base);
      for (let i = 0; i <= 48; i++) { const t = Math.PI + (i / 48) * Math.PI * 2; const hx = 16 * Math.sin(t) ** 3, hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); p.lineTo(xc + hx * k, base - (hy + 17) * k); }
      return null;
    }
    if (tipo === 'pata') {      // almofada (3 lobos embaixo) contornada pelo traço + 4 dedos ovais separados, também em traço
      const cy = base - s * .27, rx = s * .3, ry = s * .21; p.lineTo(xc, base - s * .06);
      for (let i = 0; i <= 48; i++) { const t = Math.PI / 2 + (i / 48) * Math.PI * 2, sn = Math.sin(t); const lobo = sn > 0 ? 1 - .16 * Math.abs(Math.sin(t * 3)) * sn : 1; p.lineTo(xc + Math.cos(t) * rx * (sn > 0 ? 1.08 : .9), cy + sn * ry * lobo); }
      p.lineTo(xc, base - s * .06);
      return [[-.44, -.6, .1, .14, -.42], [-.16, -.84, .1, .145, -.14], [.16, -.84, .1, .145, .14], [.44, -.6, .1, .14, .42]].map(([dx, dy, a, b, r]) => [xc + dx * s, base + dy * s, a * s, b * s, r]);
    }
    // peixe: sobe à cauda, desenha o corpo e volta
    const cy = base - s * .42, rx = s * .46, ry = s * .26, j = xc - rx * .55;
    p.lineTo(xc - s * .95, base - s * .14); p.lineTo(xc - s * .95, cy - s * .3); p.lineTo(j, cy);
    for (let i = 0; i <= 40; i++) { const t = Math.PI + (i / 40) * Math.PI * 2; p.lineTo(xc + s * .02 + Math.cos(t) * rx, cy + Math.sin(t) * ry * (i < 20 ? 1 : 1)); }
    p.lineTo(xc - s * .95, base - s * .14); p.lineTo(xc - s * .6, base);
    return [[xc + s * .26, cy - s * .06, s * .04]];
  }
  const PICO = [[.40, 0], [.44, -.25], [.47, .1], [.5, -1], [.53, .9], [.56, -.15], [.62, 0], [.68, -.2], [.72, 0]];
  function desenhaMonitor() {
    const W = mon.width, H = mon.height, d = mon._d || 1; mctx.clearRect(0, 0, W, H);
    const claro = html.dataset.modo === 'claro';
    const n = innerWidth <= 760 ? 4 : 6, cel = W / n, base = H * .68, amp = H * .52, s = H * .62;
    const p = new Path2D(); p.moveTo(0, base); const pontos = [];
    for (let k = -1; k <= n; k++) {
      const x0 = (k - fase) * cel, g = k + voltaFase;
      if (((g % 2) + 2) % 2 === 1) {
        p.lineTo(x0 + cel * .38, base);
        const dedos = simbolo(p, FORMA[(((g - 1) / 2) % 3 + 3) % 3], x0 + cel * .5, base, s);
        p.lineTo(x0 + cel * .62, base); if (dedos) pontos.push(...dedos);
      } else for (const [u, v] of PICO) p.lineTo(x0 + u * cel, base + v * amp * (v > 0 ? .55 : 1));
    }
    p.lineTo(W, base);
    for (const [x, y, r, ry, rot] of pontos) { if (ry) { p.moveTo(x + Math.cos(rot) * r, y + Math.sin(rot) * r); p.ellipse(x, y, r, ry, rot, 0, Math.PI * 2); } else { p.moveTo(x + r, y); p.arc(x, y, r, 0, Math.PI * 2); } }
    mctx.lineWidth = 1.4 * d; mctx.lineJoin = 'round'; mctx.lineCap = 'round';
    mctx.strokeStyle = claro ? 'rgba(11,74,79,.28)' : 'rgba(241,236,223,.22)'; mctx.stroke(p);
    mctx.save(); mctx.beginPath(); mctx.rect(0, 0, W * Math.max(.04, lido), H); mctx.clip(); mctx.strokeStyle = '#E08A6F'; mctx.stroke(p); mctx.restore();
  }
  if (!reduz) { let ult = 0; const pulsa = (t) => { if (t - ult > 50) { ult = t; fase += .004; if (fase >= 1) { fase -= 1; voltaFase++; } desenhaMonitor(); } requestAnimationFrame(pulsa); }; requestAnimationFrame(pulsa); }

  /* ---------- canvas 2: a luz do palco (segue o cursor; no celular, fica no pet) ---------- */
  const luz = $('#luz'), lctx = luz.getContext('2d'); let lx = .7, ly = .4;
  function desenhaLuz() {
    const W = luz.width, H = luz.height; lctx.clearRect(0, 0, W, H);
    const g = lctx.createRadialGradient(W * lx, H * ly, 0, W * lx, H * ly, Math.max(W, H) * .45);
    const claro = html.dataset.modo === 'claro';
    g.addColorStop(0, claro ? 'rgba(255,248,232,.9)' : 'rgba(255,226,200,.55)'); g.addColorStop(.5, 'rgba(255,226,200,.12)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = g; lctx.fillRect(0, 0, W, H);
  }
  if (fino && !reduz) palco.addEventListener('pointermove', (e) => { const r = luz.getBoundingClientRect(); lx = .45 + ((e.clientX - r.left) / r.width) * .4; ly = .2 + ((e.clientY - r.top) / r.height) * .4; requestAnimationFrame(desenhaLuz); });

  /* ---------- cão ou gato ---------- */
  $$('.troca button').forEach((b) => b.addEventListener('click', () => { palco.dataset.esp = b.dataset.e; $$('.troca button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); }));

  /* ---------- modal aberto: volta a seta do sistema e a lanterna some ---------- */
  const sincModal = () => html.classList.toggle('modal-on', !!(document.querySelector('dialog[open]') || document.querySelector('.menu.on') || document.querySelector('.lista-esp:not([hidden])') || document.querySelector('.pront.tela-cheia')));

  /* ---------- menu de tela cheia ---------- */
  const menu = $('#menu'), abreM = $('#abre-menu'), fechaM = $('#fecha-menu');
  function menuEstado(abre) {
    menu.classList.toggle('on', abre); menu.inert = !abre; sincModal(); abreM.setAttribute('aria-expanded', String(abre)); html.style.overflow = abre ? 'hidden' : '';
    if (abre) setTimeout(() => $('a', menu).focus(), 60); else abreM.focus({ preventScroll: true });
  }
  abreM.addEventListener('click', () => menuEstado(true)); fechaM.addEventListener('click', () => menuEstado(false));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => { menu.classList.remove('on'); menu.inert = true; abreM.setAttribute('aria-expanded', 'false'); html.style.overflow = ''; sincModal(); }));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('on')) menuEstado(false); });

  /* ---------- cursor da casa ---------- */
  if (fino) {
    const cur = $('#cursor'), anel = $('.cur-anel', cur), ponto = $('.cur-ponto', cur), txt = $('#cur-txt');
    let mx = -100, my = -100, ax = -100, ay = -100, ativo = false;
    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (!ativo) { ativo = true; html.classList.add('cur-on'); }
      mx = e.clientX; my = e.clientY; ponto.style.transform = `translate(${mx}px, ${my}px)`;
      const alvo = e.target.closest('[data-cur]'), modo = alvo ? alvo.dataset.cur : '';
      cur.className = 'cursor ' + modo; txt.textContent = modo === 'toque' ? 'toque' : modo === 'arraste' ? 'arraste' : '';
      if (reduz) { ax = mx; ay = my; anel.style.transform = `translate(${ax}px, ${ay}px)`; }
    }, { passive: true });
    document.addEventListener('pointerleave', () => cur.classList.add('fora'));
    addEventListener('keydown', (e) => { if (e.key === 'Tab') { html.classList.remove('cur-on'); ativo = false; } });
    if (!reduz) { const seg = () => { ax += (mx - ax) * .2; ay += (my - ay) * .2; anel.style.transform = `translate(${ax}px, ${ay}px)`; requestAnimationFrame(seg); }; requestAnimationFrame(seg); }
  }

  /* ---------- entradas ---------- */
  const alvos = $$('.rv, .acende, #rod');
  if ('IntersectionObserver' in window && !reduz) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    alvos.forEach((a) => io.observe(a));
    setTimeout(() => alvos.forEach((a) => { if (a.getBoundingClientRect().top < innerHeight) a.classList.add('on'); }), 2500);   // rede de segurança
  } else alvos.forEach((a) => a.classList.add('on'));

  /* ---------- II · o que funciona a cada hora ---------- */
  const relHora = $('#rel-hora'), relLista = $('#rel-lista');
  const LINHAS = (noite, domingo) => [['Plantão de emergência', 'aberto', 1], ['Internação', 'acompanhando', 1], ['Centro cirúrgico', 'de prontidão', 1], ['Consultas com especialista', noite || domingo ? 'agende para outro horário' : 'com hora marcada', 0]];
  function relogio(qq) {
    const h = qq === 'agora' ? agoraHM() : qq === 'domingo' ? 'domingo' : String(qq).padStart(2, '0') + ':00';
    const hh = qq === 'agora' ? parseInt(agoraHM(), 10) : qq === 'domingo' ? 12 : +qq;
    relHora.textContent = h;
    relLista.innerHTML = LINHAS(hh < 7 || hh >= 20, qq === 'domingo').map(([a, b, ok]) => `<li class="${ok ? 'aberto' : ''}"><span>${a}</span><span>${b}</span></li>`).join('');
  }
  $$('.quando button').forEach((b) => b.addEventListener('click', () => { $$('.quando button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); relogio(b.dataset.q); }));
  relogio('agora');

  /* ---------- III · especialidades ---------- */
  const ESP = [
    ['clinica', 'Clínica geral', 'A porta de entrada: exame completo, vacinas e acompanhamento.', ['Check-up e vacinas', 'Avaliação de sintomas novos', 'Acompanhamento de doenças crônicas'], ['Mudou o apetite, o sono ou o jeito', 'Perdeu ou ganhou peso sem motivo aparente'], 'ambos', 'Mãos de luva examinando um gato branco de pelo longo'],
    ['cardiologia', 'Cardiologia', 'O coração, com exames e acompanhamento.', ['Avaliação do coração', 'Exames cardíacos', 'Acompanhamento ao longo da vida'], ['Tosse que não passa', 'Cansa rápido no passeio', 'Respira rápido mesmo em repouso'], 'ambos', 'Estetoscópio sobre um filhote de gato branco'],
    ['felina', 'Medicina felina', 'Atendimento pensado para gatos, do jeito deles.', ['Consulta com manejo calmo', 'Check-up de cada fase', 'Acompanhamento de doenças comuns em gatos'], ['Esconde-se mais que o normal', 'Mudou o uso da caixa de areia'], 'gato', 'Gato rajado olhando para cima no escuro'],
    ['ortopedia', 'Ortopedia', 'Ossos, articulações e o jeito de andar.', ['Avaliação de dor e de marcha', 'Acompanhamento de lesões', 'Cuidado com articulações na fase madura'], ['Manca ou poupa uma pata', 'Demora a levantar ou a subir escadas'], 'ambos', 'Filhote branco correndo na grama'],
    ['nefrologia', 'Nefrologia', 'Rins e trato urinário.', ['Avaliação dos rins', 'Acompanhamento com exames', 'Cuidado na fase madura'], ['Bebe muito mais água', 'Faz xixi demais, com sangue ou com esforço'], 'ambos', 'Gato rajado ao lado de uma tigela de vidro com água'],
    ['gastro', 'Gastroenterologia', 'Estômago, intestino e digestão.', ['Avaliação de vômito e diarreia', 'Mudanças de alimentação com acompanhamento', 'Exames quando preciso'], ['Vômito ou diarreia que se repetem', 'Barriga sensível ao toque'], 'ambos', 'Cão comendo ração numa tigela'],
    ['dermato', 'Dermatologia', 'Pele, pelo e ouvidos.', ['Coceira e alergias', 'Queda de pelo', 'Ouvidos'], ['Coça sem parar', 'Falhas no pelo', 'Ouvido com cheiro ou secreção'], 'ambos', 'Cão de pelo dourado sob a luz do sol'],
    ['endocrino', 'Endocrinologia', 'Hormônios e metabolismo.', ['Avaliação de peso e apetite', 'Acompanhamento com exames', 'Ajustes ao longo do tempo'], ['Sede e fome fora do comum', 'Mudança de peso sem motivo aparente'], 'ambos', 'Labrador chocolate lambendo o focinho'],
    ['oncologia', 'Oncologia', 'Acompanhamento de nódulos e tumores, com cuidado e conversa franca.', ['Avaliação de nódulos', 'Plano de acompanhamento', 'Conforto e qualidade de vida'], ['Caroço novo ou que cresce', 'Ferida que não cicatriza'], 'ambos', 'Cão preto de olhos cor de âmbar, em close'],
    ['oftalmo', 'Oftalmologia', 'Os olhos e a visão.', ['Exame dos olhos', 'Acompanhamento de doenças oculares', 'Avaliação de urgência'], ['Olho vermelho, lacrimejando ou fechado', 'Mancha ou olho opaco'], 'ambos', 'Olho cor de âmbar de um cão preto, bem de perto'],
    ['anestesia', 'Anestesiologia', 'Anestesia e controle da dor em cirurgias e exames.', ['Avaliação antes do procedimento', 'Monitorização durante todo o tempo', 'Acompanhamento na recuperação'], ['Tem cirurgia ou exame com sedação marcado'], 'ambos', 'Sala cirúrgica com mesa e focos de luz'],
  ];
  const trilho = $('#esp-trilho');
  trilho.innerHTML = ESP.map(([id, nome, linha, , , esp, alt], i) => `<button class="esp" type="button" data-i="${i}" data-esp="${esp}" data-cur="foto" aria-haspopup="dialog"><img src="img/${id}.webp" width="1200" height="1500" alt="${esc(alt)}" loading="lazy"><span class="txt"><span class="n">${String(i + 1).padStart(2, '0')}</span><h3>${nome}</h3><p>${linha}</p><span class="abrir">abrir <svg class="seta" viewBox="0 0 26 12"><path d="M1 6h23M19 1l5 5-5 5"/></svg></span></span></button>`).join('');
  const visiveis = () => $$('.esp', trilho).filter((c) => !c.hidden);
  function trilhoCtrl(tr, cont, ant, prox, itens) {
    const passo = (dir) => { const c = itens()[0]; if (!c) return; tr.scrollBy({ left: dir * (c.offsetWidth + 22), behavior: reduz ? 'auto' : 'smooth' }); };
    ant.addEventListener('click', () => passo(-1)); prox.addEventListener('click', () => passo(1));
    const conta = () => { const its = itens(); if (!its.length) return; const w = its[0].offsetWidth + 22; const i = Math.min(its.length - 1, Math.round(tr.scrollLeft / w)); cont.innerHTML = `<b>${String(i + 1).padStart(2, '0')}</b> / ${String(its.length).padStart(2, '0')}`; ant.disabled = tr.scrollLeft < 4; prox.disabled = tr.scrollLeft > tr.scrollWidth - tr.clientWidth - 4; };
    tr.addEventListener('scroll', () => requestAnimationFrame(conta), { passive: true });
    tr.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); passo(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); passo(-1); } });
    if (fino) { let x0 = null, s0 = 0, moveu = false; tr.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; x0 = e.clientX; s0 = tr.scrollLeft; moveu = false; }); addEventListener('pointermove', (e) => { if (x0 === null) return; const dx = e.clientX - x0; if (Math.abs(dx) > 5) moveu = true; tr.scrollLeft = s0 - dx; }); addEventListener('pointerup', () => { x0 = null; }); tr.addEventListener('click', (e) => { if (moveu) { e.stopPropagation(); e.preventDefault(); moveu = false; } }, true); }
    conta(); return conta;
  }
  const contaEsp = trilhoCtrl(trilho, $('#esp-cont'), $('#esp-ant'), $('#esp-prox'), visiveis);
  $$('.filtros button').forEach((b) => b.addEventListener('click', () => {
    $$('.filtros button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $$('.esp', trilho).forEach((c) => { c.hidden = !(b.dataset.f === 'todos' || c.dataset.esp === 'ambos' || c.dataset.esp === b.dataset.f); });
    trilho.scrollLeft = 0; contaEsp();
  }));
  const painel = $('#painel'); let voltaFoco = null;
  let espAtual = 0;
  const espVisiveis = () => $$('.esp', trilho).filter((c) => !c.hidden).map((c) => +c.dataset.i);
  trilho.addEventListener('click', (e) => {
    const c = e.target.closest('.esp'); if (!c) return;
    voltaFoco = c; mostraEsp(+c.dataset.i); painel.showModal(); sincModal();
  });
  function mostraEsp(i) {
    espAtual = i; const vis = espVisiveis(), pos = Math.max(0, vis.indexOf(i));
    $('#painel-cont').textContent = `${String(pos + 1).padStart(2, '0')} / ${String(vis.length).padStart(2, '0')}`;
    const [id, nome, linha, cuida, sinais, , alt] = ESP[i];
    const img = $('#painel-img'); img.src = `img/${id}.webp`; img.alt = alt;
    const msg = `Olá! Gostaria de agendar uma consulta de ${nome.toLowerCase()} para o meu pet.`;
    $('#painel-corpo').innerHTML = `<p class="rot">especialidade</p><h3 id="painel-tit">${nome}</h3><p class="lead" style="margin-top:14px">${linha}</p><h4>O que cuida</h4><ul>${cuida.map((x) => `<li>${x}</li>`).join('')}</ul><h4>Sinais para procurar</h4><ul>${sinais.map((x) => `<li>${x}</li>`).join('')}</ul><p class="aviso">${ORIENTA}</p><div class="acoes-p"><a class="bt bt-coral" href="${WA + encodeURIComponent(msg)}">Agendar pelo WhatsApp <svg class="seta" viewBox="0 0 26 12"><path d="M1 6h23M19 1l5 5-5 5"/></svg></a><a class="bt bt-linha" href="#agenda" data-fecha>Usar a agenda</a></div>`;
    $('#painel-corpo').scrollTop = 0;
  }
  const passaEsp = (dir) => { const vis = espVisiveis(); if (!vis.length) return; const pos = vis.indexOf(espAtual); mostraEsp(vis[(pos + dir + vis.length) % vis.length]); };
  $('#painel-ant').addEventListener('click', () => passaEsp(-1)); $('#painel-prox').addEventListener('click', () => passaEsp(1));
  painel.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); passaEsp(e.key === 'ArrowLeft' ? -1 : 1); } });
  const fechaPainel = () => { painel.close(); };
  $('#painel-fechar').addEventListener('click', fechaPainel);
  painel.addEventListener('click', (e) => { if (e.target === painel || e.target.closest('[data-fecha]')) fechaPainel(); });
  painel.addEventListener('close', () => { sincModal(); if (voltaFoco) voltaFoco.focus({ preventScroll: true }); });

  /* ---------- V · onde dói: prontuário de chegada ----------
     Nada é guardado nem enviado: sem cookie, sem storage, sem requisição. Só o WhatsApp, que o próprio tutor manda.
     Nunca nome de doença, remédio, dose ou hipótese: só a ÁREA e a URGÊNCIA. Na dúvida, sobe. Tabela: prontuario-regras.md */
  const ORDEM = { agendar: 0, hoje: 1, agora: 2 }, NOMEN = ['agendar', 'hoje', 'agora'];
  const ORIENTA_P = 'Orienta, não diagnostica. Não substitui a consulta. Quem avalia é o veterinário.';
  const NIV = {
    agora: ['Venha agora', 'O plantão está aberto, 24 horas. Avise no WhatsApp que está a caminho.'],
    hoje: ['Procure atendimento hoje', 'Venha ao plantão ou fale com a recepção ainda hoje. Se piorar, venha direto.'],
    agendar: ['Agende uma consulta', 'Pode marcar com calma. Se aparecer um sinal de alerta, venha direto ao plantão.'],
  };
  // região: [nome, área padrão, [[sinal, nível, área], ...]] · nível "agora" = sinal de alerta: o fluxo para na hora
  const REG = {
    olhos: ['Olhos', 'Oftalmologia', [['Olho vermelho ou lacrimejando', 'agendar', 'Oftalmologia'], ['Remela ou secreção', 'agendar', 'Oftalmologia'], ['Mancha ou olho opaco', 'agendar', 'Oftalmologia'], ['Fecha o olho ou pisca sem parar', 'hoje', 'Oftalmologia'], ['Bateu o olho ou o olho parece saltado', 'agora', 'Plantão']]],
    ouvidos: ['Ouvidos', 'Dermatologia', [['Coça e balança a cabeça', 'agendar', 'Dermatologia'], ['Cheiro ou secreção no ouvido', 'agendar', 'Dermatologia'], ['Orelha inchada ou quente', 'hoje', 'Clínica geral'], ['Cabeça torta ou perde o equilíbrio', 'agora', 'Plantão']]],
    boca: ['Boca e dentes', 'Clínica geral', [['Mau hálito ou tártaro', 'agendar', 'Clínica geral'], ['Mastiga de um lado só', 'agendar', 'Clínica geral'], ['Não consegue comer ou baba muito', 'hoje', 'Clínica geral'], ['Engoliu algo tóxico ou um objeto', 'agora', 'Plantão']]],
    respiracao: ['Respiração', 'Cardiologia', [['Tosse há alguns dias', 'agendar', 'Cardiologia'], ['Espirra ou tem secreção no nariz', 'agendar', 'Clínica geral'], ['Cansa rápido no passeio', 'agendar', 'Cardiologia'], ['Respira rápido mesmo parado', 'hoje', 'Cardiologia'], ['Respira com esforço ou de boca aberta', 'agora', 'Plantão']]],
    pele: ['Pele e pelo', 'Dermatologia', [['Coceira ou falha no pelo', 'agendar', 'Dermatologia'], ['Caroço novo ou que cresce', 'agendar', 'Oncologia'], ['Ferida, vermelhidão ou inchaço', 'hoje', 'Clínica geral'], ['Sangramento que não para', 'agora', 'Plantão']]],
    barriga: ['Barriga', 'Gastroenterologia', [['Vomitou mais de uma vez', 'hoje', 'Gastroenterologia'], ['Diarreia', 'agendar', 'Gastroenterologia'], ['Dói quando toca na barriga', 'hoje', 'Gastroenterologia'], ['Bebe água e faz xixi demais', 'agendar', 'Nefrologia'], ['Faz força e não sai xixi', 'agora', 'Plantão'], ['Barriga inchada e dura', 'agora', 'Plantão']]],
    patas: ['Patas', 'Ortopedia', [['Manca, mas apoia a pata', 'agendar', 'Ortopedia'], ['Lambe ou morde a pata sem parar', 'agendar', 'Dermatologia'], ['Não apoia a pata', 'hoje', 'Ortopedia'], ['Unha quebrada ou machucado na almofada', 'hoje', 'Clínica geral'], ['Não consegue ficar de pé', 'agora', 'Plantão']]],
  };
  for (const r in REG) REG[r][2].push(['Outra coisa aqui', 'agendar', REG[r][1]]);
  const ALERTAS = ['Dificuldade para respirar', 'Convulsão', 'Sangramento que não para', 'Engoliu algo tóxico ou um objeto', 'Não urina', 'Abdômen inchado e duro', 'Atropelamento ou queda', 'Não consegue ficar de pé'];
  const PERG = {
    desde: ['Desde quando?', 'Quando você percebeu pela primeira vez.', ['Hoje', '1 a 3 dias', 'Mais de uma semana', 'Vai e volta']],
    evol: ['Está piorando?', 'Comparando com quando começou.', ['Piorando', 'Igual', 'Melhorando']],
    come: ['Comendo e bebendo', 'Nas últimas 24 horas.', ['Normal', 'Menos', 'Nada', 'Bebendo água demais']],
    comport: ['', '', ['ativo', 'quieto', 'escondido', 'agitado']],   // título, texto e opções com gênero: COMPORT e g3()
    outros: ['Outros sinais', 'Pode marcar mais de um.', ['Vômito', 'Diarreia', 'Tosse ou espirro', 'Mancando', 'Nenhum']],
  };
  // gênero do pet: cão/gato → masculino, cadela/gata → feminino; sem escolha → forma neutra. [masculino, feminino, neutro]
  const COMPORT = {
    ativo: ['Ativo como sempre', 'Ativa como sempre', 'Com a disposição de sempre'],
    quieto: ['Mais quieto', 'Mais quieta', 'Com menos ânimo que o normal'],
    escondido: ['Escondido ou não quer levantar', 'Escondida ou não quer levantar', 'Se esconde ou não quer levantar'],
    agitado: ['Agitado ou chorando', 'Agitada ou chorando', 'Sem sossego ou chorando'],
  };
  const PORQUE_COMP = {
    escondido: ['está escondido ou não quer levantar', 'está escondida ou não quer levantar', 'se esconde ou não quer levantar'],
    agitado: ['está agitado ou chorando', 'está agitada ou chorando', 'está sem sossego ou chorando'],
    quieto: ['começou hoje e está mais quieto', 'começou hoje e está mais quieta', 'começou hoje e está com menos ânimo que o normal'],
  };
  const PASSOS = ['onde', 'notou', 'desde', 'evol', 'come', 'comport', 'outros', 'pet', 'cartao'];
  const TIT_PASSO = ['Onde dói', 'O que você notou', 'Desde quando', 'Está piorando', 'Comendo e bebendo', '', 'Outros sinais', 'Sobre o pet', 'Prontuário de chegada'];   // [5] = g3('O jeito dele', …)
  // silhuetas (as duas por segmentação da foto da seção, cão e gato) e os pontos de cada região, em % da caixa
  const SIL = {
    Cão: ['img/silhueta-cao.webp', { olhos: [68.3, 8.3], ouvidos: [54.5, 14.4], boca: [85.6, 17.7], respiracao: [85.6, 41.3], pele: [36.8, 54.1], barriga: [58.2, 65.7], patas: [74.9, 95.2] }],
    Gato: ['img/silhueta-gato.webp', { olhos: [39.5, 17.3], ouvidos: [54.5, 8.1], boca: [27.6, 25.8], respiracao: [51.2, 44.4], pele: [70.4, 58], barriga: [53.6, 64.3], patas: [49.9, 89.4] }],
  };
  const SETA = '<svg class="seta" viewBox="0 0 26 12"><path d="M1 6h23M19 1l5 5-5 5"/></svg>';
  const IC = {
    cor: '<svg viewBox="0 0 24 24"><path d="M12 20s-7.5-4.6-7.5-10.2A4.1 4.1 0 0 1 12 7.4a4.1 4.1 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20Z"/></svg>',
    pata: '<svg viewBox="0 0 24 24"><path d="M12 12.6c2.9 0 5.2 2.6 5.2 4.9 0 1.6-1.3 2.3-2.6 2.3-1 0-1.6-.5-2.6-.5s-1.6.5-2.6.5c-1.3 0-2.6-.7-2.6-2.3 0-2.3 2.3-4.9 5.2-4.9Z"/><ellipse cx="5.4" cy="11.2" rx="1.8" ry="2.3" transform="rotate(-24 5.4 11.2)"/><ellipse cx="9.3" cy="6.9" rx="1.8" ry="2.4" transform="rotate(-8 9.3 6.9)"/><ellipse cx="14.7" cy="6.9" rx="1.8" ry="2.4" transform="rotate(8 14.7 6.9)"/><ellipse cx="18.6" cy="11.2" rx="1.8" ry="2.3" transform="rotate(24 18.6 11.2)"/></svg>',
  };
  const VM = '<svg class="vm-mono" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="20" fill="#0B4A4F"/><text x="7" y="46" font-family="Fraunces, Georgia, serif" font-size="38" font-weight="600" letter-spacing="-2.5" fill="#F1ECDF">vm</text><circle cx="45" cy="14" r="4" fill="#E08A6F"/><circle cx="53" cy="18" r="3.2" fill="#E08A6F"/><circle cx="57.5" cy="26" r="2.4" fill="#E08A6F"/></svg>';
  const ENDERECO = 'Av. Saturnino de Brito, 1310 · Santa Helena · Vitória (ES)';
  const ROTA = 'https://www.google.com/maps/dir/?api=1&destination=Av.%20Saturnino%20de%20Brito%2C%201310%2C%20Vit%C3%B3ria%20-%20ES&destination_place_id=ChIJp7YMPuwXuAARizw20ROFSWw';

  const pr = $('#pront'), prPasso = $('#pront-passo'), prProg = $('#pront-prog'), prVivo = $('#pront-vivo'), prMini = $('#pront-mini'), prFecha = $('#pront-fecha'), secDoi = $('#onde-doi');
  const novoP = () => ({ regs: [], sinais: {}, desde: null, evol: null, come: null, comport: null, outros: [], pet: { nome: '', esp: null, rot: '', idade: null, vac: null, ficha: false }, passo: 0, alerta: null, alertaDe: null, voltaPara: 0, quando: null });
  let P = novoP(), fichaMexida = false, trocaMexida = false, telaCheia = false;
  const movel = () => innerWidth <= 760;
  const pontosDoi = $$('#doi-foto .ponto');

  const opBtn = (txt, on, attrs = '', extra = '') => `<button class="op" type="button" aria-pressed="${on}" ${attrs}><span>${txt}${extra}</span></button>`;
  const idadeTxt = (v) => v === null ? 'não sei' : v === 0 ? 'menos de 1 ano' : `${v} ${v === 1 ? 'ano' : 'anos'}`;
  const dataHora = (d) => new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }).format(d).replace(', ', ' às ');
  // a escolha do tutor, nesta ordem: o passo do pet (ou a ficha já trazida), a ficha das fases se ele mexeu nela, a troca cão/gato do topo se ele tocou nela
  const escolha = () => {
    if (P.pet.esp) return { esp: P.pet.esp, f: /a$/.test(P.pet.rot || '') };
    if (fichaMexida) { const v = $('#f-esp').value || ''; return { esp: v.startsWith('gat') ? 'Gato' : 'Cão', f: /a$/.test(v) }; }
    if (trocaMexida) return { esp: palco.dataset.esp === 'gato' ? 'Gato' : 'Cão', f: false };
    return null;
  };
  const especie = () => (escolha() || { esp: 'Cão' }).esp;
  const g3 = (m, f, n) => { const e = escolha(); return !e ? n : e.f ? f : m; };
  const gi = () => g3(0, 1, 2);
  const comportTxt = () => P.comport ? COMPORT[P.comport][gi()] : '';
  const fotoDoi = $('#doi-foto'), fotoCao = $('.f-cao', fotoDoi), fotoGato = $('.f-gato', fotoDoi);
  function sincEsp() {   // a foto e os pontos da seção V seguem a espécie; o texto segue o gênero
    const gato = especie() === 'Gato';
    if (fotoDoi.dataset.esp !== (gato ? 'gato' : 'cao')) { fotoDoi.dataset.esp = gato ? 'gato' : 'cao'; fotoCao.setAttribute('aria-hidden', String(gato)); fotoGato.setAttribute('aria-hidden', String(!gato)); }
    $('#doi-dele').textContent = g3('dele', 'dela', 'do seu pet');
    $('#emerg-tit').textContent = g3('Ele tem algum destes sinais?', 'Ela tem algum destes sinais?', 'Seu pet tem algum destes sinais?');
  }
  const petLinha = () => { const p = P.pet; const partes = [p.rot || (p.esp ? p.esp.toLowerCase() : 'espécie não informada')]; if (p.idade !== null) partes.push(idadeTxt(p.idade)); return `${p.nome || 'sem nome informado'} (${partes.join(', ')})`; };
  const notados = () => { const l = []; for (const r of P.regs) for (const i of (P.sinais[r] || [])) l.push(`${REG[r][2][i][0].toLowerCase()} (${REG[r][0].toLowerCase()})`); return l; };

  function avalia() {   // a mesma tabela do prontuario-regras.md
    const marc = []; for (const r of P.regs) for (const i of (P.sinais[r] || [])) marc.push(REG[r][2][i]);
    if (!marc.length) for (const r of P.regs) marc.push(['(sem detalhe)', 'agendar', REG[r][1]]);
    let max = Math.max(...marc.map((s) => ORDEM[s[1]]));
    const area = marc.find((s) => ORDEM[s[1]] === max)[2];
    const porque = [];
    const sobe = (para, motivo) => { if (ORDEM[para] > max) { max = ORDEM[para]; porque.push(motivo); } };
    const gato = especie() === 'Gato', id = P.pet.idade;
    const sensivel = id !== null && (id < 1 || id >= (gato ? 12 : 10));
    if (P.evol === 'Piorando') sobe('hoje', 'está piorando');
    if (P.come === 'Nada') sobe('hoje', 'não está comendo nem bebendo');
    if (P.comport === 'escondido' || P.comport === 'agitado') sobe('hoje', PORQUE_COMP[P.comport][gi()]);
    if (P.desde === 'Hoje' && P.comport === 'quieto') sobe('hoje', PORQUE_COMP.quieto[gi()]);
    if (P.outros.includes('Vômito') && P.outros.includes('Diarreia')) sobe('hoje', 'vômito e diarreia juntos');
    if (sensivel && (P.come === 'Menos' || P.comport === 'quieto' || P.outros.includes('Vômito') || P.outros.includes('Diarreia'))) sobe('hoje', id < 1 ? 'é filhote' : 'está na fase madura');
    if (P.regs.length >= 3) sobe('hoje', 'dói em 3 lugares ou mais');
    return { nivel: NOMEN[max], area, porque };
  }
  function textoWA(av) {
    const L = ['Olá! Fiz o prontuário de chegada no site da Vet Medical.', `Feito em: ${dataHora(P.quando)} (horário de Vitória)`, `Pet: ${petLinha()}${P.pet.vac ? ' · vacinas em dia: ' + P.pet.vac.toLowerCase() : ''}`, `Onde dói: ${P.regs.map((r) => REG[r][0].toLowerCase()).join(', ')}`];
    const n = notados(); if (n.length) L.push(`O que notei: ${n.join('; ')}`);
    L.push(`Desde: ${P.desde.toLowerCase()} · ${P.evol.toLowerCase()}`, `Comendo e bebendo: ${P.come.toLowerCase()}`, `Jeito: ${comportTxt().toLowerCase()}`, `Outros sinais: ${P.outros.map((x) => x.toLowerCase()).join(', ')}`);
    L.push(`Orientação do site: ${NIV[av.nivel][0].toLowerCase()} · área: ${av.area.toLowerCase()}`);
    L.push(av.nivel === 'hoje' ? 'Consigo atendimento hoje?' : `Quero agendar uma consulta${av.area !== 'Clínica geral' ? ' de ' + av.area.toLowerCase() : ' de clínica geral'}.`);
    return L.join('\n');
  }
  function textoEmerg() {
    const L = ['Olá! É uma emergência. Estou indo agora para o plantão.', `Sinal: ${P.alerta.toLowerCase()}`];
    if (P.pet.nome || P.pet.esp) L.push(`Pet: ${petLinha()}`);
    if (P.regs.length) L.push(`Onde dói: ${P.regs.map((r) => REG[r][0].toLowerCase()).join(', ')}`);
    L.push(`(Prontuário de chegada do site, ${dataHora(new Date())})`);
    return L.join('\n');
  }
  function silhueta(cls) {
    const [src, pos] = SIL[especie()];
    return `<span class="sil ${cls}"><img src="${src}" alt="" width="270" height="420">${P.regs.map((r, i) => `<i style="left:${pos[r][0]}%;top:${pos[r][1]}%">${i + 1}</i>`).join('')}</span>`;
  }
  function progresso(k) {
    const n = PASSOS.length, pct = (k / (n - 1)) * 100;
    prProg.classList.toggle('alerta', P.passo === 'emerg');
    prProg.innerHTML = `<div class="trilha"></div><div class="trilha feita" style="width:${P.passo === 'emerg' ? 100 : pct}%"></div><ol>${PASSOS.map((_, i) => `<li class="${i < k ? 'feito' : i === k ? 'atual' : ''}">${i % 2 ? IC.pata : IC.cor}</li>`).join('')}</ol>`;
  }
  const nav = (volta, segue, rotulo = 'Continuar') => `<div class="pr-nav">${volta ? '<button class="bt bt-linha" type="button" data-volta>Voltar</button>' : '<span></span>'}${segue ? `<button class="bt bt-petroleo" type="button" data-segue>${rotulo} ${SETA}</button>` : ''}</div><p class="pr-erro" id="pr-erro" aria-live="assertive"></p>`;

  function passoHTML() {
    const k = P.passo;
    if (k === 'emerg') {
      const m = textoEmerg();
      return `<div class="emerg-tela"><span class="nivel agora"><i></i>Venha agora · plantão 24h</span><h3 class="pq" tabindex="-1">Não espere: venha direto.</h3><p class="pq-sub">Você marcou <b>${esc(P.alerta.toLowerCase())}</b>. Esse é um sinal de alerta, e o plantão está aberto agora, 24 horas.</p><p class="emerg-end">${ENDERECO}</p><div class="msg">${esc(m).replace(/\n/g, '<br>')}<small>mensagem pronta · você confere antes de enviar</small></div><div class="pr-acoes"><a class="bt bt-coral" href="${WA + encodeURIComponent(m)}">Avisar o plantão no WhatsApp ${SETA}</a><a class="bt bt-petroleo" href="${ROTA}">Rota até o plantão</a><button class="bt bt-linha" type="button" data-desfaz>Marquei sem querer, voltar</button></div><p class="aviso">${ORIENTA_P}</p></div>`;
    }
    const nome = PASSOS[k];
    if (nome === 'onde') {
      const tem = P.regs.length;
      return `<h3 class="pq" tabindex="-1">${tem ? 'Dói em mais algum lugar?' : 'Onde dói?'}</h3><p class="pq-sub">${tem ? 'Toque no corpo de novo para marcar outro lugar, ou siga.' : `Toque no corpo ${g3('dele', 'dela', 'do seu pet')}, na foto. Pode marcar mais de um lugar.`}</p><div class="chips" role="group" aria-label="Partes do corpo">${Object.keys(REG).map((r) => `<button class="pilula" type="button" aria-pressed="${P.regs.includes(r)}" data-reg="${r}">${REG[r][0]}</button>`).join('')}</div>${nav(false, true)}`;
    }
    if (nome === 'notou') {
      return `<h3 class="pq" tabindex="-1">O que você notou?</h3><p class="pq-sub">Marque tudo o que viu. Se for um sinal de alerta, a gente para e mostra o caminho mais rápido.</p>${P.regs.map((r) => `<div class="grupo" role="group" aria-labelledby="g-${r}"><p class="grupo-tit" id="g-${r}">${REG[r][0]}</p><div class="ops">${REG[r][2].map((s, i) => opBtn(s[0], (P.sinais[r] || []).includes(i), `data-sin="${r}:${i}"`, s[1] === 'agora' ? '<small>sinal de alerta</small>' : '')).join('')}</div></div>`).join('')}${nav(true, true)}`;
    }
    if (PERG[nome]) {
      let [tit, sub, ops] = PERG[nome]; const multi = nome === 'outros', val = P[nome], com = nome === 'comport';
      if (com) { tit = g3('E o jeito dele?', 'E o jeito dela?', 'E o jeito do seu pet?'); sub = g3('Como ele está agindo agora.', 'Como ela está agindo agora.', 'Como o seu pet está agindo agora.'); }
      const on = (o) => multi ? val.includes(o) : val === o;
      return `<h3 class="pq" tabindex="-1">${tit}</h3><p class="pq-sub">${sub}</p><div class="ops ops-grande" role="group" aria-label="${tit}">${ops.map((o) => opBtn(com ? COMPORT[o][gi()] : o, on(o), `data-resp="${o}"`)).join('')}</div>${nav(true, multi || val !== null)}`;
    }
    if (nome === 'pet') {
      const p = P.pet;
      return `<h3 class="pq" tabindex="-1" id="pr-pet-tit">Sobre ${p.nome ? esc(p.nome) : g3('ele', 'ela', 'o seu pet')}</h3><p class="pq-sub">${p.ficha ? 'Veio da ficha do seu pet, em fases da vida. Confira.' : 'Para o plantão já saber quem está chegando.'}</p><div class="pet-campos"><label class="campo-p"><span>Nome</span><input id="pr-nome" maxlength="20" autocomplete="off" spellcheck="false" value="${esc(p.nome)}" placeholder="${g3('como ele se chama', 'como ela se chama', 'o nome do pet')}"></label><div class="campo-p"><span id="pr-esp-r">Espécie</span><div class="ops ops-lado" role="group" aria-labelledby="pr-esp-r">${['Cão', 'Gato'].map((e) => opBtn(e, p.esp === e, `data-esp="${e}"`)).join('')}</div></div><div class="campo-p"><span id="pr-id-r">Idade</span><div class="contaid"><button class="redondo" type="button" data-id="-1" aria-label="Menos um ano">−</button><span class="num" id="pr-idade" role="spinbutton" tabindex="0" aria-labelledby="pr-id-r" aria-valuemin="-1" aria-valuemax="30" aria-valuenow="${p.idade === null ? -1 : p.idade}" aria-valuetext="${idadeTxt(p.idade)}">${idadeTxt(p.idade)}</span><button class="redondo" type="button" data-id="1" aria-label="Mais um ano">+</button></div></div><div class="campo-p"><span id="pr-vac-r">Vacinas em dia?</span><div class="ops ops-lado" role="group" aria-labelledby="pr-vac-r">${['Sim', 'Não', 'Não sei'].map((v) => opBtn(v, p.vac === v, `data-vac="${v}"`)).join('')}</div></div></div>${nav(true, true, 'Ver o prontuário')}`;
    }
    return cartaoHTML(false);   // cartao
  }
  function cartaoHTML(folha) {
    const av = avalia(), m = textoWA(av), dl = [['Pet', petLinha()], ['Vacinas em dia', P.pet.vac || 'não informado'], ['Onde dói', P.regs.map((r, i) => `${i + 1} ${REG[r][0]}`).join(' · ')], ['O que notou', notados().join('; ') || 'sem detalhe'], ['Desde quando', `${P.desde} · ${P.evol.toLowerCase()}`], ['Comendo e bebendo', P.come], ['Jeito', comportTxt()], ['Outros sinais', P.outros.join(', ')]];
    const corpo = `<header class="cartao-cab">${VM}<div><${folha ? 'h1' : 'h3'} class="cartao-tit" ${folha ? '' : 'id="cartao-tit" tabindex="-1"'}>Prontuário de chegada</${folha ? 'h1' : 'h3'}><p>Vet Medical · hospital veterinário 24h</p></div><p class="cartao-data"><span>${dataHora(P.quando).split(' às ')[0]}</span><span>${dataHora(P.quando).split(' às ')[1]} · Vitória</span></p></header>
<div class="cartao-corpo"><figure class="cartao-sil">${silhueta('')}<figcaption>onde dói</figcaption></figure><dl class="cartao-dados">${dl.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></div>
<div class="cartao-orienta n-${av.nivel}"><span class="nivel ${av.nivel}"><i></i>${NIV[av.nivel][0]}</span><p>Área indicada: <b>${av.area}</b>${av.nivel === 'hoje' ? ' · atendimento pelo plantão 24h' : ''}. ${NIV[av.nivel][1]}</p>${av.porque.length ? `<p class="porque">Subiu a urgência porque ${av.porque.join(', ')}.</p>` : ''}</div>
<p class="aviso">${ORIENTA_P}</p>`;
    if (folha) return `<article class="cartao folha">${corpo}<footer class="folha-rod"><p>${ENDERECO} · WhatsApp do plantão (27) 99502-1742</p><p>Feito no site da Vet Medical. Nada foi guardado nem enviado: este papel é a única cópia.</p></footer></article>`;
    return `<article class="cartao" aria-labelledby="cartao-tit">${corpo}<div class="msg">${esc(m).replace(/\n/g, '<br>')}<small>o que vai no WhatsApp · você confere antes de enviar</small></div><div class="pr-acoes"><a class="bt bt-coral" href="${WA + encodeURIComponent(m)}" data-wa>Enviar para o plantão pelo WhatsApp ${SETA}</a><button class="bt bt-petroleo" type="button" data-agendar="${av.area}">Agendar</button><button class="bt bt-linha" type="button" data-imprime>Salvar ou imprimir</button><button class="bt bt-linha" type="button" data-refaz>Refazer</button></div></article>`;
  }

  let primeira = true;
  function render(foco = true) {
    usaFicha(); sincEsp();
    const k = P.passo === 'emerg' ? PASSOS.length - 1 : P.passo;
    const pinta = () => {
      progresso(P.passo === 'emerg' ? k : P.passo);
      prPasso.innerHTML = passoHTML();
      pr.classList.toggle('em-alerta', P.passo === 'emerg');
      pontosDoi.forEach((p) => p.setAttribute('aria-pressed', String(P.regs.includes(p.dataset.r))));
      prMini.innerHTML = P.regs.length ? `${silhueta('mini')}<p>${P.regs.map((r, i) => `<b>${i + 1}</b> ${REG[r][0]}`).join('<br>')}</p>` : '';
      prVivo.textContent = P.passo === 'emerg' ? `Sinal de alerta: ${P.alerta}. Venha agora ao plantão 24 horas.` : `Passo ${P.passo + 1} de ${PASSOS.length}: ${TIT_PASSO[P.passo] || g3('O jeito dele', 'O jeito dela', 'O jeito do seu pet')}.`;
    };
    // o foco vai ao título do passo NOVO: com View Transitions, só depois que o DOM foi trocado
    const depois = () => { const h = $('.pq, .cartao-tit', prPasso); if (h) { h.focus({ preventScroll: true }); if (!telaCheia) garanteVisivel(pr); else pr.scrollTop = 0; } };
    let pronto = null;
    if (primeira || reduz || !foco) pinta();
    else if (document.startViewTransition) pronto = document.startViewTransition(pinta).updateCallbackDone;
    else { pinta(); prPasso.classList.remove('entra'); void prPasso.offsetWidth; prPasso.classList.add('entra'); }
    primeira = false;
    if (movel() && (P.passo !== 0 || telaCheia) && foco) abreTela();
    if (foco) { if (pronto) pronto.then(depois, depois); else requestAnimationFrame(depois); }
  }
  // o começo do bloco nunca fica sob o traço do topo (folga ≥ 16 px). Mede pela posição de layout (offsetTop), que não
  // muda com a entrada animada (.rv sobe 26 px) nem com uma rolagem suave ainda em curso.
  const topoAbs = (el) => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y; };
  function garanteVisivel(el, sempre) {
    const lim = $('#monitor').getBoundingClientRect().bottom + 16, top = topoAbs(el) - scrollY;
    if (sempre || top < lim || top > innerHeight * .55) scrollTo({ top: Math.max(0, topoAbs(el) - lim), behavior: reduz ? 'auto' : 'smooth' });
  }
  function abreTela() {
    if (telaCheia || !movel()) return; telaCheia = true;
    pr.classList.add('tela-cheia'); secDoi.classList.add('pront-aberto'); prFecha.hidden = false; html.style.overflow = 'hidden'; sincModal();
  }
  function fechaTela() {
    if (!telaCheia) return; telaCheia = false;
    pr.classList.remove('tela-cheia'); secDoi.classList.remove('pront-aberto'); prFecha.hidden = true; html.style.overflow = ''; sincModal();
    pr.scrollIntoView({ block: 'start' }); garanteVisivel(pr); $('#pront-emerg').focus({ preventScroll: true });
  }
  prFecha.addEventListener('click', fechaTela);
  addEventListener('resize', () => { if (telaCheia && !movel()) fechaTela(); });
  const erroP = (t) => { const e = $('#pr-erro'); if (e) e.textContent = t; };
  function vaiAlerta(sinal, de) { P.alerta = sinal; P.alertaDe = de; P.voltaPara = P.passo === 'emerg' ? P.voltaPara : P.passo; P.passo = 'emerg'; render(); }
  function seguePr() {
    const nome = PASSOS[P.passo];
    if (nome === 'onde' && !P.regs.length) return erroP('Toque em pelo menos um lugar do corpo.');
    if (nome === 'notou' && !P.regs.some((r) => (P.sinais[r] || []).length)) return erroP('Marque pelo menos uma coisa que você notou.');
    if (nome === 'outros' && !P.outros.length) return erroP('Marque um sinal ou “Nenhum”.');
    if (PERG[nome] && nome !== 'outros' && P[nome] === null) return erroP('Escolha uma resposta.');
    if (nome === 'pet') { P.pet.nome = ($('#pr-nome').value || '').trim(); if (!P.pet.esp) return erroP('Escolha cão ou gato.'); P.quando = new Date(); }
    P.passo++; render();
  }
  function usaFicha() {   // a ficha das fases da vida, só se o tutor mexeu nela
    if (!fichaMexida || P.pet.ficha) return;
    const v = $('#f-esp').value, id = parseInt($('#f-idade').value, 10);
    P.pet = { ...P.pet, nome: $('#f-nome').value.trim(), esp: v.startsWith('gat') ? 'Gato' : 'Cão', rot: v, idade: Number.isFinite(id) ? Math.min(30, Math.max(0, id)) : null, ficha: true };
  }
  function trocaReg(r) {
    const i = P.regs.indexOf(r);
    if (i >= 0) { P.regs.splice(i, 1); delete P.sinais[r]; } else P.regs.push(r);
    if (P.passo !== 0) { P.passo = 0; if (P.alerta) P.alerta = null; }
    render(false); prVivo.textContent = `${REG[r][0]} ${i >= 0 ? 'desmarcado' : 'marcado'}. ${P.regs.length} ${P.regs.length === 1 ? 'lugar' : 'lugares'}.`;
  }
  pontosDoi.forEach((p) => p.addEventListener('click', () => trocaReg(p.dataset.r)));
  $$('.troca button').forEach((b) => b.addEventListener('click', () => { trocaMexida = true; sincEsp(); if (!P.pet.esp) render(false); }));
  prPasso.addEventListener('input', (e) => { if (e.target.id === 'pr-nome') P.pet.nome = e.target.value; });
  prPasso.addEventListener('keydown', (e) => {
    if (e.target.id === 'pr-idade' && ['ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); mudaIdade(e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 1 : -1); }
    if (e.target.id === 'pr-nome' && e.key === 'Enter') { e.preventDefault(); seguePr(); }
  });
  function mudaIdade(d) {
    const v = P.pet.idade === null ? -1 : P.pet.idade; const n = Math.min(30, Math.max(-1, v + d)); P.pet.idade = n < 0 ? null : n;
    const s = $('#pr-idade'); s.textContent = idadeTxt(P.pet.idade); s.setAttribute('aria-valuenow', String(n)); s.setAttribute('aria-valuetext', idadeTxt(P.pet.idade));
  }
  prPasso.addEventListener('click', (e) => {
    const b = e.target.closest('button, a'); if (!b) return;
    const nome = PASSOS[P.passo];
    if (b.dataset.reg) return trocaReg(b.dataset.reg);
    if (b.hasAttribute('data-segue')) return seguePr();
    if (b.hasAttribute('data-volta')) { if (nome === 'pet') P.pet.nome = ($('#pr-nome').value || '').trim(); P.passo = Math.max(0, P.passo - 1); return render(); }
    if (b.dataset.sin) {
      const [r, i] = b.dataset.sin.split(':'), s = REG[r][2][+i]; const l = P.sinais[r] || (P.sinais[r] = []);
      if (s[1] === 'agora') { if (!l.includes(+i)) l.push(+i); return vaiAlerta(s[0], b.dataset.sin); }
      const j = l.indexOf(+i); if (j >= 0) l.splice(j, 1); else l.push(+i); b.setAttribute('aria-pressed', String(j < 0)); erroP(''); return;
    }
    if (b.dataset.resp) {
      const o = b.dataset.resp;
      if (nome === 'outros') {
        if (o === 'Nenhum') P.outros = P.outros.includes('Nenhum') ? [] : ['Nenhum'];
        else { P.outros = P.outros.filter((x) => x !== 'Nenhum'); const j = P.outros.indexOf(o); if (j >= 0) P.outros.splice(j, 1); else P.outros.push(o); }
        $$('[data-resp]', prPasso).forEach((x) => x.setAttribute('aria-pressed', String(P.outros.includes(x.dataset.resp)))); erroP(''); return;
      }
      P[nome] = o; $$('[data-resp]', prPasso).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      setTimeout(() => { P.passo++; render(); }, reduz ? 0 : 220); return;
    }
    if (b.dataset.esp) { P.pet.esp = b.dataset.esp; P.pet.rot = P.pet.ficha && P.pet.rot && P.pet.rot.startsWith(b.dataset.esp === 'Gato' ? 'gat' : 'c') ? P.pet.rot : b.dataset.esp.toLowerCase(); $$('[data-esp]', prPasso).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); sincEsp(); const nm = $('#pr-nome'); if (nm) { nm.placeholder = g3('como ele se chama', 'como ela se chama', 'o nome do pet'); if (!nm.value.trim()) $('#pr-pet-tit').textContent = `Sobre ${g3('ele', 'ela', 'o seu pet')}`; } prMini.innerHTML = P.regs.length ? `${silhueta('mini')}<p>${P.regs.map((r, i) => `<b>${i + 1}</b> ${REG[r][0]}`).join('<br>')}</p>` : ''; erroP(''); return; }
    if (b.dataset.id) return mudaIdade(+b.dataset.id);
    if (b.dataset.vac) { P.pet.vac = b.dataset.vac; $$('[data-vac]', prPasso).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); return; }
    if (b.hasAttribute('data-desfaz')) {
      if (P.alertaDe && P.alertaDe.includes(':')) { const [r, i] = P.alertaDe.split(':'); P.sinais[r] = (P.sinais[r] || []).filter((x) => x !== +i); }
      P.alerta = null; P.alertaDe = null; P.passo = P.voltaPara; return render();
    }
    if (b.hasAttribute('data-refaz')) { P = novoP(); fechaTela(); return render(); }
    if (b.hasAttribute('data-imprime')) return imprime();
    if (b.dataset.agendar) return agendaCom(b.dataset.agendar);
  });
  function imprime() {
    const f = $('#folha-pront'); f.innerHTML = cartaoHTML(true); html.classList.add('imprime-pront');
    const tira = () => { html.classList.remove('imprime-pront'); f.innerHTML = ''; removeEventListener('afterprint', tira); };
    addEventListener('afterprint', tira); window.print();
  }
  function agendaCom(area) {   // abre a agenda já com a especialidade, o pet e a espécie
    const clica = (box, txt) => { const b = $$('button', $(box)).find((x) => x.textContent.trim() === txt); if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); };
    clica('#ag-tipo', area === 'Clínica geral' ? 'Consulta de clínica geral' : 'Consulta com especialista');
    if (area !== 'Clínica geral') clica('#ag-esp', area);
    if (P.pet.esp) clica('#ag-esp-pet', P.pet.esp);
    if (P.pet.nome) $('#ag-nome').value = P.pet.nome;
    if (P.pet.idade) $('#ag-idade').value = String(P.pet.idade);
    fechaTela(); passo = 2; mostra();
    $$('#agenda .rv').forEach((e) => e.classList.add('on'));
    garanteVisivel($('#agenda .ficha-ag'), true);
    const h = $('#ag .etapa:not([hidden]) h3'); h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true });
  }
  // "É emergência?": sempre visível; qualquer sinal para o fluxo na hora
  const emerg = $('#emerg');
  $('#emerg-lista').innerHTML = ALERTAS.map((a) => `<button class="op op-alerta" type="button" data-alerta="${a}"><span>${a}</span></button>`).join('');
  $('#pront-emerg').addEventListener('click', () => { emerg.showModal(); sincModal(); });
  $('#emerg-lista').addEventListener('click', (e) => { const b = e.target.closest('[data-alerta]'); if (!b) return; emerg.close(); vaiAlerta(b.dataset.alerta, null); });
  $('#emerg-nao').addEventListener('click', () => emerg.close()); $('#emerg-fechar').addEventListener('click', () => emerg.close());
  emerg.addEventListener('click', (e) => { if (e.target === emerg) emerg.close(); });
  emerg.addEventListener('close', () => { sincModal(); if (P.passo !== 'emerg') $('#pront-emerg').focus({ preventScroll: true }); });
  // tela cheia no celular: Esc fecha e o Tab não sai do prontuário
  addEventListener('keydown', (e) => {
    if (!telaCheia || emerg.open) return;
    if (e.key === 'Escape') { e.preventDefault(); fechaTela(); }
    if (e.key === 'Tab') { const f = $$('button:not([hidden]), a[href], input, [tabindex="0"]', pr).filter((x) => x.offsetParent !== null); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  });
  render(false);

  /* ---------- V · salas ---------- */
  const salaTr = $('#sala-trilho');
  trilhoCtrl(salaTr, $('#sala-cont'), $('#sala-ant'), $('#sala-prox'), () => $$('.sala', salaTr));

  /* ---------- VI · a hora do plantão ---------- */
  const dial = $('#hora-dial'), dialV = $('#hora-dial-v'), resp = $('#hora-resp'), dialBt = $('#hora-bt');
  function plantao() {
    const h = +dial.value, hm = String(h).padStart(2, '0') + ':00', noite = h < 7 || h >= 20;
    dialV.textContent = hm; dial.setAttribute('aria-valuetext', `${h} horas`);
    resp.innerHTML = noite ? `Às ${hm}: <b>plantão de emergência e internação</b>. Venha direto, e avise pelo WhatsApp que está a caminho.` : `Às ${hm}: <b>plantão, internação e consultas com hora marcada</b>. Para emergência, venha direto.`;
    dialBt.firstChild.textContent = noite ? 'Avisar que estou a caminho ' : 'Falar com a recepção ';
  }
  dial.addEventListener('input', plantao); plantao();

  /* ---------- acordeões (equipe e perguntas): um aberto por lista ---------- */
  for (const lista of [$('.frentes'), $('#faq')]) {
    $$(':scope > button', lista).forEach((b) => b.addEventListener('click', () => {
      const abre = b.getAttribute('aria-expanded') !== 'true';
      $$(':scope > button', lista).forEach((x) => x.setAttribute('aria-expanded', 'false'));
      b.setAttribute('aria-expanded', String(abre));
    }));
  }

  /* ---------- VIII · fases da vida (orientação geral) ---------- */
  const fEsp = $('#f-esp'), fNome = $('#f-nome'), fIdade = $('#f-idade'), fLead = $('#f-lead'), fLista = $('#f-lista');
  function fases() {
    const esp = fEsp.value, vazio = !fNome.value.trim(), fem = /a$/.test(esp), nome = vazio ? (fem ? 'sua ' : 'seu ') + esp : esc(fNome.value.trim()), a = Math.max(0, parseInt(fIdade.value || '0', 10) || 0);
    const gato = esp.startsWith('gat'), f = /a$/.test(esp), art = f ? 'a' : 'o', pron = f ? 'ela' : 'ele';
    let lead, itens;
    if (a < 1) { lead = `${nome} está no primeiro ano: é a fase das vacinas, do vermífugo e da primeira consulta.`; itens = [['Primeira consulta', 'Clínica geral', `Um exame completo e o calendário de vacinas d${art} ${nome}.`], ['Vacinas e vermífugo', 'Clínica geral', 'As doses do primeiro ano, no prazo certo.'], ['Pele e pelo', 'Dermatologia', 'Coceira e falhas no pelo aparecem cedo.'], ['Plantão 24h', 'Plantão', 'Engoliu algo ou se machucou? Venha a qualquer hora.']]; }
    else if (a < (gato ? 7 : 8)) { lead = `${nome} está na fase adulta: um check-up por ano ajuda a perceber cedo o que muda.`; itens = [['Check-up anual', 'Clínica geral', `Um exame completo d${art} ${nome}, uma vez por ano.`], ['Dentes', 'Clínica geral', 'Tártaro e mau hálito pedem atenção.'], ['Pele e pelo', 'Dermatologia', 'Coceira, queda de pelo e alergias.'], gato ? ['Medicina felina', 'Medicina felina', 'Atendimento pensado para gatos.'] : ['Peso e energia', 'Endocrinologia', 'Mudou o apetite ou o peso? Vale conversar.']]; }
    else { lead = `Aos ${a} anos, ${nome} está na fase madura: o check-up anual é o que mais ajuda a ${f ? "acompanhá-la" : "acompanhá-lo"}.`; itens = [['Check-up anual', 'Clínica geral', `Exame completo e exames de rotina d${art} ${nome}.`], gato ? ['Rins e xixi', 'Nefrologia', 'Bebe mais água ou faz mais xixi? Conte na consulta.'] : ['Articulações', 'Ortopedia', 'Demora a levantar ou cansa no passeio? Vale olhar.'], ['Coração', 'Cardiologia', 'Tosse ou cansaço que não passa merecem avaliação.'], gato ? ['Medicina felina', 'Medicina felina', 'Atendimento pensado para gatos.'] : ['Dentes', 'Clínica geral', 'Dentes doloridos mudam o apetite.']]; }
    fLead.innerHTML = lead.charAt(0).toUpperCase() + lead.slice(1);
    fLista.innerHTML = itens.map(([t, e, p]) => { const msg = `Olá! Quero agendar para ${art} ${vazio ? (fem ? 'minha ' : 'meu ') + esp : fNome.value.trim()} (${esp}, ${a < 1 ? "menos de 1 ano" : a + (a === 1 ? " ano" : " anos")}): ${t.toLowerCase()}${e !== 'Plantão' && e !== t ? ', ' + e.toLowerCase() : ''}.`; return `<li><b>${t}</b><span>${e === 'Plantão' ? 'Plantão 24h' : e} · ${p}</span><a href="${WA + encodeURIComponent(msg)}">Agendar para ${art} ${nome}</a></li>`; }).join('');
  }
  [fEsp, fNome, fIdade].forEach((c) => c.addEventListener('input', () => { fichaMexida = true; fases(); sincEsp(); }));
  (() => {
    const lista = $('#f-esp-lista'), ops = $$('[role="option"]', lista); let ativo = 0;
    const marca = (i) => { ativo = i; ops.forEach((o, k) => o.classList.toggle('ativo', k === i)); lista.setAttribute('aria-activedescendant', ops[i].id); };
    const abre = () => { lista.hidden = false; fEsp.setAttribute('aria-expanded', 'true'); marca(Math.max(0, ops.findIndex((o) => o.getAttribute('aria-selected') === 'true'))); lista.focus({ preventScroll: true }); sincModal(); };
    const fecha = (foco) => { if (lista.hidden) return; lista.hidden = true; fEsp.setAttribute('aria-expanded', 'false'); sincModal(); if (foco) fEsp.focus({ preventScroll: true }); };
    const escolhe = (i) => { ops.forEach((o, k) => o.setAttribute('aria-selected', String(k === i))); fEsp.value = ops[i].dataset.v; fEsp.textContent = ops[i].textContent; fecha(true); fEsp.dispatchEvent(new Event('input', { bubbles: true })); };
    fEsp.addEventListener('click', () => (lista.hidden ? abre() : fecha(true)));
    fEsp.addEventListener('keydown', (e) => { if (['ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); abre(); } });
    ops.forEach((o, i) => { o.addEventListener('click', () => escolhe(i)); o.addEventListener('pointermove', () => marca(i)); });
    lista.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); marca(Math.min(ops.length - 1, ativo + 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); marca(Math.max(0, ativo - 1)); }
      else if (e.key === 'Home') { e.preventDefault(); marca(0); } else if (e.key === 'End') { e.preventDefault(); marca(ops.length - 1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); escolhe(ativo); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fecha(true); }
      else if (e.key === 'Tab') fecha(false);
      else if (e.key.length === 1 && /\S/.test(e.key)) {   // digitar a letra pula para a opção (pela palavra depois do artigo)
        const l = e.key.toLowerCase(), nome = (o) => o.textContent.trim().split(' ').pop().toLowerCase();
        for (let k = 1; k <= ops.length; k++) { const i = (ativo + k) % ops.length; if (nome(ops[i]).startsWith(l)) { marca(i); break; } }
      }
    });
    document.addEventListener('pointerdown', (e) => { if (!lista.hidden && !e.target.closest('.escolha')) fecha(false); });
  })(); $('#f-form').addEventListener('submit', (e) => e.preventDefault()); fases();

  /* ---------- IX · avaliações ---------- */
  const vozes = $$('.voz'); let iv = 0;
  const pintaVoz = () => { vozes.forEach((v, i) => v.classList.toggle('on', i === iv)); $('#voz-cont').innerHTML = `<b>${String(iv + 1).padStart(2, '0')}</b> / ${String(vozes.length).padStart(2, '0')}`; };
  $('#voz-ant').addEventListener('click', () => { iv = (iv + vozes.length - 1) % vozes.length; pintaVoz(); });
  $('#voz-prox').addEventListener('click', () => { iv = (iv + 1) % vozes.length; pintaVoz(); });

  /* ---------- X · agenda em 4 passos ---------- */
  const ag = { tipo: null, esp: null, dia: null, periodo: null, pet: null, nome: '', idade: '', tutor: '' }; let passo = 1;
  const TIPOS = ['Consulta de clínica geral', 'Consulta com especialista', 'Check-up e vacinas', 'Retorno'];
  const pills = (box, itens, chave, cb) => { box.innerHTML = itens.map((t) => `<button class="pilula" type="button" aria-pressed="${ag[chave] === t}">${t}</button>`).join(''); $$('button', box).forEach((b, i) => b.addEventListener('click', () => { ag[chave] = itens[i]; $$('button', box).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); if (cb) cb(); $('#ag-erro').textContent = ''; })); };
  pills($('#ag-tipo'), TIPOS, 'tipo', () => { const box = $('#ag-esp'); box.hidden = ag.tipo !== 'Consulta com especialista'; if (box.hidden) ag.esp = null; });
  pills($('#ag-esp'), ESP.map((e) => e[1]).filter((n) => n !== 'Clínica geral'), 'esp');
  const dias = []; { const fmt = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'America/Sao_Paulo' }); const hoje = new Date(); for (let i = 0; i < 10; i++) { const d = new Date(hoje.getTime() + i * 864e5); dias.push((i === 0 ? 'Hoje, ' : i === 1 ? 'Amanhã, ' : '') + fmt.format(d).replace('.', '')); } }
  pills($('#ag-dia'), dias, 'dia'); pills($('#ag-periodo'), ['Manhã', 'Tarde', 'Noite', 'Qualquer horário'], 'periodo'); pills($('#ag-esp-pet'), ['Cão', 'Gato'], 'pet');
  const passos = $$('#ag-passos li'), etapas = $$('#ag .etapa'), volta = $('#ag-volta'), segue = $('#ag-segue'), envia = $('#ag-envia'), erro = $('#ag-erro');
  function mensagem() { return `Olá! Quero agendar pela Vet Medical.\n• Atendimento: ${ag.tipo}${ag.esp ? ' (' + ag.esp + ')' : ''}\n• Quando: ${ag.dia}, ${ag.periodo.toLowerCase()}\n• Pet: ${ag.nome} (${ag.pet.toLowerCase()}${ag.idade ? ', ' + ag.idade + ' anos' : ''})\n• Tutor: ${ag.tutor}`; }
  function mostra() {
    etapas.forEach((e) => { e.hidden = +e.dataset.e !== passo; });
    passos.forEach((p, i) => { p.classList.toggle('feito', i < passo - 1); if (i === passo - 1) p.setAttribute('aria-current', 'step'); else p.removeAttribute('aria-current'); });
    volta.hidden = passo === 1; segue.hidden = passo === 4; envia.hidden = passo !== 4;
    if (passo === 4) {
      $('#ag-resumo').innerHTML = [['Atendimento', ag.tipo + (ag.esp ? ' · ' + ag.esp : '')], ['Quando', `${ag.dia} · ${ag.periodo}`], ['Pet', `${ag.nome} · ${ag.pet}${ag.idade ? ' · ' + ag.idade + ' anos' : ''}`], ['Tutor', ag.tutor]].map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('');
      const m = mensagem(); $('#ag-msg').innerHTML = esc(m).replace(/\n/g, '<br>') + '<small>a recepção confirma o dia e a hora</small>'; envia.href = WA + encodeURIComponent(m);
    }
  }
  segue.addEventListener('click', () => {
    if (passo === 1 && (!ag.tipo || (ag.tipo === 'Consulta com especialista' && !ag.esp))) { erro.textContent = ag.tipo ? 'Escolha a especialidade.' : 'Escolha o tipo de atendimento.'; return; }
    if (passo === 2 && (!ag.dia || !ag.periodo)) { erro.textContent = 'Escolha o dia e o período.'; return; }
    if (passo === 3) { ag.nome = $('#ag-nome').value.trim(); ag.idade = $('#ag-idade').value.trim(); ag.tutor = $('#ag-tutor').value.trim(); if (!ag.pet || !ag.nome || !ag.tutor) { erro.textContent = 'Preencha a espécie, o nome do pet e o seu nome.'; return; } }
    erro.textContent = ''; passo++; mostra(); const h3 = $('#ag .etapa:not([hidden]) h3'); h3.setAttribute('tabindex', '-1'); h3.focus({ preventScroll: true }); garanteVisivel(h3);
  });
  volta.addEventListener('click', () => { passo--; erro.textContent = ''; mostra(); garanteVisivel($('#ag .etapa:not([hidden]) h3')); });
  mostra();

  /* ---------- canvas 3: o mapa desenhado de Santa Helena (esquema, arrasta) ---------- */
  const mapaC = $('#mapa-c'), gctx = mapaC.getContext('2d'); let px = 0, py = 0, zoom = 1;
  function desenhaMapa() {
    const W = mapaC.width, H = mapaC.height, d = mapaC._d || 1; if (W < 2) return;
    gctx.setTransform(1, 0, 0, 1, 0, 0); gctx.fillStyle = '#E9EFEE'; gctx.fillRect(0, 0, W, H);
    gctx.setTransform(zoom * d, 0, 0, zoom * d, W / 2 + px * d, H / 2 + py * d);
    gctx.fillStyle = '#BFD7DC'; gctx.beginPath(); gctx.moveTo(-900, 230); gctx.bezierCurveTo(-300, 170, 200, 260, 900, 200); gctx.lineTo(900, 900); gctx.lineTo(-900, 900); gctx.fill();   // a baía
    gctx.fillStyle = '#F6F8F6'; for (let x = -800; x < 800; x += 110) for (let y = -600; y < 160; y += 90) gctx.fillRect(x + 8, y + 8, 94, 74);   // quarteirões
    gctx.strokeStyle = '#FFFFFF'; gctx.lineCap = 'round';
    gctx.lineWidth = 6; for (let x = -800; x < 800; x += 110) { gctx.beginPath(); gctx.moveTo(x + 4, -620); gctx.lineTo(x + 4, 170); gctx.stroke(); }
    gctx.strokeStyle = '#0B4A4F'; gctx.lineWidth = 14; gctx.beginPath(); gctx.moveTo(-900, 40); gctx.bezierCurveTo(-300, 10, 300, 70, 900, 30); gctx.stroke();   // a avenida
    gctx.fillStyle = '#0B4A4F'; gctx.font = '600 15px Atkinson, sans-serif'; gctx.fillText('Av. Saturnino de Brito', -230, 16);
    gctx.fillStyle = '#5A7C77'; gctx.font = '400 13px "DM Mono", monospace'; gctx.fillText('SANTA HELENA', -120, -200); gctx.fillText('baía de Vitória', 180, 300);
    gctx.fillStyle = '#E08A6F'; gctx.beginPath(); gctx.arc(40, 40, 15, 0, Math.PI * 2); gctx.fill(); gctx.strokeStyle = '#FFFFFF'; gctx.lineWidth = 4; gctx.stroke();
    gctx.fillStyle = '#073A3E'; gctx.font = '500 17px Fraunces, Georgia, serif'; gctx.fillText('Vet Medical · 1310', 62, 70);
  }
  const mapa = $('#mapa'); let arr = null;
  mapa.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; arr = [e.clientX - px, e.clientY - py]; mapa.setPointerCapture(e.pointerId); });
  mapa.addEventListener('pointermove', (e) => { if (!arr) return; px = Math.max(-400, Math.min(400, e.clientX - arr[0])); py = Math.max(-300, Math.min(300, e.clientY - arr[1])); requestAnimationFrame(desenhaMapa); });
  mapa.addEventListener('pointerup', () => { arr = null; });
  $('#mapa-mais').addEventListener('click', () => { zoom = Math.min(2.2, zoom * 1.25); desenhaMapa(); });
  $('#mapa-menos').addEventListener('click', () => { zoom = Math.max(.6, zoom / 1.25); desenhaMapa(); });
  $('#mapa-centro').addEventListener('click', () => { px = -40 * zoom; py = -40 * zoom; desenhaMapa(); });

  /* ---------- começo ---------- */
  tamanhoCanvas(); px = -40; py = -40; desenhaLuz(); desenhaMapa(); aoRolar();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { desenhaMapa(); });
})();
