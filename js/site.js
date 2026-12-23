// Vet Medical · menu do celular, avaliações, régua do plantão, fases da vida, salas e agenda
(() => {
  const ZAP = 'https://wa.me/5527995021742?text=';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---- menu do celular
  const mb = $('#menu-bt'), menu = $('#menu-cel');
  const fechaMenu = (volta) => { if (!menu || menu.hidden) return; menu.hidden = true; mb.setAttribute('aria-expanded', 'false'); mb.setAttribute('aria-label', 'Abrir o menu'); if (volta) mb.focus(); };
  if (mb && menu) {
    mb.addEventListener('click', () => {
      const abre = menu.hidden; menu.hidden = !abre;
      mb.setAttribute('aria-expanded', String(abre)); mb.setAttribute('aria-label', abre ? 'Fechar o menu' : 'Abrir o menu');
      if (abre) { const a = menu.querySelector('a'); if (a) a.focus(); }
    });
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) fechaMenu(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { fechaMenu(true); return; }
      // menu aberto: o Tab fica preso entre o botão de fechar e os links do menu
      if (e.key !== 'Tab' || menu.hidden) return;
      const roda = [mb, ...menu.querySelectorAll('a')], i = roda.indexOf(document.activeElement);
      const vai = i < 0 ? 0 : (i + (e.shiftKey ? -1 : 1) + roda.length) % roda.length;
      e.preventDefault(); roda[vai].focus();
    });
  }

  // ---- seletor cão/gato das fases e da agenda (sem data-seletor)
  const grupoSil = (g, cb) => { if (!g) return; $$('.sil', g).forEach((b) => b.addEventListener('click', () => {
    $$('.sil', g).forEach((o) => o.setAttribute('aria-pressed', String(o === b))); cb(b.dataset.e);
  })); };
  const silAtual = (g) => { const b = g && $('.sil[aria-pressed="true"]', g); return b ? b.dataset.e : 'cao'; };

  // ---- 2 · avaliações: uma por vez, sem passar sozinha
  const vozes = $$('#vozes .voz'), cont = $('#voz-cont');
  let iv = 0;
  const mostraVoz = (n) => { iv = (n + vozes.length) % vozes.length; vozes.forEach((v, i) => v.classList.toggle('on', i === iv)); if (cont) cont.textContent = `${iv + 1} de ${vozes.length}`; };
  if (vozes.length) {
    $('#voz-ant').addEventListener('click', () => mostraVoz(iv - 1));
    $('#voz-prox').addEventListener('click', () => mostraVoz(iv + 1));
  }

  // ---- 3 · plantão: régua das horas
  const hora = $('#hora'), hv = $('#hora-v'), hr = $('#hora-resp');
  const fala = (h) => h === 0 ? 'meia-noite' : h === 12 ? 'meio-dia' : h < 12 ? `${h} da manhã` : h < 18 ? `${h - 12} da tarde` : `${h - 12} da noite`;
  const atualizaHora = () => {
    const h = +hora.value, noite = h < 7 || h >= 20;
    hv.textContent = String(h).padStart(2, '0') + ':00';
    hora.setAttribute('aria-valuetext', fala(h));
    hr.innerHTML = noite
      ? `<b>Às ${fala(h)}:</b> plantão de emergência e internação. Venha direto; se puder, avise no WhatsApp que está a caminho.`
      : `<b>Às ${fala(h)}:</b> plantão, internação e consultas com hora marcada. Sem hora marcada, o plantão recebe e avalia a urgência.`;
  };
  if (hora) { hora.addEventListener('input', atualizaHora); atualizaHora(); }

  // ---- 5 · fases da vida: "Meu pet é…, se chama… e tem…" monta a ficha e UM agendamento
  const FASES = {
    cao: {
      filhote: ['Primeiro ano', [['Primeira consulta', 'Exame geral, peso e um plano para o primeiro ano.'], ['Vacinas e vermífugo', 'O calendário completo, com as doses no tempo certo.'], ['Pele e pelo', 'Pulgas, carrapatos e coceira, antes de virar problema.'], ['Peso e energia', 'Ração e porção certas para a fase de crescimento.']]],
      adulto: ['Adulto', [['Check-up anual', 'Exame clínico e exames de sangue uma vez por ano.'], ['Dentes', 'Tártaro e gengiva: a limpeza na hora certa.'], ['Peso e energia', 'O peso ideal protege as articulações e o coração.'], ['Pele e pelo', 'Alergias e otites, que costumam aparecer nessa fase.']]],
      maduro: ['Maduro', [['Check-up anual', 'Exames de sangue e de imagem com mais atenção.'], ['Coração', 'Avaliação cardiológica para pegar cedo o que aparece.'], ['Articulações', 'Dor ao levantar e ao subir escadas tem tratamento.'], ['Rins e xixi', 'Exames que mostram cedo como os rins estão.']]]
    },
    gato: {
      filhote: ['Primeiro ano', [['Primeira consulta', 'Exame geral, peso e um plano para o primeiro ano.'], ['Vacinas e vermífugo', 'O calendário completo, com as doses no tempo certo.'], ['Medicina felina', 'Atendimento pensado para gatos, com menos estresse.'], ['Pele e pelo', 'Pulgas, fungos e coceira, antes de virar problema.']]],
      adulto: ['Adulto', [['Check-up anual', 'Exame clínico e exames de sangue uma vez por ano.'], ['Dentes', 'Tártaro e gengiva: a limpeza na hora certa.'], ['Medicina felina', 'Gato esconde dor: a consulta procura os sinais.'], ['Rins e xixi', 'Água, xixi e areia dizem muito sobre o gato.']]],
      maduro: ['Maduro', [['Check-up anual', 'Exames de sangue e de pressão com mais atenção.'], ['Rins e xixi', 'Os rins pedem acompanhamento de perto nessa fase.'], ['Coração', 'Avaliação cardiológica para pegar cedo o que aparece.'], ['Articulações', 'Pular menos e dormir mais pode ser dor.']]]
    }
  };
  const fsEsp = $('#fs-esp'), fsNome = $('#fs-nome'), fsLead = $('#fs-lead'), fsFicha = $('#fs-ficha'), fsPlaca = $('#fs-placa');
  const montaFase = () => {
    const e = silAtual(fsEsp), id = ($('input[name="fs-idade"]:checked') || {}).value || 'filhote';
    $('#fs-adulto').textContent = e === 'gato' ? 'de 1 a 6 anos' : 'de 1 a 7 anos';
    $('#fs-maduro').textContent = e === 'gato' ? '7 anos ou mais' : '8 anos ou mais';
    const fsFoto = $('#fs-foto');
    if (fsFoto) { fsFoto.dataset.esp = e; $$('img', fsFoto).forEach((im) => im.setAttribute('aria-hidden', String(!im.classList.contains('fs-' + e)))); }
    const [nomeFase, itens] = FASES[e][id], nome = fsNome.value.trim(), quem = nome || (e === 'gato' ? 'seu gato' : 'seu cão');
    fsLead.textContent = `O que ${quem} precisa agora`;
    fsFicha.innerHTML = itens.map(([t, d]) => `<li><b>${esc(t)}</b><span>${esc(d)}</span></li>`).join('');
    const msg = `Olá! Quero agendar o cuidado da fase (site Vet Medical)\n• Pet: ${nome || '(sem nome)'}, ${e === 'gato' ? 'gato' : 'cão'}\n• Fase: ${nomeFase}\n• Cuidados: ${itens.map((i) => i[0]).join(', ')}`;
    fsPlaca.href = ZAP + encodeURIComponent(msg);
  };
  if (fsEsp) {
    grupoSil(fsEsp, montaFase);
    fsNome.addEventListener('input', montaFase);
    $$('input[name="fs-idade"]').forEach((r) => r.addEventListener('change', montaFase));
    montaFase();
  }

  // ---- 6 · salas: uma aberta por vez
  const salas = $$('#salas .sala');
  salas.forEach((s) => $('.sala-bt', s).addEventListener('click', () => {
    salas.forEach((o) => { const on = o === s; o.classList.toggle('aberta', on); $('.sala-bt', o).setAttribute('aria-expanded', String(on)); });
  }));

  // ---- 8 · agenda em quatro etapas, enviada pelo WhatsApp
  const ESPS = ['Cardiologia', 'Medicina felina', 'Ortopedia', 'Nefrologia', 'Gastroenterologia', 'Dermatologia', 'Endocrinologia', 'Oncologia', 'Oftalmologia', 'Anestesiologia'];
  const form = $('#ag-form');
  if (form) {
    const ets = $$('.ag-et', form), passos = $$('.ag-passos li', form), volta = $('#ag-volta'), segue = $('#ag-segue');
    const sel = $('#ag-esp-sel'), boxEsp = $('#ag-esp'), agSil = $('#ag-sil');
    sel.innerHTML = ESPS.map((n) => `<option>${n}</option>`).join('');
    $$('input[name="ag-cuid"]', form).forEach((r) => r.addEventListener('change', () => { boxEsp.hidden = val('ag-cuid') !== 'especialista'; }));
    grupoSil(agSil, () => {});
    let et = 0;
    const val = (n) => ($(`input[name="${n}"]:checked`, form) || {}).value || '';
    const dados = () => {
      const c = val('ag-cuid'), idade = $('#ag-idade').value.trim();
      return [['Cuidado', c === 'especialista' ? sel.value : c], ['Quando', `${val('ag-dia')}, ${val('ag-per')}`],
        ['Pet', `${$('#ag-pet').value.trim() || '(sem nome)'}, ${silAtual(agSil) === 'gato' ? 'gato' : 'cão'}${idade ? ', ' + idade : ''}`],
        ['Tutor', $('#ag-tutor').value.trim() || '(não informado)']];
    };
    const vai = (n, foco) => {
      et = Math.max(0, Math.min(ets.length - 1, n));
      ets.forEach((f, i) => { f.hidden = i !== et; });
      passos.forEach((p, i) => { if (i === et) p.setAttribute('aria-current', 'step'); else p.removeAttribute('aria-current'); p.classList.toggle('feito', i < et); });
      volta.hidden = et === 0; segue.hidden = et === ets.length - 1;
      if (et === ets.length - 1) {
        const d = dados();
        $('#ag-resumo').innerHTML = d.map(([k, v]) => `<li><span>${k}</span><b>${esc(v)}</b></li>`).join('');
        $('#ag-placa').href = ZAP + encodeURIComponent('Olá! Quero agendar (site Vet Medical)\n' + d.map(([k, v]) => `• ${k}: ${v}`).join('\n'));
      }
      if (foco) { const lg = $('legend', ets[et]); lg.setAttribute('tabindex', '-1'); lg.focus({ preventScroll: true }); }
    };
    segue.addEventListener('click', () => vai(et + 1, true));
    volta.addEventListener('click', () => vai(et - 1, true));
    window.vmAgenda = (n) => vai(n, false);
    vai(0, false);
  }
})();

// campos guardados na aba: girar, atualizar ou voltar não apagam o que a pessoa digitou (some ao fechar a aba)
(() => {
  const K = 'vm-campos'; let g = {};
  try { g = JSON.parse(sessionStorage.getItem(K) || '{}') || {}; } catch (e) { g = {}; }
  const campos = [...document.querySelectorAll('input[id]:not([type=range]):not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]), textarea[id], select[id]')];
  for (const c of campos) {
    if (typeof g[c.id] === 'string' && g[c.id] !== c.value) { c.value = g[c.id]; c.dispatchEvent(new Event('input', { bubbles: true })); c.dispatchEvent(new Event('change', { bubbles: true })); }
    const salva = () => { g[c.id] = c.value; try { sessionStorage.setItem(K, JSON.stringify(g)); } catch (e) { /* aba sem armazenamento: segue sem guardar */ } };
    c.addEventListener('input', salva); c.addEventListener('change', salva);
  }
})();
