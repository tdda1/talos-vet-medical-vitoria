// Vet Medical · especialidades e onde dói numa cena só (contorno de luz, sem seta)
(() => {
  const ZAP = 'https://wa.me/5527995021742?text=';
  // [id, nome, linha, cuida[], sinais[], espécie, regiões ('todo' = corpo inteiro)]
  const ESP = [
    ['clinica', 'Clínica geral', 'A porta de entrada: exame completo, vacinas e acompanhamento.', ['Check-up e vacinas', 'Avaliação de sintomas novos', 'Acompanhamento de doenças crônicas'], ['Mudou o apetite, o sono ou o jeito', 'Perdeu ou ganhou peso sem motivo aparente'], 'ambos', 'todo'],
    ['cardiologia', 'Cardiologia', 'O coração, com exames e acompanhamento.', ['Avaliação do coração', 'Exames cardíacos', 'Acompanhamento ao longo da vida'], ['Tosse que não passa', 'Cansa rápido no passeio', 'Respira rápido mesmo em repouso'], 'ambos', ['peito']],
    ['felina', 'Medicina felina', 'Atendimento pensado para gatos, do jeito deles.', ['Consulta com manejo calmo', 'Check-up de cada fase', 'Acompanhamento de doenças comuns em gatos'], ['Esconde-se mais que o normal', 'Mudou o uso da caixa de areia'], 'gato', 'todo'],
    ['ortopedia', 'Ortopedia', 'Ossos, articulações e o jeito de andar.', ['Avaliação de dor e de marcha', 'Acompanhamento de lesões', 'Cuidado com articulações na fase madura'], ['Manca ou poupa uma pata', 'Demora a levantar ou a subir escadas'], 'ambos', ['patas']],
    ['nefrologia', 'Nefrologia', 'Rins e trato urinário.', ['Avaliação dos rins', 'Acompanhamento com exames', 'Cuidado na fase madura'], ['Bebe muito mais água', 'Faz xixi demais, com sangue ou com esforço'], 'ambos', ['barriga']],
    ['gastro', 'Gastroenterologia', 'Estômago, intestino e digestão.', ['Avaliação de vômito e diarreia', 'Mudanças de alimentação com acompanhamento', 'Exames quando preciso'], ['Vômito ou diarreia que se repetem', 'Barriga sensível ao toque'], 'ambos', ['barriga', 'boca']],
    ['dermato', 'Dermatologia', 'Pele, pelo e ouvidos.', ['Coceira e alergias', 'Queda de pelo', 'Ouvidos'], ['Coça sem parar', 'Falhas no pelo', 'Ouvido com cheiro ou secreção'], 'ambos', ['pele', 'ouvidos']],
    ['endocrino', 'Endocrinologia', 'Hormônios e metabolismo.', ['Avaliação de peso e apetite', 'Acompanhamento com exames', 'Ajustes ao longo do tempo'], ['Sede e fome fora do comum', 'Mudança de peso sem motivo aparente'], 'ambos', 'todo'],
    ['oncologia', 'Oncologia', 'Acompanhamento de nódulos e tumores, com cuidado e conversa franca.', ['Avaliação de nódulos', 'Plano de acompanhamento', 'Conforto e qualidade de vida'], ['Caroço novo ou que cresce', 'Ferida que não cicatriza'], 'ambos', 'todo'],
    ['oftalmo', 'Oftalmologia', 'Os olhos e a visão.', ['Exame dos olhos', 'Acompanhamento de doenças oculares', 'Avaliação de urgência'], ['Olho vermelho, lacrimejando ou fechado', 'Mancha ou olho opaco'], 'ambos', ['olhos']],
    ['anestesia', 'Anestesiologia', 'Anestesia e controle da dor em cirurgias e exames.', ['Avaliação antes do procedimento', 'Monitorização durante todo o tempo', 'Acompanhamento na recuperação'], ['Tem cirurgia ou exame com sedação marcado'], 'ambos', 'todo'],
  ];
  // regiões: nome, especialidade de referência, o que você notou [texto, nível, quem]
  const REG = {
    olhos: ['Olhos', 'Oftalmologia', [['Olho vermelho ou lacrimejando', 'agendar', 'Oftalmologia'], ['Remela ou secreção', 'agendar', 'Oftalmologia'], ['Mancha ou olho opaco', 'agendar', 'Oftalmologia'], ['Fecha o olho ou pisca sem parar', 'hoje', 'Oftalmologia'], ['Bateu o olho ou o olho parece saltado', 'agora', 'Plantão']]],
    ouvidos: ['Ouvidos', 'Dermatologia', [['Coça e balança a cabeça', 'agendar', 'Dermatologia'], ['Cheiro ou secreção no ouvido', 'agendar', 'Dermatologia'], ['Orelha inchada ou quente', 'hoje', 'Clínica geral'], ['Cabeça torta ou perde o equilíbrio', 'agora', 'Plantão']]],
    boca: ['Boca e dentes', 'Clínica geral', [['Mau hálito ou tártaro', 'agendar', 'Clínica geral'], ['Mastiga de um lado só', 'agendar', 'Clínica geral'], ['Não consegue comer ou baba muito', 'hoje', 'Clínica geral'], ['Engoliu algo tóxico ou um objeto', 'agora', 'Plantão']]],
    peito: ['Peito', 'Cardiologia', [['Tosse há alguns dias', 'agendar', 'Cardiologia'], ['Espirra ou tem secreção no nariz', 'agendar', 'Clínica geral'], ['Cansa rápido no passeio', 'agendar', 'Cardiologia'], ['Respira rápido mesmo parado', 'hoje', 'Cardiologia'], ['Respira com esforço ou de boca aberta', 'agora', 'Plantão']]],
    pele: ['Pele e pelo', 'Dermatologia', [['Coceira ou falha no pelo', 'agendar', 'Dermatologia'], ['Caroço novo ou que cresce', 'agendar', 'Oncologia'], ['Ferida, vermelhidão ou inchaço', 'hoje', 'Clínica geral'], ['Sangramento que não para', 'agora', 'Plantão']]],
    barriga: ['Barriga', 'Gastroenterologia', [['Vomitou mais de uma vez', 'hoje', 'Gastroenterologia'], ['Diarreia', 'agendar', 'Gastroenterologia'], ['Dói quando toca na barriga', 'hoje', 'Gastroenterologia'], ['Bebe água e faz xixi demais', 'agendar', 'Nefrologia'], ['Faz força e não sai xixi', 'agora', 'Plantão'], ['Barriga inchada e dura', 'agora', 'Plantão']]],
    patas: ['Patas', 'Ortopedia', [['Manca, mas apoia a pata', 'agendar', 'Ortopedia'], ['Lambe ou morde a pata sem parar', 'agendar', 'Dermatologia'], ['Não apoia a pata', 'hoje', 'Ortopedia'], ['Unha quebrada ou machucado na almofada', 'hoje', 'Clínica geral'], ['Não consegue ficar de pé', 'agora', 'Plantão']]],
  };
  for (const r in REG) REG[r][2].push(['Outra coisa aqui', 'agendar', REG[r][1]]);
  const ALERTAS = ['Dificuldade para respirar', 'Convulsão', 'Sangramento que não para', 'Engoliu algo tóxico ou um objeto', 'Não urina', 'Abdômen inchado e duro', 'Atropelamento ou queda', 'Não consegue ficar de pé'];
  const DESDE = ['Hoje', '1 a 3 dias', 'Mais de uma semana', 'Vai e volta'];
  const EVOL = ['Piorando', 'Igual', 'Melhorando'];
  // posição de cada região em % da foto (foto de 1440×1945) e alcance da luz de contorno em % da largura
  const PT = {
    cao: { olhos: [54.3, 21.3], ouvidos: [45, 26], boca: [66, 28.6], peito: [66, 47], pele: [33, 57], barriga: [47.5, 66], patas: [58.8, 89] },
    gato: { olhos: [40.3, 21.1], ouvidos: [52.8, 12.3], boca: [30.4, 29.2], peito: [50, 47], pele: [66, 60], barriga: [52, 66], patas: [49, 90] },
  };
  const RAIO = { olhos: 16, ouvidos: 20, boca: 18, peito: 34, pele: 46, barriga: 32, patas: 30 };
  const NV = { agendar: 'agendar', hoje: 'hoje ainda', agora: 'agora, plantão' };

  const s7 = document.getElementById('especialidades');
  const lista = document.getElementById('esp-lista');
  const corpo = document.getElementById('corpo');
  const aro = document.getElementById('aro');
  const cena = document.getElementById('cena');
  const painel = document.getElementById('painel');
  const dica = document.getElementById('cena-dica');
  const reduz = matchMedia('(prefers-reduced-motion: reduce)');
  const esp = () => s7.dataset.esp;
  const nomeReg = (r) => REG[r][0].toLowerCase();
  let aberto = null, origem = null;

  // lista das 11, sem cards: linhas com marca
  ESP.forEach((e) => {
    const li = document.createElement('li');
    const onde = e[6] === 'todo' ? 'corpo todo' : e[6].map(nomeReg).join(' · ');
    li.innerHTML = `<button type="button" class="esp-bt" data-id="${e[0]}" aria-expanded="false" aria-controls="painel">${e[1]}<small>${e[5] === 'gato' ? 'só gatos · ' : ''}${onde}</small></button>`;
    lista.appendChild(li);
  });
  const bts = [...lista.querySelectorAll('.esp-bt')];

  // pontos de cada região
  const pontos = {};
  for (const r in REG) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ponto'; b.dataset.r = r;
    b.setAttribute('aria-label', `${REG[r][0]}: ver quem cuida`); b.innerHTML = `<i></i><b>${REG[r][0]}</b>`;
    b.addEventListener('click', (ev) => { ev.stopPropagation(); abreRegiao(r, b); });
    corpo.appendChild(b); pontos[r] = b;
  }
  const posiciona = () => { const P = PT[esp()]; for (const r in REG) { pontos[r].style.setProperty('--x', P[r][0] + '%'); pontos[r].style.setProperty('--y', P[r][1] + '%'); } };
  posiciona();
  // no celular os pontos ficam perto demais para o dedo: viram marcas, e as regiões viram uma lista de toque abaixo da foto
  const regLista = document.createElement('ul'); regLista.className = 'reg-lista'; regLista.setAttribute('aria-label', 'Onde você notou');
  for (const r in REG) { const li = document.createElement('li'); const b = document.createElement('button'); b.type = 'button'; b.className = 'reg-bt'; b.textContent = REG[r][0]; b.addEventListener('click', () => abreRegiao(r, b)); li.appendChild(b); regLista.appendChild(li); }
  corpo.after(regLista);
  const celular = matchMedia('(max-width: 900px)');
  const marcas = () => { for (const r in REG) pontos[r].inert = celular.matches; };
  marcas(); celular.addEventListener('change', marcas);

  // luz de contorno: só a borda do recorte perto da região (corpo todo = contorno inteiro); o pelo não muda de cor
  const K = 1440 / 1945;
  const luz = (regs) => {
    const tudo = regs === 'todo', lista = tudo || !regs ? [] : regs, P = PT[esp()];
    const m = tudo ? 'none' : lista.map((r) => `radial-gradient(${RAIO[r] * .8}% ${(RAIO[r] * .8 * K).toFixed(2)}% at ${P[r][0]}% ${P[r][1]}%, #000 30%, transparent 100%)`).join(', ') || 'none';
    aro.style.webkitMaskImage = m; aro.style.maskImage = m;
    aro.classList.toggle('on', tudo || lista.length > 0);
    for (const r in REG) pontos[r].classList.toggle('on', !tudo && lista.includes(r));
  };
  const luzAtual = () => {
    if (aberto && aberto.tipo === 'esp') luz(ESP.find((e) => e[0] === aberto.id)[6]);
    else if (aberto && aberto.tipo === 'reg') luz([aberto.id]);
    else luz(null);
  };

  // passar ou tocar no nome acende a região
  bts.forEach((b) => {
    const e = ESP.find((x) => x[0] === b.dataset.id);
    b.addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'mouse') { b.classList.add('acesa'); luz(e[6]); } });
    b.addEventListener('pointerleave', (ev) => { if (ev.pointerType === 'mouse') { b.classList.remove('acesa'); luzAtual(); } });
    b.addEventListener('focus', () => luz(e[6]));
    b.addEventListener('blur', () => luzAtual());
    b.addEventListener('click', () => abreEsp(e, b));
  });

  // tocar no corpo: região mais próxima onde há pelo (alfa do recorte)
  const alfa = {};
  const carregaAlfa = (a) => new Promise((ok) => {
    if (alfa[a]) return ok(alfa[a]);
    const im = new Image(); im.src = `img/s7-${a}.webp`;
    im.onload = () => { const c = document.createElement('canvas'); c.width = 144; c.height = 195; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 144, 195); alfa[a] = x.getImageData(0, 0, 144, 195).data; ok(alfa[a]); };
    im.onerror = () => ok(null);
  });
  corpo.addEventListener('click', async (ev) => {
    if (ev.target.closest('.ponto')) return;
    const q = corpo.getBoundingClientRect();
    const px = (ev.clientX - q.left) / q.width * 100, py = (ev.clientY - q.top) / q.height * 100;
    const d = await carregaAlfa(esp());
    if (d) { const i = (Math.min(194, Math.floor(py * 1.95)) * 144 + Math.min(143, Math.floor(px * 1.44))) * 4 + 3; if (d[i] < 40) return; }
    let melhor = null, dm = 1e9; const P = PT[esp()];
    for (const r in P) { const dd = (P[r][0] - px) ** 2 + ((P[r][1] - py) * 1.35) ** 2; if (dd < dm) { dm = dd; melhor = r; } }
    if (melhor) abreRegiao(melhor, pontos[melhor]);
  });

  const indica = (ids) => bts.forEach((b) => b.classList.toggle('indicada', !!ids && ids.includes(b.dataset.id)));
  const marcaAberto = (b) => bts.forEach((x) => x.setAttribute('aria-expanded', String(x === b)));
  const mostra = (html, foco) => {
    painel.innerHTML = `<button type="button" class="icone fecha" aria-label="Fechar e voltar à lista"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>` + html;
    painel.querySelector('.fecha').addEventListener('click', fecha);
    cena.classList.add('aberta');
    if (matchMedia('(max-width: 900px)').matches) { const y = cena.getBoundingClientRect().top + scrollY - 8; requestAnimationFrame(() => window.scrollTo(0, y)); }
    const alvo = foco ? painel.querySelector(foco) : painel.querySelector('h3');
    if (alvo) { alvo.setAttribute('tabindex', '-1'); alvo.focus({ preventScroll: true }); }
  };
  const fecha = () => {
    cena.classList.remove('aberta'); aberto = null; marcaAberto(null); indica(null); luz(null);
    dica.textContent = 'Toque no corpo para ver quem cuida';
    if (origem && document.contains(origem)) origem.focus();
  };
  const li = (arr, cls = '') => `<ul class="sinais ${cls}">${arr.map((t) => `<li>${t}</li>`).join('')}</ul>`;
  const placa = (txt, href) => `<a class="placa" href="${href}" target="_blank" rel="noopener"><span class="chapa"></span><span class="argola" aria-hidden="true"></span><span class="txt">${txt}</span></a>`;
  const emerg = `<a class="emerg" href="${ZAP}${encodeURIComponent('Olá! É uma emergência. Estou indo para o plantão com meu pet.')}" target="_blank" rel="noopener"><span class="sinal" aria-hidden="true">!</span><span class="rot">Emergência agora<small>(27) 99502-1742</small></span></a>`;

  // detalhe da especialidade, na própria cena
  function abreEsp(e, b) {
    origem = b;
    if (e[5] === 'gato' && esp() !== 'gato') trocaEsp('gato');
    aberto = { tipo: 'esp', id: e[0] }; marcaAberto(b); indica(null); luz(e[6]);
    const regs = e[6] === 'todo' ? [] : e[6];
    const alertas = regs.length ? regs.flatMap((r) => REG[r][2].filter((o) => o[1] === 'agora').map((o) => o[0])) : ALERTAS.slice(0, 4);
    const onde = e[6] === 'todo' ? 'o corpo todo' : e[6].map(nomeReg).join(' e ');
    dica.textContent = `${e[1]}: ${onde}`;
    mostra(`<h3 class="tit">${e[1]}</h3><p class="linha1">${e[2]}</p>
      <h4>Cuida de</h4>${li(e[3])}
      <h4>Sinais para procurar</h4>${li(e[4])}
      <h4>Venha direto ao plantão se</h4>${li(alertas, 'alerta')}
      <div class="acoes-p">${placa('Agendar ' + e[1].toLowerCase().replace('clínica geral', 'consulta'), ZAP + encodeURIComponent(`Olá! Vim pelo site e quero agendar ${e[1]} para meu pet.`))}${emerg}</div>`);
  }

  // corpo tocado: destaca quem cuida e oferece o prontuário de chegada
  function abreRegiao(r, b) {
    origem = b;
    aberto = { tipo: 'reg', id: r }; marcaAberto(null); luz([r]);
    const nomes = new Set(REG[r][2].map((o) => o[2]).filter((n) => n !== 'Plantão'));
    const ids = ESP.filter((e) => (e[6] !== 'todo' && e[6].includes(r)) || nomes.has(e[1]) || e[0] === 'clinica').filter((e) => e[5] !== 'gato' || esp() === 'gato').map((e) => e[0]);
    indica(ids);
    dica.textContent = `${REG[r][0]}: ${ids.length} especialidades cuidam daqui`;
    mostra(`<h3 class="tit">${REG[r][0]}</h3><p class="linha1">Quem cuida daqui está marcado na lista. Toque num nome para ver o detalhe.</p>
      <ul class="esp-lista quem">${ids.map((id) => { const e = ESP.find((x) => x[0] === id); return `<li><button type="button" class="esp-bt indicada" data-ir="${id}">${e[1]}</button></li>`; }).join('')}</ul>
      <div class="acoes-p"><button type="button" class="placa" id="pront-ini"><span class="chapa"></span><span class="argola" aria-hidden="true"></span><span class="txt">Começar o prontuário de chegada</span></button></div>
      <p class="nota">Em poucas perguntas, um resumo para você mandar ao plantão. Nada é guardado.</p>`);
    painel.querySelectorAll('[data-ir]').forEach((x) => x.addEventListener('click', () => { const e = ESP.find((y) => y[0] === x.dataset.ir); abreEsp(e, bts.find((y) => y.dataset.id === e[0])); }));
    painel.querySelector('#pront-ini').addEventListener('click', () => prontuario(r, 0, {}));
  }

  // prontuário de chegada, começando pela região tocada
  function prontuario(r, passo, resp) {
    const total = 4; const prog = `<div class="pront-prog" aria-hidden="true">${Array.from({ length: total }, (_, i) => `<i class="${i <= passo ? 'ok' : ''}"></i>`).join('')}</div>`;
    const cab = `<p class="pront-rot">Prontuário de chegada · ${REG[r][0]} · passo ${passo + 1} de ${total}</p>${prog}`;
    const opcoes = (nome, ops, fn) => `<fieldset style="border:0;margin:0;padding:0"><legend class="so-leitor">${nome}</legend><ul class="linhas">${ops.map((o, i) => `<li><label class="linha-op"><input type="radio" name="${nome}" value="${i}"><span class="mk"><svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 4.5"/></svg></span><span>${fn(o)}</span></label></li>`).join('')}</ul></fieldset>`;
    const liga = (nome, prox) => painel.querySelectorAll(`input[name="${nome}"]`).forEach((inp) => inp.addEventListener('change', () => setTimeout(() => prox(+inp.value), reduz.matches ? 0 : 220)));
    if (passo === 0) {
      mostra(`${cab}<h3 class="tit">O que você notou?</h3>${opcoes('notou', REG[r][2], (o) => `${o[0]}${o[1] !== 'agendar' ? ` <span class="nv nv-${o[1]}">· ${NV[o[1]]}</span>` : ''}`)}<button type="button" class="voltar" id="volta">Voltar</button>`, 'h3');
      liga('notou', (i) => prontuario(r, 1, { ...resp, notou: REG[r][2][i] }));
      painel.querySelector('#volta').addEventListener('click', () => abreRegiao(r, origem));
    } else if (passo === 1) {
      mostra(`${cab}<h3 class="tit">Desde quando?</h3>${opcoes('desde', DESDE, (o) => o)}<button type="button" class="voltar" id="volta">Voltar</button>`);
      liga('desde', (i) => prontuario(r, 2, { ...resp, desde: DESDE[i] }));
      painel.querySelector('#volta').addEventListener('click', () => prontuario(r, 0, resp));
    } else if (passo === 2) {
      mostra(`${cab}<h3 class="tit">Está piorando?</h3>${opcoes('evol', EVOL, (o) => o)}<button type="button" class="voltar" id="volta">Voltar</button>`);
      liga('evol', (i) => prontuario(r, 3, { ...resp, evol: EVOL[i] }));
      painel.querySelector('#volta').addEventListener('click', () => prontuario(r, 1, resp));
    } else {
      let nv = resp.notou[1]; if (nv === 'agendar' && resp.evol === 'Piorando') nv = 'hoje';
      const quem = resp.notou[2];
      const titulo = nv === 'agora' ? 'Venha agora ao plantão.' : nv === 'hoje' ? `Hoje ainda: fale com o plantão.` : `Agende ${quem === 'Clínica geral' ? 'uma consulta' : quem}.`;
      const msg = `Olá! Prontuário de chegada (site Vet Medical)\n• Onde: ${REG[r][0]}\n• O que notei: ${resp.notou[0]}\n• Desde: ${resp.desde}\n• Evolução: ${resp.evol}`;
      mostra(`${cab}<h3 class="tit">Prontuário pronto</h3>
        <div class="resultado"><strong>${titulo}</strong>${li([`Onde: ${REG[r][0]}`, `O que você notou: ${resp.notou[0]}`, `Desde: ${resp.desde}`, `Evolução: ${resp.evol}`])}</div>
        <div class="acoes-p">${nv === 'agora' ? emerg : placa('Mandar ao plantão pelo WhatsApp', ZAP + encodeURIComponent(msg))}</div>
        <button type="button" class="voltar" id="volta">Refazer</button>`);
      painel.querySelector('#volta').addEventListener('click', () => prontuario(r, 0, {}));
    }
  }

  function trocaEsp(a) {
    s7.dataset.esp = a;
    s7.querySelectorAll('.sil').forEach((o) => o.setAttribute('aria-pressed', String(o.dataset.e === a)));
    posiciona();
  }
  s7.addEventListener('troca-esp', () => { posiciona(); luzAtual(); bts.find((b) => b.dataset.id === 'felina').closest('li').hidden = false; });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && cena.classList.contains('aberta')) fecha(); });
  window.vmS7 = { abreEsp: (id) => abreEsp(ESP.find((e) => e[0] === id), bts.find((b) => b.dataset.id === id)), abreRegiao: (r) => abreRegiao(r, pontos[r]), luzNome: (id) => { const b = bts.find((x) => x.dataset.id === id); b.classList.add('acesa'); luz(ESP.find((e) => e[0] === id)[6]); }, prontuario: (r, p, resp) => prontuario(r, p, resp) };
})();
