/*
  CALENDÁRIO E PLANNER — o mesmo arquivo na Área da Escola e na Área do Formador.
  Cada área diz o que entra na agenda em AF.agendaFontes() (encontros, eventos, datas da rede).
  - Calendário: as datas que vêm. Cada uma tem "Pôr no Google Agenda" (abre o Google Agenda já preenchido).
  - Planner: as tarefas da equipe, com data se quiser. Marca quando fizer.
  - O calendário escolar em PDF abre pela página do Portal.
  Depois, ligado ao Google Agenda da SEMEC, as datas da rede chegam sozinhas.
*/
(function (AF) {
  'use strict';
  const { esc, guia, painel, lista, pill, botao, acoes, campo } = AF;
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const COR = { Formação: 'pill-info', Encontro: 'pill-info', Evento: 'pill-info', Letivo: 'pill-ok', Recesso: 'pill-muted', Prazo: 'pill-waiting', Tarefa: 'pill-waiting' };

  // Planner: no teste fica neste aparelho; na versão de verdade fica guardado no Portal, para a equipe toda.
  const chave = () => 'agenda-' + (AF.agendaChave ? AF.agendaChave() : 'teste');
  function tarefas() {
    const salvas = AF.ler(chave());
    if (Array.isArray(salvas)) return salvas;
    return (AF.agendaTarefasIniciais ? AF.agendaTarefasIniciais() : []).map((t, i) => Object.assign({ id: 't' + i, feita: false }, t));
  }
  const guardar = (lst) => AF.gravar(chave(), lst);

  // Link do Google Agenda já preenchido (não precisa de integração: a pessoa confere e salva na agenda dela)
  function linkGoogle(it) {
    const d = it.data.replace(/-/g, '');
    let datas;
    if (it.inicio && it.fim) datas = d + 'T' + it.inicio.replace(':', '') + '00/' + d + 'T' + it.fim.replace(':', '') + '00';
    else { const dt = new Date(it.data + 'T12:00:00'); dt.setDate(dt.getDate() + 1); datas = d + '/' + dt.toISOString().slice(0, 10).replace(/-/g, ''); }
    const q = new URLSearchParams({ action: 'TEMPLATE', text: it.titulo, dates: datas, details: 'Portal SEMEC' + (it.onde ? ' · ' + it.onde : ''), ctz: 'America/Cuiaba' });
    if (it.onde) q.set('location', it.onde);
    return 'https://calendar.google.com/calendar/render?' + q.toString();
  }

  function itemData(it) {
    const [, m, dd] = it.data.split('-');
    return '<div class="af-linha af-ag-item">' +
      '<span class="af-ag-dia" aria-hidden="true"><b>' + dd + '</b><small>' + MESES[Number(m) - 1].slice(0, 3) + '</small></span>' +
      '<span><span class="af-nome">' + (it.href ? '<a href="' + it.href + '">' + esc(it.titulo) + '</a>' : esc(it.titulo)) + '</span>' +
        '<span class="af-sub">' + esc(AF.dataBR(it.data, true)) + (it.inicio ? ' · ' + esc(it.inicio) + ' às ' + esc(it.fim) : '') + (it.onde ? ' · ' + esc(it.onde) : '') + '</span>' +
        '<span class="af-ag-linha">' + pill(COR[it.tipo] || 'pill-muted', it.tipo) +
        '<a class="af-ag-google" href="' + esc(linkGoogle(it)) + '" target="_blank" rel="noopener">+ Pôr no Google Agenda</a></span></span></div>';
  }

  AF.estado.agendaVer = AF.estado.agendaVer || 'proximas';
  AF.TELAS.calendario = () => {
    const hoje = AF.hoje();
    const fontes = (AF.agendaFontes ? AF.agendaFontes() : []).slice().sort((a, b) => (a.data + (a.inicio || '')).localeCompare(b.data + (b.inicio || '')));
    const lst = tarefas();
    const comData = lst.filter((t) => t.data && !t.feita).map((t) => ({ data: t.data, titulo: t.texto, tipo: 'Tarefa' }));
    const todas = fontes.concat(comData).sort((a, b) => a.data.localeCompare(b.data));
    const ver = AF.estado.agendaVer;
    const fim7 = (() => { const d = new Date(hoje + 'T12:00:00'); d.setDate(d.getDate() + 7); return d.toISOString().slice(0, 10); })();
    const mostrar = todas.filter((i) => ver === 'semana' ? i.data >= hoje && i.data <= fim7 : (ver === 'passadas' ? i.data < hoje : i.data >= hoje));
    if (ver === 'passadas') mostrar.reverse();
    // agrupa por mês
    const grupos = []; mostrar.forEach((i) => { const k = i.data.slice(0, 7); let g = grupos.find((x) => x.k === k); if (!g) { g = { k, itens: [] }; grupos.push(g); } g.itens.push(i); });
    const chip = (v, t) => '<button class="af-chip" type="button" data-acao="agendaVer" data-v="' + v + '" aria-pressed="' + (ver === v) + '">' + t + '</button>';
    const abertas = lst.filter((t) => !t.feita); const feitas = lst.filter((t) => t.feita);
    const tarefa = (t) => '<div class="af-linha af-ag-tarefa' + (t.feita ? ' feita' : '') + '">' +
      '<label class="af-ag-marca"><input type="checkbox" data-muda="tarefaFeita" data-id="' + esc(t.id) + '"' + (t.feita ? ' checked' : '') + '><span class="sr-only">Feita</span></label>' +
      '<span><span class="af-nome">' + esc(t.texto) + '</span>' + (t.data ? '<span class="af-sub">' + (t.data < hoje && !t.feita ? '<b class="af-atrasada">Atrasada · </b>' : '') + esc(AF.dataBR(t.data, true)) + '</span>' : '') + '</span>' +
      '<button class="af-ag-tirar" type="button" data-acao="tirarTarefa" data-id="' + esc(t.id) + '" aria-label="Apagar a tarefa: ' + esc(t.texto) + '">×</button></div>';
    return {
      titulo: 'Calendário e planner', lugar: 'calendario', caminho: [['Calendário e planner']],
      html: guia('calendario-planner', 'Aqui ficam as <b>datas que vêm</b> e o seu <b>planner</b>. Toque em <b>Pôr no Google Agenda</b> para guardar uma data na sua agenda do Google.') +
        '<div class="tool-grid">' +
          '<a class="tool-card" href="' + AF.PORTAL + 'calendario.html?de=area-' + (AF.AREA || 'escola') + '"><img class="tool-card-icon" src="' + AF.mascote('documentos') + '" alt="" width="88" height="88"><strong>Calendário escolar em PDF</strong><small>O calendário oficial do ano letivo. Abre em outra aba.</small></a>' +
          '<button class="tool-card" type="button" data-acao="seguirAgenda"><img class="tool-card-icon" src="' + AF.mascote('comunicado') + '" alt="" width="88" height="88"><strong>Seguir no Google Agenda</strong><small>As datas da rede aparecendo sozinhas na sua agenda.</small></button>' +
        '</div>' +
        painel('Calendário', 'Datas', '<div class="af-chips">' + chip('semana', 'Próximos 7 dias') + chip('proximas', 'Todas as próximas') + chip('passadas', 'Já passaram') + '</div>' +
          (grupos.length ? grupos.map((g) => { const [a, m] = g.k.split('-'); return '<p class="af-titulo-secao">' + MESES[Number(m) - 1] + ' de ' + a + '</p>' + lista(g.itens.map(itemData)); }).join('')
            : '<p class="af-quando">Nenhuma data aqui.</p>')) +
        painel('Planner', 'Tarefas', '<div class="af-form af-ag-nova">' +
            campo('Nova tarefa', '<input type="text" id="tTexto" maxlength="120" placeholder="Ex.: Conferir a lista de presença de dezembro">') +
            campo('Para quando? (se tiver data)', '<input type="date" id="tData">') +
            acoes(botao('novaTarefa', 'Pôr no planner')) + '</div>' +
          '<p class="af-titulo-secao">A fazer (' + abertas.length + ')</p>' + lista(abertas.map(tarefa), '<p class="af-quando">Nada para fazer. Muito bem!</p>') +
          (feitas.length ? '<details class="af-filtros"><summary>Feitas (' + feitas.length + ')</summary>' + lista(feitas.map(tarefa)) + acoes(botao('limparFeitas', 'Apagar as feitas', 'button-ghost')) + '</details>' : '') +
          '<p class="af-quando">' + (AF.modoTeste === false ? 'As tarefas do planner ficam guardadas neste aparelho.' : 'No teste, o planner fica guardado só neste aparelho.') + '</p>', abertas.length + ' a fazer') +
        (AF.agendaExtra ? AF.agendaExtra() : '')
    };
  };

  AF.ACOES.agendaVer = (el) => { AF.estado.agendaVer = el.dataset.v; AF.desenhar(true); };
  AF.ACOES.seguirAgenda = () => AF.aviso('Chega quando ligarmos o Google Agenda da SEMEC. Por enquanto, use "Pôr no Google Agenda" em cada data.');
  AF.ACOES.novaTarefa = () => {
    const t = document.getElementById('tTexto'); const d = document.getElementById('tData');
    const texto = t.value.trim();
    if (!texto) { AF.aviso('Escreva a tarefa.'); t.focus(); return; }
    const lst = tarefas(); lst.unshift({ id: 't' + Date.now(), texto, data: d.value || '', feita: false }); guardar(lst);
    AF.aviso('Tarefa no planner.'); AF.desenhar(true);
  };
  AF.MUDANCAS.tarefaFeita = (el) => { const lst = tarefas(); const t = lst.find((x) => x.id === el.dataset.id); if (t) { t.feita = el.checked; guardar(lst); } AF.desenhar(true); };
  AF.ACOES.tirarTarefa = (el) => { guardar(tarefas().filter((x) => x.id !== el.dataset.id)); AF.desenhar(true); };
  AF.ACOES.limparFeitas = () => { guardar(tarefas().filter((x) => !x.feita)); AF.desenhar(true); };
})(window.AF);
