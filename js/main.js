/* Vet Medical · prévia (TAL-0057). Sem biblioteca: vinheta, topo, índice, tema, relógio do plantão, especialidades,
   trilho, leque, baralho de avaliações, mapa sob demanda, dock e entradas da rolagem. */
(function () {
  'use strict';
  var d = document, raiz = d.documentElement;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var calmo = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var WA = 'https://wa.me/5527995021742?text=';
  var zap = function (t) { return WA + encodeURIComponent(t); };

  /* ---------- vinheta: os passos (prazo 4 s, vigia 9 s, toque ou Esc pula) ---------- */
  var porta = $('#inicio');
  var vin = $('#vinheta');
  var saiu = false;
  function soltaPorta() { porta && porta.classList.add('pronta'); }
  function tiraVinheta() {
    if (saiu) return; saiu = true;
    try { sessionStorage.setItem('vm-vinheta', '1'); } catch (e) {}
    if (!vin || raiz.classList.contains('sem-vinheta')) { soltaPorta(); return; }
    vin.classList.add('sai');
    setTimeout(soltaPorta, 220);
    setTimeout(function () { vin.classList.add('foi'); if (vin.parentNode) vin.parentNode.removeChild(vin); }, 900);
    d.removeEventListener('keydown', teclaVin);
  }
  function teclaVin(e) { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') tiraVinheta(); }
  if (raiz.classList.contains('sem-vinheta') || !vin) { saiu = true; soltaPorta(); }
  else {
    var inicio = Date.now();
    var minimo = new Promise(function (r) { setTimeout(r, 1550); });
    var fontes = (d.fonts && d.fonts.ready) ? d.fonts.ready : Promise.resolve();
    var prazo = new Promise(function (r) { setTimeout(r, 4000); });
    Promise.all([minimo, Promise.race([fontes, prazo])]).then(tiraVinheta);
    setTimeout(tiraVinheta, 9000); /* vigia */
    vin.addEventListener('pointerdown', tiraVinheta);
    d.addEventListener('keydown', teclaVin);
  }

  /* ---------- topo ---------- */
  var topo = $('#topo');
  var dock = $('#dock');
  var pendentes = null;
  function confereEntradas() { /* rede de segurança do IntersectionObserver: o que já está na tela entra */
    if (!pendentes) return; var h = window.innerHeight, resta = [];
    pendentes.forEach(function (el) { if (el.classList.contains('viu')) return; var r = el.getBoundingClientRect(); if (r.top < h && r.bottom > 0) el.classList.add('viu'); else resta.push(el); });
    pendentes = resta.length ? resta : null;
  }
  function aoRolar() {
    var y = window.scrollY || 0; confereEntradas();
    topo.classList.toggle('cheio', y > 40);
    /* a doca só aparece depois que a abertura saiu da metade de cima da tela: nunca cobre o texto nem os botões dela */
    var fimPorta = porta ? porta.getBoundingClientRect().bottom : 0;
    dock.classList.toggle('visivel', fimPorta < window.innerHeight * 0.5);
  }
  window.addEventListener('scroll', aoRolar, { passive: true });
  aoRolar();

  /* ---------- tema ---------- */
  var btTema = $('#bt-tema');
  function rotuloTema() { btTema.setAttribute('aria-label', raiz.dataset.tema === 'escuro' ? 'Mudar para o modo claro' : 'Mudar para o modo escuro'); }
  btTema.addEventListener('click', function () {
    raiz.dataset.tema = raiz.dataset.tema === 'escuro' ? 'claro' : 'escuro';
    try { localStorage.setItem('vm-tema', raiz.dataset.tema); } catch (e) {}
    rotuloTema();
  });
  rotuloTema();

  /* ---------- índice ---------- */
  var btMenu = $('#bt-menu'), indice = $('#indice');
  var indAberto = false;
  function abreIndice() {
    indAberto = true; indice.removeAttribute('inert'); indice.setAttribute('aria-hidden', 'false');
    btMenu.setAttribute('aria-expanded', 'true'); btMenu.setAttribute('aria-label', 'Fechar o índice');
    indice.classList.add('aberto');
    setTimeout(function () { var a = $('a', indice); a && a.focus({ preventScroll: true }); }, 60);
  }
  function fechaIndice(voltaFoco) {
    if (!indAberto) return; indAberto = false;
    indice.classList.remove('aberto'); indice.setAttribute('inert', ''); indice.setAttribute('aria-hidden', 'true');
    btMenu.setAttribute('aria-expanded', 'false'); btMenu.setAttribute('aria-label', 'Abrir o índice');
    if (voltaFoco) btMenu.focus({ preventScroll: true });
  }
  btMenu.addEventListener('click', function () { indAberto ? fechaIndice(true) : abreIndice(); });
  $('#bt-fechar').addEventListener('click', function () { fechaIndice(true); });
  $$('a', indice).forEach(function (a) { a.addEventListener('click', function () { fechaIndice(false); }); });
  d.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && indAberto) { fechaIndice(true); }
    if (e.key === 'Tab' && indAberto) {
      var f = [btMenu].concat($$('a, button', indice)); var i = f.indexOf(d.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });

  /* ---------- hora de Vitória ---------- */
  function horaVitoria() {
    try {
      var p = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
      var h = 0, m = 0; p.forEach(function (x) { if (x.type === 'hour') h = +x.value % 24; if (x.type === 'minute') m = +x.value; });
      return { h: h, m: m };
    } catch (e) { var n = new Date(); return { h: n.getHours(), m: n.getMinutes() }; }
  }
  var dois = function (n) { return (n < 10 ? '0' : '') + n; };
  var agora = horaVitoria();
  var agoraTxt = $('#agora-txt');
  if (agoraTxt) agoraTxt.textContent = 'Agora são ' + dois(agora.h) + ':' + dois(agora.m) + ' em Vitória, e a porta está aberta.';

  /* ---------- relógio do plantão ---------- */
  var plantao = $('#plantao'), rel = $('#relogio'), alca = $('#rl-alca'), astro = $('#rl-astro');
  var marcas = $('#rl-marcas'), arco = $('#rl-arco'), num = $('#rl-num');
  var phHora = $('#ph-hora'), phFase = $('#ph-fase'), phCons = $('#ph-conselho'), phBt = $('#ph-bt');
  var NS = 'http://www.w3.org/2000/svg', C = 200, R = 160;
  var horaAtual = agora.h;
  function ponto(h, r) { var a = (h / 24) * Math.PI * 2 - Math.PI / 2; return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) }; }
  for (var h = 0; h < 24; h++) {
    var g = d.createElementNS(NS, 'g'); g.setAttribute('class', 'rl-marca' + (h % 6 === 0 ? ' forte' : '')); g.dataset.h = h;
    var p1 = ponto(h, R + 20), p2 = ponto(h, R + (h % 6 === 0 ? 30 : 26));
    var ln = d.createElementNS(NS, 'line'); ln.setAttribute('x1', p1.x); ln.setAttribute('y1', p1.y); ln.setAttribute('x2', p2.x); ln.setAttribute('y2', p2.y); g.appendChild(ln);
    if (h % 3 === 0) { var pt = ponto(h, R - 34); var tx = d.createElementNS(NS, 'text'); tx.setAttribute('x', pt.x); tx.setAttribute('y', pt.y + 5); tx.setAttribute('text-anchor', 'middle'); tx.textContent = dois(h); g.appendChild(tx); }
    var alvo = d.createElementNS(NS, 'circle'); var pa = ponto(h, R); alvo.setAttribute('cx', pa.x); alvo.setAttribute('cy', pa.y); alvo.setAttribute('r', 16); alvo.setAttribute('fill', 'transparent'); g.appendChild(alvo);
    marcas.appendChild(g);
  }
  marcas.addEventListener('click', function (e) { var g = e.target.closest && e.target.closest('.rl-marca'); if (g) poeHora(+g.dataset.h, true); });
  function fase(h) {
    if (h < 6) return ['madrugada', 'noite'];
    if (h < 12) return ['manhã', 'dia'];
    if (h < 14) return ['meio do dia', 'dia'];
    if (h < 18) return ['tarde', 'dia'];
    return ['noite', 'noite'];
  }
  function desenha(hf) {
    var w = rel.clientWidth, k = w / 400;
    var pa = ponto(hf, R), ps = ponto(hf, R - 78);
    alca.style.transform = 'translate(' + (pa.x * k - 32) + 'px,' + (pa.y * k - 32) + 'px)';
    alca.style.left = '0'; alca.style.top = '0';
    astro.style.transform = 'translate(' + (ps.x * k) + 'px,' + (ps.y * k) + 'px) translate(-50%,-50%)';
    var fim = ponto(hf, R), grande = hf > 12 ? 1 : 0;
    arco.setAttribute('d', hf < 0.05 ? '' : 'M ' + C + ' ' + (C - R) + ' A ' + R + ' ' + R + ' 0 ' + grande + ' 1 ' + fim.x.toFixed(2) + ' ' + fim.y.toFixed(2));
  }
  function poeHora(h, anuncia) {
    h = ((Math.round(h) % 24) + 24) % 24; horaAtual = h;
    var f = fase(h);
    plantao.dataset.fase = f[1];
    num.textContent = dois(h);
    phHora.textContent = dois(h) + ':00';
    phFase.textContent = f[0];
    alca.setAttribute('aria-valuenow', h); alca.setAttribute('aria-valuetext', dois(h) + ' horas, ' + f[0]);
    var noite = f[1] === 'noite';
    phCons.textContent = noite
      ? 'De ' + f[0] + ', a porta é a mesma. Antes de sair, avise pelo WhatsApp ou ligue: a recepção já fica sabendo que vocês estão a caminho.'
      : 'Consulta com especialista é com hora marcada, pelo WhatsApp. Emergência entra a qualquer hora, sem marcar.';
    $('span', phBt).textContent = noite ? 'Avisar que estou a caminho' : 'Agendar uma consulta';
    phBt.href = noite ? zap('Olá, Vet Medical! Estou a caminho com o meu pet.') : zap('Olá, Vet Medical! Quero agendar uma consulta para o meu pet.');
    desenha(h);
  }
  /* arrasto só na alça: o resto do relógio deixa a rolagem vertical passar (touch-action: pan-y) */
  var arrastando = false;
  function horaDoPonteiro(e) {
    var r = rel.getBoundingClientRect(), k = r.width / 400;
    var x = (e.clientX - r.left) / k - C, y = (e.clientY - r.top) / k - C;
    var a = Math.atan2(y, x) + Math.PI / 2; if (a < 0) a += Math.PI * 2;
    return a / (Math.PI * 2) * 24;
  }
  alca.addEventListener('pointerdown', function (e) { arrastando = true; try { alca.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); });
  alca.addEventListener('pointermove', function (e) {
    if (!arrastando) return;
    var hf = horaDoPonteiro(e); desenha(hf);
    var h = Math.round(hf) % 24; if (h !== horaAtual) { horaAtual = h; var f = fase(h); plantao.dataset.fase = f[1]; num.textContent = dois(h); }
  });
  function soltaAlca(e) { if (!arrastando) return; arrastando = false; poeHora(horaDoPonteiro(e), true); }
  alca.addEventListener('pointerup', soltaAlca);
  alca.addEventListener('pointercancel', function () { arrastando = false; poeHora(horaAtual); });
  alca.addEventListener('keydown', function (e) {
    var m = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 6, PageDown: -6 };
    if (m[e.key]) { e.preventDefault(); poeHora(horaAtual + m[e.key]); }
    if (e.key === 'Home') { e.preventDefault(); poeHora(0); }
    if (e.key === 'End') { e.preventDefault(); poeHora(23); }
  });
  $('#rl-menos').addEventListener('click', function () { poeHora(horaAtual - 1); });
  $('#rl-mais').addEventListener('click', function () { poeHora(horaAtual + 1); });
  $('#rl-agora').addEventListener('click', function () { poeHora(horaVitoria().h); });
  window.addEventListener('resize', function () { desenha(horaAtual); });
  poeHora(horaAtual);

  /* ---------- especialidades ---------- */
  var ESP = [
    ['Clínica geral', 'A porta de entrada: consulta, check-up, vacinas e o acompanhamento de rotina em todas as fases da vida.', 'clinico geral rotina check up checkup vacina vacinas filhote idoso consulta geral'],
    ['Ortopedia', 'Ossos, articulações e coluna: quando ele manca, evita pular ou sente dor ao se mexer.', 'osso ossos pata patas articulacao coluna mancar manca andar perna joelho quadril fratura'],
    ['Cardiologia', 'Coração e circulação, com avaliação e acompanhamento pelo especialista.', 'coracao cardio sopro pressao cansaco tosse'],
    ['Nefrologia', 'Rins e trato urinário.', 'rim rins xixi urina urinario renal bexiga agua'],
    ['Gastroenterologia', 'Estômago, intestino e digestão.', 'estomago intestino barriga vomito diarreia digestao figado gastro comer apetite'],
    ['Dermatologia', 'Pele, pelagem e orelhas.', 'pele pelo pelos coceira orelha ouvido alergia queda dermato'],
    ['Endocrinologia', 'Hormônios e glândulas, como a tireoide.', 'hormonio hormonios tireoide glandula diabetes peso endocrino'],
    ['Oncologia', 'Avaliação e acompanhamento de nódulos e tumores.', 'nodulo caroco tumor cancer onco'],
    ['Oftalmologia', 'Olhos e visão.', 'olho olhos visao vista lacrimejar enxergar oftalmo'],
    ['Anestesiologia', 'Anestesia e monitoração durante cirurgias e exames.', 'anestesia cirurgia sedacao monitoracao procedimento'],
    ['Medicina felina', 'Atendimento pensado para gatos, do jeito e no ritmo deles.', 'gato gatos gatinho felino felina cat']
  ];
  var lista = $('#esp-lista');
  var semAcento = function (s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); };
  ESP.forEach(function (e, i) {
    var li = d.createElement('li'); li.className = 'esp-it entra'; li.dataset.chave = semAcento(e[0] + ' ' + e[2]);
    li.innerHTML = '<div class="esp-cartao"><button type="button" class="esp-pil" aria-expanded="false" aria-controls="esp-d' + i + '">' +
      '<span class="esp-nome">' + e[0] + '</span><span class="esp-mais" aria-hidden="true">+</span></button>' +
      '<div class="esp-det" id="esp-d' + i + '"><div><p>' + e[1] + '</p><a class="bt bt-coral bt-peq" target="_blank" rel="noopener" tabindex="-1" href="' +
      zap('Olá, Vet Medical! Quero agendar uma consulta de ' + e[0].toLowerCase() + ' para o meu pet.') + '"><svg aria-hidden="true"><use href="#i-zap"/></svg>Agendar ' + e[0].toLowerCase() + '</a></div></div></div>';
    lista.appendChild(li);
  });
  lista.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('.esp-pil'); if (!b) return;
    var abre = b.getAttribute('aria-expanded') !== 'true';
    $$('.esp-pil', lista).forEach(function (o) { o.setAttribute('aria-expanded', 'false'); $('a', o.nextElementSibling).tabIndex = -1; });
    if (abre) { b.setAttribute('aria-expanded', 'true'); $('a', b.nextElementSibling).tabIndex = 0; }
  });
  var q = $('#esp-q'), res = $('#esp-res');
  q.addEventListener('input', function () {
    var t = semAcento(q.value.trim()), n = 0;
    $$('.esp-it', lista).forEach(function (li) {
      var ok = !t || t.split(/\s+/).every(function (p) { return li.dataset.chave.indexOf(p) >= 0; });
      li.classList.toggle('apagada', !!t && !ok); li.classList.toggle('achada', !!t && ok); if (ok) n++;
    });
    res.textContent = !t ? 'Toque numa especialidade para saber mais e agendar.'
      : n ? (n === 1 ? '1 especialidade para "' : n + ' especialidades para "') + q.value.trim() + '". Toque para abrir.'
      : 'Nada com "' + q.value.trim() + '". Pergunte pelo WhatsApp: a equipe indica o caminho.';
  });

  /* ---------- trilho de fotos ---------- */
  var tr = $('#trilho'), trProg = $('#tr-prog');
  function passo() { var it = $('.tr-item', tr); return it ? it.getBoundingClientRect().width + 14 : 300; }
  $('#tr-ant').addEventListener('click', function () { tr.scrollBy({ left: -passo(), behavior: calmo ? 'auto' : 'smooth' }); });
  $('#tr-prox').addEventListener('click', function () { tr.scrollBy({ left: passo(), behavior: calmo ? 'auto' : 'smooth' }); });
  function progTr() { var m = tr.scrollWidth - tr.clientWidth; var f = m > 0 ? tr.scrollLeft / m : 1; trProg.style.transform = 'translateX(' + (f * 233) + '%)'; }
  tr.addEventListener('scroll', progTr, { passive: true }); progTr();

  /* ---------- leque ---------- */
  var leque = $('#leque'), lqBt = $('#leque-bt');
  function poeLeque(ab) { leque.classList.toggle('aberto', ab); lqBt.setAttribute('aria-expanded', ab ? 'true' : 'false'); lqBt.textContent = ab ? 'Fechar o leque' : 'Abrir o leque'; }
  lqBt.addEventListener('click', function () { poeLeque(!leque.classList.contains('aberto')); });

  /* ---------- baralho de avaliações ---------- */
  var AV = [
    'Fui muito bem recebida e senti bastante confiança no atendimento ao meu pet. Ambiente organizado, profissionais dedicados e atendimento rápido. Recomendo muito!',
    'Superprofissionais, prestativos e acolhedores. Meu pet foi muito bem atendido e acolhido pela equipe.',
    'atendimento completo, com profissionais excelentes e com conhecimento técnico, além do cuidado e carinho.',
    'Atendimento excelente da clínica e de todos os profissionais que trabalham lá! Confio de olhos fechados e indico muito!!! Veterinários capacitados, cordiais, atenciosos e carinhosos com nossos pets.',
    'Somos clientes há anos, e sinto muita segurança em deixar meus bichinhos aos cuidados da [nome] e sua equipe maravilhosa. A nova clínica está linda e acolhedora.',
    'Faço o acompanhamento da minha cachorrinha nesta clínica há bastante tempo. Os profissionais são muito comprometidos e atenciosos com ela. Me sinto segura com o tratamento que ela recebe e recomendo também para casos de emergência!',
    'O atendimento da recepção aos veterinários é excelente. A [nome] é veterinária das gatinhas que já tive há 30 anos. Sou muito grata à ela e à sua equipe por todo o cuidado, atenção e carinho com todas as gatinhas que já tive e as que tenho atualmente.',
    'Excelente atendimento da [nome]! Muito atenciosa, carinhosa com os pacientes e diligente no acompanhamento!',
    'Atendimento super especial pela [nome]! Cuida sempre muito bem do meu cachorrinho, atenciosa e amorosa. O ambiente da clinica também é ótimo.',
    'Atendimento personalizado e nota mil! A [nome] é incrível,o lugar e os funcionários são nota 1000.Estou super satisfeita!'
  ];
  var cartas = $('#br-cartas'), cont = $('#br-cont'), deck = $('#baralho');
  AV.forEach(function (t, i) {
    var li = d.createElement('li'); li.className = 'br-c';
    li.innerHTML = '<span class="br-aspas" aria-hidden="true">“</span><blockquote>' + t + '</blockquote><footer><span>Tutor, no Google</span><span class="estr" aria-label="5 estrelas">★★★★★</span></footer>';
    cartas.appendChild(li);
  });
  var cs = $$('.br-c', cartas), idx = 0, N = cs.length;
  function arruma() {
    cs.forEach(function (c, i) {
      var p = (i - idx + N) % N; c.dataset.pos = p <= 2 ? String(p) : 'esconde'; c.style.transform = ''; c.setAttribute('aria-hidden', p === 0 ? 'false' : 'true');
    });
    cont.textContent = (idx + 1) + ' de ' + N;
  }
  function vai(dir) {
    if (calmo) { idx = (idx + dir + N) % N; arruma(); return; }
    var topoC = cs[idx];
    topoC.dataset.pos = 'fora'; topoC.style.transform = 'translateX(' + (dir > 0 ? -115 : 115) + '%) rotate(' + (dir > 0 ? -10 : 10) + 'deg)';
    setTimeout(function () { idx = (idx + dir + N) % N; arruma(); }, 260);
  }
  $('#br-prox').addEventListener('click', function () { vai(1); });
  $('#br-ant').addEventListener('click', function () { vai(-1); });
  deck.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); vai(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); vai(-1); } });
  /* arrasto só horizontal e só sobre o cartão de cima; a rolagem vertical passa (touch-action: pan-y) */
  var x0 = 0, y0 = 0, dx = 0, modo = null, alvoC = null;
  cartas.addEventListener('pointerdown', function (e) {
    var c = e.target.closest && e.target.closest('.br-c'); if (!c || c.dataset.pos !== '0' || calmo) return;
    alvoC = c; x0 = e.clientX; y0 = e.clientY; dx = 0; modo = null;
  });
  cartas.addEventListener('pointermove', function (e) {
    if (!alvoC) return;
    var mx = e.clientX - x0, my = e.clientY - y0;
    if (!modo) { if (Math.abs(mx) > 8 && Math.abs(mx) > Math.abs(my) * 1.2) { modo = 'h'; try { alvoC.setPointerCapture(e.pointerId); } catch (x) {} alvoC.style.transition = 'none'; } else if (Math.abs(my) > 8) { alvoC = null; return; } else return; }
    dx = mx; alvoC.style.transform = 'translateX(' + dx + 'px) rotate(' + (dx / 22) + 'deg)';
  });
  function soltaC() {
    if (!alvoC) return; var c = alvoC; alvoC = null; c.style.transition = '';
    if (modo === 'h' && Math.abs(dx) > 80) vai(dx < 0 ? 1 : -1); else c.style.transform = '';
    modo = null;
  }
  cartas.addEventListener('pointerup', soltaC); cartas.addEventListener('pointercancel', soltaC);
  arruma();

  /* ---------- mapa sob demanda ---------- */
  $('#mapa-bt').addEventListener('click', function () {
    var f = d.createElement('iframe');
    f.src = 'https://maps.google.com/maps?q=' + encodeURIComponent('Vet Medical, Av. Saturnino de Brito, 1310, Santa Helena, Vitória - ES') + '&z=16&output=embed';
    f.title = 'Mapa da Vet Medical em Santa Helena, Vitória'; f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
    var m = $('#mapa'); m.innerHTML = ''; m.appendChild(f); f.focus();
  });

  /* ---------- dock: seção atual ---------- */
  var dockLinks = $$('a', dock), marca = $('#dock-marca'), atual = null;
  function marcaDock(id) {
    var a = dockLinks.filter(function (l) { return l.dataset.alvo === id; })[0];
    dockLinks.forEach(function (l) { l.classList.toggle('ativo', l === a); if (l === a) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current'); });
    if (!a) { marca.style.opacity = '0'; return; }
    marca.style.opacity = '1'; marca.style.width = a.offsetWidth + 'px'; marca.style.transform = 'translateX(' + a.offsetLeft + 'px)';
  }
  var mapaDock = { inicio: null, plantao: 'plantao', especialidades: 'especialidades', casa: 'casa', dicas: 'casa', avaliacoes: 'avaliacoes', chegar: 'chegar' };
  function secaoAtual() {
    var meio = window.innerHeight * 0.45, id = null;
    $$('[data-secao]').forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top <= meio && r.bottom > meio) id = s.dataset.secao; });
    var alvo = mapaDock[id] || null; if (alvo !== atual) { atual = alvo; marcaDock(alvo); }
  }
  window.addEventListener('scroll', secaoAtual, { passive: true });
  window.addEventListener('resize', function () { atual = undefined; secaoAtual(); });
  secaoAtual();

  /* ---------- âncoras internas com rolagem suave (sem scroll-behavior no html, que atrasava a rolagem por script) ---------- */
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
    var alvo = d.getElementById(a.getAttribute('href').slice(1)); if (!alvo) return;
    e.preventDefault(); alvo.scrollIntoView({ behavior: calmo ? 'auto' : 'smooth', block: 'start' });
    if (history.replaceState) history.replaceState(null, '', a.getAttribute('href'));
    if (alvo.id === 'conteudo') { alvo.setAttribute('tabindex', '-1'); alvo.focus({ preventScroll: true }); }
  });

  /* ---------- entradas da rolagem (gatilho na borda de baixo, só y, uma vez) ---------- */
  $$('.plantao-txt > *, .relogio, .esp-topo > *, .esp-nota, .casa-topo > *, .tr-item, .dicas-txt > *, .aval-nota > *, .baralho, .chegar-txt > *, .mapa, .rodape > *').forEach(function (el) { el.classList.add('entra'); });
  var lqVisto = false;
  if ('IntersectionObserver' in window && !calmo) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('viu'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px 0px 0px', threshold: 0 });
    $$('.entra').forEach(function (el) { io.observe(el); });
    pendentes = $$('.entra'); setTimeout(confereEntradas, 50);
    var ioL = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting && !lqVisto) { lqVisto = true; setTimeout(function () { poeLeque(true); }, 350); ioL.disconnect(); } });
    }, { threshold: 0.55 });
    ioL.observe(leque);
  } else { $$('.entra').forEach(function (el) { el.classList.add('viu'); }); }
})();
