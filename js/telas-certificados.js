/*
  CERTIFICADOS da Área da Escola (o que antes ficava na Central de Certificados):
  Consultar certificados · Eventos com certificado · Pedidos de correção · Relatório da escola
  A Central continua só com a validação pública do certificado (QR).
*/
(function (AF) {
  'use strict';
  const { D, esc, iniciais, guia, painel, linha, lista, pill, botao, link, acoes, campo } = AF;
  const NOME_FORM = (id) => (D.formacoes.find((f) => f.id === id) || {}).nome || id;
  const todos = () => D.pessoas.map((p) => ({ ...p, escola: D.escola, daqui: true })).concat(D.rede.map((r) => ({ ...r, daqui: false })));
  const pessoaQualquer = (id) => todos().find((x) => x.id === id);
  const corSit = (s) => s === 'Ativo' ? 'pill-ok' : (s === 'Substituído' ? 'pill-waiting' : 'pill-muted');
  const anos = () => [...new Set(D.certificados.map((c) => c.ano))].sort().reverse();
  const hojeBR = () => { const d = new Date(); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear(); };

  // Uma linha por certificado, igual à Central
  function linhaCert(c) {
    const ativo = c.situacao === 'Ativo';
    return AF.certLinha({
      titulo: c.evento, selo: ativo ? '' : c.situacao, escolher: ativo ? c.id : '', caixa: true,
      meta: NOME_FORM(c.formacao) + ' · ' + c.data + ' · ' + c.horas + ' horas',
      botoes: [{ acao: 'teste', txt: 'Ver', extra: ' data-t="abrir"', desligado: !ativo }, { acao: 'teste', txt: 'Baixar', extra: ' data-t="baixar"', desligado: !ativo },
        { acao: 'teste', txt: 'Enviar', extra: ' data-t="email"', desligado: !ativo }, ativo ? { href: '#/corrigir/' + c.id, txt: 'Corrigir' } : { acao: 'teste', txt: 'Corrigir', desligado: true }]
    });
  }
  // Cartão azul da pessoa (abre e fecha), igual à Central
  AF.estado.abertos = AF.estado.abertos || {};
  function cartaoPessoa(pid, certs, aberto, ano) {
    const p = pessoaQualquer(pid);
    const temAtivo = certs.some((c) => c.situacao === 'Ativo');
    return AF.pessoaCert({
      id: pid, nome: p.nome, aberto,
      resumo: p.cargo + ' · ' + certs.length + (certs.length === 1 ? ' certificado' : ' certificados') + (ano ? ' em ' + ano : '') + ' · ' + p.escola,
      acoes: '<a class="af-pc-btn" href="#/servidor/' + p.id + '">Relatório anual</a>' +
        '<button class="af-pc-btn forte" type="button" data-acao="teste" data-t="email"' + (temAtivo ? '' : ' disabled') + '>✉ Enviar por e-mail</button>',
      linhas: certs.map(linhaCert).join('')
    });
  }
  function agrupar(certs, abrirTodos, ano) {
    const ordem = []; const por = {};
    certs.forEach((c) => { if (!por[c.p]) { por[c.p] = []; ordem.push(c.p); } por[c.p].push(c); });
    ordem.sort((a, b) => pessoaQualquer(a).nome.localeCompare(pessoaQualquer(b).nome));
    return ordem.map((pid) => cartaoPessoa(pid, por[pid], abrirTodos || !!AF.estado.abertos[pid], ano)).join('');
  }
  AF.ACOES.abrirPessoaCert = (el) => {
    const card = el.closest('.af-pc'); const aberto = !card.classList.contains('aberto');
    card.classList.toggle('aberto', aberto); el.setAttribute('aria-expanded', aberto);
    card.querySelector('.af-pc-lista').hidden = !aberto; AF.estado.abertos[el.dataset.id] = aberto;
  };

  /* ===== CONSULTAR CERTIFICADOS ===== */
  AF.estado.cert = { termo: '', ano: anos()[0], formacao: '', situacao: 'Ativo' };
  AF.TELAS.certificados = () => {
    const F = AF.estado.cert; const termo = F.termo.trim().toLowerCase();
    const daEscola = D.certificados.filter((c) => D.pessoas.some((p) => p.id === c.p));
    const filtro = (c) => (!F.ano || c.ano === Number(F.ano)) && (!F.formacao || c.formacao === F.formacao) && (!F.situacao || c.situacao === F.situacao);
    const base = termo.length >= 3 ? D.certificados.filter((c) => pessoaQualquer(c.p).nome.toLowerCase().includes(termo)) : daEscola;
    const achados = base.filter(filtro);
    const ativos = daEscola.filter((c) => c.situacao === 'Ativo' && c.ano === Number(F.ano));
    const sel = (id, vals, atual, todos) => '<select id="' + id + '" data-muda="filtroCert">' + (todos ? '<option value="">' + todos + '</option>' : '') + vals.map((v) => '<option value="' + esc(v[0]) + '"' + (String(v[0]) === String(atual) ? ' selected' : '') + '>' + esc(v[1]) + '</option>').join('') + '</select>';
    return {
      titulo: 'Consultar certificados', lugar: 'certificados', caminho: [['Consultar certificados']],
      html: guia('certificados-emitido', 'Aqui estão os certificados da <b>sua escola</b>. Para outro servidor da rede, digite o nome. O CPF nunca aparece.') +
        '<div class="af-numeros">' +
          '<span><b>' + ativos.length + '</b><span>certificados ativos</span></span>' +
          '<span><b>' + new Set(ativos.map((c) => c.p)).size + '</b><span>servidores com certificado</span></span>' +
          '<span><b>' + esc(F.ano) + '</b><span>ano escolhido</span></span>' +
        '</div>' +
        '<section class="panel af-form">' +
          '<label class="af-busca"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/></svg><span class="sr-only">Nome do servidor</span>' +
          '<input id="busca" data-busca-cert type="search" placeholder="Nome do servidor (pelo menos 3 letras)" value="' + esc(F.termo) + '" autocomplete="off"></label>' +
          '<details class="af-filtros"' + (AF.estado.filtrosAbertos ? ' open' : '') + '><summary>Filtros: <b>' + esc(F.ano) + ' · ' + esc(F.formacao ? NOME_FORM(F.formacao) : 'todas as formações') + ' · ' + esc(F.situacao || 'todas as situações') + '</b></summary>' +
          '<div class="af-tres">' + campo('Ano', sel('fAno', anos().map((a) => [a, a]), F.ano)) +
            campo('Formação', sel('fForm', D.formacoes.map((f) => [f.id, f.nome]), F.formacao, 'Todas')) +
            campo('Situação', sel('fSit', [['Ativo', 'Ativo'], ['Substituído', 'Substituído'], ['Cancelado', 'Cancelado']], F.situacao, 'Todas')) + '</div>' +
          acoes(botao('limparCert', 'Limpar os filtros', 'button-ghost')) + '</details>' +
        '</section>' +
        '<div class="af-pc-cabeca"><div><p class="kicker">' + esc(termo.length >= 3 ? 'Resultado da pesquisa' : D.escola) + '</p><h2>' + (termo.length >= 3 ? 'Certificados encontrados' : 'Certificados da escola') + '</h2></div>' +
          '<span>' + achados.length + (achados.length === 1 ? ' certificado' : ' certificados') + ' · toque no nome para abrir</span></div>' +
        (achados.length ? agrupar(achados, termo.length >= 3, F.ano) : guia('sem-resultados', 'Nenhum certificado encontrado. Confira o nome ou mude os filtros.')) +
        '<p class="af-quando">A pessoa participou e não aparece? Veja os <a href="#/eventos">eventos com certificado</a> e o que fazer.</p>'
    };
  };
  AF.MUDANCAS.filtroCert = () => {
    AF.estado.filtrosAbertos = true;
    const F = AF.estado.cert; F.ano = document.getElementById('fAno').value; F.formacao = document.getElementById('fForm').value; F.situacao = document.getElementById('fSit').value; AF.desenhar(true);
  };
  AF.ACOES.limparCert = () => { AF.estado.cert = { termo: '', ano: anos()[0], formacao: '', situacao: 'Ativo' }; AF.desenhar(true); };

  /* Página do servidor: todos os certificados dele */
  AF.TELAS.servidor = (partes) => {
    const p = pessoaQualquer(partes[1]);
    if (!p) return { titulo: 'Servidor', lugar: 'certificados', caminho: [['Consultar certificados', '#/certificados'], ['Servidor']], html: guia('404', 'Não achei esse servidor.') };
    const certs = D.certificados.filter((c) => c.p === p.id).sort((a, b) => b.ano - a.ano);
    return {
      titulo: p.nome.split(' ')[0], lugar: 'certificados', caminho: [['Consultar certificados', '#/certificados'], [p.nome]],
      html: guia('certificados-emitido', 'Todos os certificados de <b>' + esc(p.nome) + '</b>, ano por ano.') +
        (anos().map((a) => { const doAno = certs.filter((c) => c.ano === a); return doAno.length ? '<p class="af-titulo-secao">Certificados de ' + a + '</p>' + cartaoPessoa(p.id, doAno, true, a) : ''; }).join('') ||
          guia('certificados-emitido', 'Nenhum certificado ainda. Sem presença registrada, não há certificado. <a href="#/eventos">Veja os eventos com certificado</a>.'))
    };
  };

  /* Corrigir um certificado que já saiu */
  AF.estado.corrigir = null;
  const MOTIVOS = ['Horas erradas', 'Nome errado', 'Falta um encontro ou evento', 'Outro motivo'];
  AF.TELAS.corrigir = (partes) => {
    const c = D.certificados.find((x) => x.id === partes[1]); const p = c && pessoaQualquer(c.p);
    if (!c) return { titulo: 'Corrigir', lugar: 'pedidos', caminho: [['Pedidos de correção', '#/pedidos'], ['Corrigir']], html: guia('404', 'Não achei esse certificado.') };
    const C = AF.estado.corrigir && AF.estado.corrigir.c === c.id ? AF.estado.corrigir : (AF.estado.corrigir = { c: c.id, motivo: '' });
    return {
      titulo: 'Corrigir certificado', lugar: 'certificados', caminho: [['Consultar certificados', '#/certificados'], [p.nome, '#/servidor/' + p.id], ['Corrigir']],
      html: guia('atencao', 'O pedido vai direto para <b>' + esc(c.responsavel) + '</b>, que fez esta formação, confere e reemite. A resposta aparece em <b>Pedidos de correção</b>.') +
        '<section class="panel"><p class="kicker">' + esc(NOME_FORM(c.formacao)) + '</p><h2 class="af-h2">' + esc(c.evento) + '</h2><p class="af-quando">' + esc(p.nome) + ' · ' + c.horas + ' horas · ' + esc(c.data) + '</p></section>' +
        '<p class="af-rotulo">O que está errado?</p><div class="af-opcoes">' + MOTIVOS.map((m) => '<button type="button" class="af-opcao' + (C.motivo === m ? ' escolhida' : '') + '" data-acao="motivo" data-v="' + esc(m) + '"><b>' + esc(m) + '</b></button>').join('') + '</div>' +
        (C.motivo ? '<section class="panel af-form">' +
          (C.motivo === 'Nome errado' ? campo('Nome correto', '<input type="text" id="cNome" placeholder="Nome completo, com acentos">') : '') +
          (C.motivo === 'Horas erradas' || C.motivo === 'Falta um encontro ou evento' ? campo('Carga horária certa (horas)', '<input type="number" id="cHoras" min="1">') : '') +
          campo('Explique' + (C.motivo === 'Outro motivo' ? '' : ' (se precisar)'), '<textarea id="cDetalhe" rows="3" placeholder="Não escreva CPF aqui."></textarea>') +
          acoes(botao('enviarCorrigir', 'Enviar o pedido'), link('#/servidor/' + p.id, 'Cancelar', 'button-ghost')) + '</section>' : '')
    };
  };
  AF.ACOES.motivo = (el) => { AF.estado.corrigir.motivo = el.dataset.v; AF.desenhar(true); };
  AF.ACOES.enviarCorrigir = () => {
    const c = D.certificados.find((x) => x.id === location.hash.split('/')[2]); const p = pessoaQualquer(c.p); const C = AF.estado.corrigir;
    const v = (id) => (document.getElementById(id) || { value: '' }).value.trim();
    if (C.motivo === 'Nome errado' && !v('cNome')) { AF.aviso('Escreva o nome correto.'); return; }
    if ((C.motivo === 'Horas erradas' || C.motivo === 'Falta um encontro ou evento') && !v('cHoras')) { AF.aviso('Escreva a carga horária certa.'); return; }
    if (C.motivo === 'Outro motivo' && !v('cDetalhe')) { AF.aviso('Explique o que está errado.'); return; }
    D.pedidos.unshift({ id: AF.novoId('m'), tipo: 'corrigir', pessoa: p.nome, certificado: c.evento, motivo: C.motivo, para: c.responsavel, data: hojeBR(), situacao: 'Em andamento', resposta: '', visto: true });
    AF.registrar('pediu correção do certificado de ' + p.nome); AF.estado.corrigir = null;
    AF.aviso('Pedido enviado para ' + c.responsavel + '.'); location.hash = '#/pedidos';
  };

  /* ===== EVENTOS COM CERTIFICADO ===== */
  AF.TELAS.eventos = () => {
    const E = D.eventosCert;
    return {
      titulo: 'Eventos com certificado', lugar: 'eventos', caminho: [['Eventos com certificado']],
      html: guia('pensando', 'A pessoa participou e não recebeu? Antes de pedir, veja aqui se o evento <b>já teve certificado</b> e por que o nome pode não aparecer.') +
        painel('Passo a passo', 'Como verificar um certificado', '<ol class="af-passo-a-passo">' +
          '<li>Veja se o evento está na lista abaixo. Se não estiver, o certificado ainda não saiu.</li>' +
          '<li>Muitos eventos <b>não têm certificado próprio</b>: entram no certificado da Formação em Rede. Procure esse certificado da pessoa.</li>' +
          '<li><a href="#/certificados">Procure a pessoa</a> pelo nome e confira o ano e a formação nos filtros.</li>' +
          '<li>Não apareceu? Faça um <a href="#/pedidos/novo">pedido de "participou e não recebeu"</a>. Ele vai direto para quem fez o evento.</li></ol>') +
        painel('Situação em ' + E.atualizado, 'Certificados já gerados', lista(E.gerados.map((g) => linha('', '', g.nome, esc(g.info), '<span class="af-sub">' + esc(NOME_FORM(g.formacao)) + ' · responsável: ' + esc(g.responsavel) + '</span>')))) +
        painel('Sem certificado próprio', 'Entram no certificado da Formação em Rede', '<p>A participação nestes eventos aparece no verso do certificado da Formação em Rede, com a data e a carga de cada um.</p>' +
          '<ul class="af-construcao">' + E.semProprio.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>') +
        painel('Ainda em andamento', 'Eventos que ainda não têm certificado', '<p>A presença ainda não chegou para gerar o certificado. Ele sai quando a lista for organizada. <b>Não é preciso pedir de novo.</b></p>' +
          lista(E.andamento.map((x) => linha('', '', x.nome, esc(x.quando), pill('pill-waiting', 'Aguardando a lista'))))) +
        painel('Entenda', 'Por que o nome pode não aparecer', '<ul class="af-construcao"><li>O nome ou o cadastro da pessoa está diferente.</li><li>Não há presença registrada: sem presença, não há certificado.</li><li>O evento entra em outro certificado (veja acima).</li><li>A lista do evento ainda não foi organizada.</li></ul>')
    };
  };

  /* ===== PEDIDOS DE CORREÇÃO ===== */
  AF.estado.pedidosFiltro = 'andamento';
  AF.estado.novoPedido = { formacao: '', evento: '' };
  AF.TELAS.pedidos = (partes) => {
    D.pedidos.forEach((m) => { m.visto = true; });
    const f = AF.estado.pedidosFiltro;
    const mostra = D.pedidos.filter((m) => f === 'todos' || (f === 'andamento' ? m.situacao === 'Em andamento' : m.situacao !== 'Em andamento'));
    const chip = (v, t) => '<button class="af-chip" type="button" data-acao="filtroPedidos" data-v="' + v + '" aria-pressed="' + (f === v) + '">' + t + '</button>';
    const N = AF.estado.novoPedido; const evs = D.eventosCert.gerados.filter((g) => !N.formacao || g.formacao === N.formacao);
    const novo = partes[1] === 'novo';
    return {
      titulo: 'Pedidos de correção', lugar: 'pedidos', caminho: novo ? [['Pedidos de correção', '#/pedidos'], ['Participou e não recebeu']] : [['Pedidos de correção']],
      html: guia('comunicado', 'O pedido vai direto para <b>quem fez o evento</b>, que confere e reemite. A resposta e o certificado novo aparecem aqui.') +
        (novo ? '' : painel('Novo pedido', 'O que precisa ser corrigido?',
          '<div class="af-opcoes"><a class="af-opcao" href="#/certificados"><b>Um certificado que já saiu está errado</b><small>Procure a pessoa e toque em Corrigir no certificado.</small></a>' +
          '<a class="af-opcao" href="#/pedidos/novo"><b>A pessoa estava no evento e o certificado não saiu</b><small>Antes, veja os <span>eventos com certificado</span>.</small></a></div>')) +
        (novo ? '<section class="panel af-form">' +
          campo('Formação', '<select id="pForm" data-muda="pedidoForm"><option value="">Escolha…</option>' + D.formacoes.map((x) => '<option value="' + x.id + '"' + (x.id === N.formacao ? ' selected' : '') + '>' + esc(x.nome) + '</option>').join('') + '</select>') +
          campo('Em qual evento?', '<select id="pEvento"><option value="">Escolha…</option>' + evs.map((g) => '<option' + (g.nome === N.evento ? ' selected' : '') + '>' + esc(g.nome) + '</option>').join('') + '</select>', 'Cada evento tem um responsável. Na dúvida, escolha o evento em que a pessoa esteve.') +
          campo('Nome completo da pessoa', '<input type="text" id="pNome" placeholder="Como deve sair no certificado, com acentos">') +
          campo('CPF (se souber)', '<input type="text" id="pCpf" inputmode="numeric" maxlength="14" data-mascara="cpf" autocomplete="off">', 'Ajuda a achar a pessoa no cadastro. Não aparece em nenhuma tela.') +
          campo('Carga horária certa (horas)', '<input type="number" id="pHoras" min="1">') +
          campo('Explique (se precisar)', '<textarea id="pDetalhe" rows="3" placeholder="Não escreva CPF aqui."></textarea>') +
          acoes(botao('enviarNaoRecebi', 'Enviar o pedido'), link('#/pedidos', 'Cancelar', 'button-ghost')) + '</section>' : '') +
        (novo ? '' : painel('Acompanhar', 'Pedidos da escola', '<div class="af-chips">' + chip('andamento', 'Em andamento') + chip('respondidos', 'Respondidos') + chip('todos', 'Todos') + '</div>' +
          lista(mostra.map((m) => '<div class="af-linha"><span><span class="af-nome">' + esc(m.pessoa) + ' — ' + esc(m.certificado) + '</span>' +
            '<span class="af-sub">' + esc(m.motivo) + ' · para ' + esc(m.para) + ' · ' + esc(m.data) + '</span>' +
            (m.resposta ? '<span class="af-sub"><b>Resposta:</b> ' + esc(m.resposta) + '</span>' : '') +
            pill(m.situacao === 'Em andamento' ? 'pill-waiting' : 'pill-ok', m.situacao) + '</span></div>'), '<p class="af-quando">Nenhum pedido aqui.</p>') +
          '<p class="af-quando">Por proteção de dados, o CPF não aparece aqui. Assuntos que precisam de protocolo oficial continuam pelo 1Doc.</p>'))
    };
  };
  AF.ACOES.filtroPedidos = (el) => { AF.estado.pedidosFiltro = el.dataset.v; AF.desenhar(true); };
  AF.MUDANCAS.pedidoForm = (el) => { AF.estado.novoPedido = { formacao: el.value, evento: '' }; const keep = ['pNome', 'pHoras', 'pDetalhe'].map((id) => [id, document.getElementById(id).value]); AF.desenhar(true); keep.forEach(([id, v]) => { document.getElementById(id).value = v; }); };
  AF.ACOES.enviarNaoRecebi = () => {
    const v = (id) => document.getElementById(id).value.trim();
    if (!v('pForm') || !v('pEvento')) { AF.aviso('Escolha a formação e o evento.'); return; }
    if (v('pNome').split(/\s+/).length < 2) { AF.aviso('Escreva o nome completo da pessoa.'); return; }
    const ev = D.eventosCert.gerados.find((g) => g.nome === v('pEvento'));
    document.getElementById('pCpf').value = ''; // o CPF vai só para conferência, não fica na tela
    D.pedidos.unshift({ id: AF.novoId('m'), tipo: 'naoRecebi', pessoa: v('pNome'), certificado: ev.nome, motivo: 'Estava no evento e o certificado não saiu', para: ev.responsavel, data: hojeBR(), situacao: 'Em andamento', resposta: '', visto: true });
    AF.registrar('pediu o certificado de ' + v('pNome') + ' (' + ev.nome + ')'); AF.estado.novoPedido = { formacao: '', evento: '' }; AF.estado.pedidosFiltro = 'andamento';
    AF.aviso('Pedido enviado para ' + ev.responsavel + '.'); location.hash = '#/pedidos';
  };

  /* ===== RELATÓRIO DA ESCOLA ===== */
  AF.estado.soAviso = false;
  AF.TELAS['relatorio-escola'] = () => {
    const ano = anos()[0];
    const encs = D.encontros.filter((e) => e.data.startsWith(String(ano)) && e.data < AF.hoje()).sort((a, b) => a.data.localeCompare(b.data));
    const horasEnc = (e) => { const [a, b] = [e.inicio, e.fim].map((h) => Number(h.slice(0, 2)) + Number(h.slice(3)) / 60); return Math.max(0, b - a); };
    const linhas = D.pessoas.map((p) => {
      const marc = encs.map((e) => e.presentes.some((x) => x.p === p.id));
      const horasLista = encs.reduce((s, e, i) => s + (marc[i] ? horasEnc(e) : 0), 0);
      const cert = D.certificados.find((c) => c.p === p.id && c.formacao === 'centro' && c.situacao === 'Ativo' && c.ano === ano);
      const aviso = cert ? (cert.horas !== horasLista ? 'Horas diferentes da lista' : '') : (horasLista ? 'Tem presença e não tem certificado' : '');
      return { p, marc, horasLista, cert, aviso };
    });
    const mostrar = AF.estado.soAviso ? linhas.filter((l) => l.aviso) : linhas;
    const doAno = D.certificados.filter((c) => c.ano === ano && c.situacao === 'Ativo' && D.pessoas.some((p) => p.id === c.p));
    return {
      titulo: 'Relatório da escola', lugar: 'relatorio', caminho: [['Relatório da escola']],
      html: guia('relatorios', 'Confira os certificados de quem está na escola: <b>a lista da escola ao lado do certificado que saiu</b>, e os demais certificados de cada pessoa. Dá para imprimir ou salvar em PDF.') +
        acoes(botao('imprimir', 'Imprimir ou salvar em PDF')) +
        '<div class="af-numeros">' +
          '<span><b>' + doAno.length + '</b><span>certificados de ' + ano + '</span></span>' +
          '<span><b>' + D.pessoas.length + '</b><span>servidores na escola</span></span>' +
          '<span><b>' + linhas.filter((l) => l.aviso).length + '</b><span>com aviso</span></span>' +
        '</div>' +
        '<div class="af-chips"><button class="af-chip" type="button" data-acao="soAviso" aria-pressed="' + !AF.estado.soAviso + '">Todos</button><button class="af-chip" type="button" data-acao="soAviso" aria-pressed="' + AF.estado.soAviso + '">Só quem tem aviso</button></div>' +
        painel(D.regras.formacaoEscola.nome, 'Lista da escola × certificado',
          '<p class="af-quando">Cada encontro mostra o que está marcado na presença (✓ participou, – não marcado). As horas do certificado vêm dessa lista.</p>' +
          '<div class="af-tabela-rolar"><table class="af-tabela"><thead><tr><th>Servidor</th>' + encs.map((e) => '<th title="' + esc(e.titulo) + '">' + esc(AF.dataBR(e.data).slice(0, 5)) + '</th>').join('') + '<th>Lista</th><th>Certificado</th></tr></thead><tbody>' +
          mostrar.map((l) => '<tr' + (l.aviso ? ' class="af-com-aviso"' : '') + '><td><b>' + esc(l.p.nome) + '</b>' + (l.aviso ? '<br><small>' + esc(l.aviso) + '</small>' : '') + '</td>' +
            l.marc.map((m) => '<td class="af-c">' + (m ? '✓' : '–') + '</td>').join('') + '<td class="af-c">' + l.horasLista + ' h</td><td class="af-c">' + (l.cert ? l.cert.horas + ' h' : '—') + '</td></tr>').join('') +
          '</tbody></table></div>') +
        painel('Por pessoa', 'Todos os certificados de ' + ano, lista(D.pessoas.map((p) => { const cs = doAno.filter((c) => c.p === p.id);
          return linha('#/servidor/' + p.id, iniciais(p.nome), p.nome, cs.length ? cs.map((c) => esc(c.evento) + ' (' + c.horas + ' h)').join(' · ') : 'Nenhum certificado em ' + ano); }))) +
        painel('Entenda', 'Por que a carga horária pode parecer errada', '<ul class="af-construcao">' +
          '<li><b>' + esc(D.regras.formacaoEscola.nome) + ':</b> as horas saem da presença registrada pela escola. Encontro sem presença marcada não conta.</li>' +
          '<li><b>Formação em Rede:</b> as horas são a soma dos eventos em que a pessoa registrou presença.</li>' +
          '<li><b>Palestras e seminários:</b> cada um tem o seu próprio certificado e não soma no da escola.</li>' +
          '<li>Certificado que não aparece pode estar com o nome diferente do cadastro.</li></ul>' +
          '<p>Quem pede a correção é a <b>coordenação da escola</b>. Certificado que saiu errado: <a href="#/certificados">procure a pessoa</a> e toque em Corrigir. Participou e não recebeu: <a href="#/pedidos/novo">faça o pedido</a>.</p>') +
        '<p class="af-quando">O relatório é feito na hora, com os dados atuais. Por proteção de dados, o CPF não aparece.</p>'
    };
  };
  AF.ACOES.soAviso = () => { AF.estado.soAviso = !AF.estado.soAviso; AF.desenhar(true); };
  AF.ACOES.imprimir = () => window.print();
})(window.AF);
