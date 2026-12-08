/*
  CERTIFICADOS da Área da Escola (o que antes ficava na Central de Certificados):
  Consultar certificados · Eventos com certificado · Pedidos de correção · Relatório da escola
  A Central continua só com a validação pública do certificado (QR).
*/
(function (AF) {
  'use strict';
  const { D, esc, iniciais, guia, painel, linha, lista, pill, botao, link, acoes, campo } = AF;
  // Título de exibição do seminário emitido com a antiga etiqueta da aba.
  const tituloCertificado = (nome) => /^cert[ _]+semalfa[ _]+2026$/i.test(String(nome || '').trim())
    ? 'Seminário AlfabetizaMT' : nome;
  const NOME_FORM = (id) => (D.formacoes.find((f) => f.id === id) || {}).nome || id;
  // Formação cujo certificado junta vários eventos no verso (ex.: Etapa I): na correção, pede em qual evento foi.
  const PARTES = (id) => (D.formacoes.find((f) => f.id === id) || {}).partes || [];
  const selParte = (id, form) => AF.varios(id, 'Em qual evento (ou quais eventos) da ' + NOME_FORM(form) + '?', PARTES(form), [],
    'O verso do certificado descreve cada participação. Escolhendo os eventos certos, o certificado sai corrigido no lugar certo.');
  // Lista de "qual encontro": a do certificado (Etapa I, Etapa II da escola, ProLEEI) ou a da formação
  const PARTES_CERT = (c) => (D.partes && c.partes && (D.partes[c.partes] || []).length ? D.partes[c.partes] : PARTES(c.formacao));
  const campoParte = (c, rotulo, ajuda) => {
    const lista = PARTES_CERT(c);
    return lista.length
      ? AF.varios('cParte', rotulo, lista, [], ajuda)
      : campo(rotulo, '<input type="text" id="cParte" maxlength="300" placeholder="Nome do encontro ou evento e a data (se forem vários, separe por ;)">', ajuda);
  };
  /* Aviso em vermelho: certificados que a SEMEC não emite */
  AF.avisoExternos = (curto) => {
    const lista = D.externos || [];
    return '<section class="af-aviso-vermelho" role="note"><p class="kicker">Atenção</p><h2>Certificados que não são emitidos pela SEMEC</h2>' +
      '<p>Cursos e eventos de <b>outras instituições</b> (SEDUC-MT, MEC/AVAMEC, universidades, SEBRAE e outras) têm o certificado emitido por quem promoveu. ' +
      'A SEMEC não gera, não corrige e não reemite esses certificados: procure a instituição.</p>' +
      '<p><b>Seminário de Educação Especial Inclusiva (30/04/2026):</b> conforme o Art. 5º da Errata à Instrução Normativa nº 004/2026/SEMEC (04/12/2026), as presenças registradas no período vespertino são válidas para os dois períodos, contando uma carga horária única para a contagem de pontos. O certificado da tarde, emitido pela SEMEC, vale pelo seminário inteiro.</p>' +
      (lista.length && !curto ? '<ul>' + lista.map((x) => '<li><b>' + esc(x.evento) + '</b> — emitido por ' + esc(x.quem) + (x.como ? '. ' + esc(x.como) : '') + '</li>').join('') + '</ul>' : '') +
      (curto ? '<p><a href="#/eventos">Ver a lista</a></p>' : '') + '</section>';
  };
  /* Quem da escola esteve num evento de outra instituição (ex.: SEBRAE 30/04 manhã) e para qual e-mail foi o certificado */
  const EXT = () => D.externosPessoas || [];
  const extDe = (pid) => EXT().filter((x) => x.p === pid);
  const linhaExt = (x, comNome) => '<li data-busca="' + esc(((pessoaQualquer(x.p) || {}).nome || '').toLowerCase()) + '">' +
    (comNome ? '<b>' + esc((pessoaQualquer(x.p) || {}).nome || '') + '</b> — ' : '<b>' + esc(x.evento) + '</b> — ') +
    'certificado emitido pelo <b>' + esc(x.quem) + '</b>' + (x.email ? ' e enviado para <b>' + esc(x.email) + '</b> (o e-mail usado na inscrição)' : '') + '.</li>';
  AF.blocoExternosPessoa = (pid) => {
    const l = extDe(pid);
    return l.length ? '<section class="af-aviso-vermelho" role="note"><p class="kicker">Certificado de outra instituição</p>' +
      '<ul>' + l.map((x) => linhaExt(x, false)).join('') + '</ul>' +
      '<p>A SEMEC não emite nem reenvia esse certificado. Peça para a pessoa procurar no e-mail (inclusive no spam e em "Promoções"). Se não achar, ela deve falar com o ' + esc(l[0].quem) + '.</p></section>' : '';
  };
  const blocoExternosEscola = () => {
    const ev = [...new Set(EXT().map((x) => x.evento))];
    return ev.map((nome) => {
      const l = EXT().filter((x) => x.evento === nome && pessoaQualquer(x.p))
        .sort((a, b) => pessoaQualquer(a.p).nome.localeCompare(pessoaQualquer(b.p).nome));
      return painel('Quem da escola esteve lá', esc(nome) + ' · ' + l.length + (l.length === 1 ? ' pessoa' : ' pessoas'),
        '<p>Presença pelo check-in na inscrição do ' + esc(l[0] ? l[0].quem : '') + '. O certificado foi enviado pelo ' + esc(l[0] ? l[0].quem : '') +
        ' para o e-mail que cada pessoa usou na inscrição. <b>A SEMEC não emite nem reenvia.</b></p>' +
        '<label class="af-busca"><span class="sr-only">Procurar nome</span><input type="search" data-filtra="ext_' + AF_slug(nome) + '" placeholder="Procurar pelo nome" autocomplete="off"></label>' +
        '<ul class="af-construcao" id="ext_' + AF_slug(nome) + '">' + l.map((x) => linhaExt(x, true)).join('') + '</ul>');
    }).join('');
  };
  const AF_slug = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').slice(0, 40);
  const todos = () => D.pessoas.map((p) => ({ ...p, escola: D.escola, daqui: true })).concat(D.rede.map((r) => ({ ...r, daqui: false })));
  const pessoaQualquer = (id) => todos().find((x) => x.id === id);
  const corSit = (s) => s === 'Ativo' ? 'pill-ok' : (s === 'Substituído' ? 'pill-waiting' : 'pill-muted');
  const anos = () => [...new Set(D.certificados.map((c) => c.ano))].sort().reverse();
  const hojeBR = () => { const d = new Date(); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear(); };

  AF.estado.marcados = AF.estado.marcados || {}; // caixinhas marcadas para mandar por e-mail
  // Uma linha por certificado, igual à Central
  function linhaCert(c) {
    const ativo = c.situacao === 'Ativo';
    return AF.certLinha({
      titulo: tituloCertificado(c.evento), selo: ativo ? '' : c.situacao, escolher: ativo ? c.id : '', caixa: true, marcado: !!AF.estado.marcados[c.id],
      meta: NOME_FORM(c.formacao) + ' · ' + c.data + ' · ' + c.horas + ' horas',
      botoes: [{ acao: 'teste', txt: 'Ver', extra: ' data-t="abrir" data-id="' + esc(c.id) + '"', desligado: !ativo }, { acao: 'teste', txt: 'Baixar', extra: ' data-t="baixar" data-id="' + esc(c.id) + '"', desligado: !ativo },
        ativo ? { href: '#/enviar/' + c.p + '/' + c.id, txt: 'Enviar' } : { acao: 'teste', txt: 'Enviar', desligado: true }, ativo ? { href: '#/corrigir/' + c.id, txt: 'Corrigir' } : { acao: 'teste', txt: 'Corrigir', desligado: true }]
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
      acoes: '<button class="af-pc-btn" type="button" data-acao="relatorioAnual" data-id="' + p.id + '" data-ano="' + esc(ano || anos()[0]) + '">Relatório anual ' + esc(ano || anos()[0]) + '</button>' +
        (temAtivo ? '<a class="af-pc-btn forte" href="#/enviar/' + p.id + '">✉ Enviar por e-mail</a>' : '<button class="af-pc-btn forte" type="button" disabled>✉ Enviar por e-mail</button>'),
      linhas: certs.map(linhaCert).join('')
    });
  }
  function agrupar(certs, abrirTodos, ano) {
    const ordem = []; const por = {};
    certs.forEach((c) => { if (!por[c.p]) { por[c.p] = []; ordem.push(c.p); } por[c.p].push(c); });
    ordem.sort((a, b) => pessoaQualquer(a).nome.localeCompare(pessoaQualquer(b).nome));
    return ordem.map((pid) => cartaoPessoa(pid, por[pid], abrirTodos || !!AF.estado.abertos[pid], ano)).join('');
  }
  /* Relatório anual do servidor (igual ao da Central): abre pronto para imprimir ou salvar em PDF */
  AF.ACOES.relatorioAnual = (el) => {
    const p = pessoaQualquer(el.dataset.id); const ano = Number(el.dataset.ano);
    const certs = D.certificados.filter((c) => c.p === p.id && c.ano === ano);
    if (!certs.length) { AF.aviso('Nenhum certificado em ' + ano + '.'); return; }
    const jan = window.open('', '_blank');
    if (!jan) { AF.aviso('O navegador bloqueou a nova janela. Permita janelas para este site e tente de novo.'); return; }
    const e = (t) => esc(t);
    const brasao = new URL(AF.PORTAL + 'assets/marca/emblema-portal-semec.webp', location.href).href;
    const agora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeStyle: 'short' }).format(new Date());
    const blocos = D.formacoes.map((f, i) => {
      const lin = certs.filter((c) => c.formacao === f.id);
      return '<section class="stage"><h2>' + (i + 1) + '. ' + e(f.nome) + '</h2>' + (lin.length
        ? '<table><thead><tr><th>Formação ou evento</th><th>Unidade vinculada</th><th>Carga horária</th><th>Situação do registro</th><th>Código do certificado</th></tr></thead><tbody>' +
          lin.map((c) => '<tr><td>' + e(tituloCertificado(c.evento)) + '</td><td>' + e(p.escola) + '</td><td>' + c.horas + ' horas</td><td>' + e(c.situacao) + '</td><td>' + (AF.modoTeste === false ? e(c.id) : 'TESTE-' + e(c.id.toUpperCase())) + '</td></tr>').join('') + '</tbody></table>'
        : '<p class="empty-stage">Nenhuma participação disponível nesta formação até a data de emissão.</p>') + '</section>';
    }).join('');
    jan.document.open();
    jan.document.write('<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Relatório de participação ' + ano + ' - ' + e(p.nome) + '</title><style>' +
      '@page{size:A4;margin:14mm}body{font:12.5px/1.45 Arial,sans-serif;color:#09224d;margin:0;padding:28px;background:#fff}main{max-width:190mm;margin:0 auto}' +
      'header{display:flex;align-items:center;gap:18px;border-bottom:3px solid #062a5a;padding-bottom:16px;margin-bottom:18px}.portal-logo{width:92px;height:92px;object-fit:contain;flex:0 0 auto}' +
      '.brand p{margin:2px 0}.brand-name{color:#062a5a;font-size:15px;font-weight:800}h1{font-size:19px;line-height:1.25;margin:8px 0 0;text-transform:uppercase}h2{font-size:16px;margin:0 0 10px}p{margin:4px 0}.meta{color:#58708d}' +
      '.identification{display:grid;grid-template-columns:1fr 1fr;gap:6px 18px;padding:13px 15px;border:1px solid #c8d9ec;border-radius:7px;background:#f8fbff;margin-bottom:18px}.identification p{margin:0}.wide{grid-column:1/-1}' +
      '.stage{break-inside:avoid;margin-top:18px}.stage h2{padding:8px 10px;border-left:4px solid #e2a61a;background:#eef6ff;color:#062a5a}table{width:100%;border-collapse:collapse;margin-top:9px}' +
      'th,td{border:1px solid #c8d9ec;padding:8px;text-align:left;vertical-align:top}th{background:#eaf4ff}.empty-stage{padding:10px;border:1px dashed #c8d9ec;color:#58708d}' +
      '.official-note,.auth-block{margin-top:18px;padding:14px;border:1px solid #c8d9ec;border-radius:7px;background:#f8fbff;color:#294b70;text-align:justify;break-inside:avoid}.auth-block{border-left:4px solid #062a5a;background:#fff}' +
      '.official-note h2,.auth-block h2{text-align:left;color:#062a5a}.source{font-size:11.5px;color:#58708d}.actions{margin:24px 0;text-align:center}.actions button{background:#062a5a;color:#fff;border:0;border-radius:6px;padding:10px 16px;font-weight:700;cursor:pointer}' +
      '.teste{margin:0 0 14px;padding:8px 12px;border:1px dashed #d8a938;background:#fffbef;border-radius:6px}.document-footer{margin-top:16px;padding-top:10px;border-top:1px solid #c8d9ec;color:#58708d;font-size:11px;text-align:center}' +
      '@media(max-width:700px){body{padding:18px}.identification{grid-template-columns:1fr}.wide{grid-column:auto}.portal-logo{width:72px;height:72px}}@media print{body{padding:0}.actions,.teste{display:none}}' +
      '</style></head><body><main>' +
      (AF.modoTeste === false ? '' : '<p class="teste">Versão de teste: dados de exemplo.</p>') +
      '<header><img class="portal-logo" src="' + brasao + '" alt="Brasão do Portal SEMEC"><div class="brand"><p class="brand-name">Portal SEMEC — Área da Escola</p>' +
      '<p class="meta">Prefeitura Municipal de Tangará da Serra — MT</p><p class="meta">Secretaria Municipal de Educação — SEMEC</p><p class="meta">Departamento Pedagógico</p>' +
      '<h1>Relatório Individual de Participação e Certificação</h1></div></header>' +
      '<section class="identification"><p>Nome completo: ' + e(p.nome) + '</p><p>Cargo: ' + e(p.cargo) + '</p><p>Ano de referência: ' + ano + '</p><p>Participações disponíveis: ' + certs.length + '</p>' +
      '<p class="wide">Unidade(s) vinculada(s) aos registros: ' + e(p.escola) + '</p><p class="wide meta">Data e hora de emissão: ' + e(agora) + '</p></section>' +
      blocos +
      '<div class="actions"><button type="button" onclick="window.print()">Imprimir ou salvar em PDF</button></div>' +
      '<section class="official-note"><h2>Informações sobre o documento</h2><p>Documento oficial de consulta emitido pela Área da Escola do Portal SEMEC, elaborado com base nos registros institucionais disponíveis na data de sua emissão. ' +
      'As informações apresentadas refletem os dados de eventos e formações, participação, presença e certificação mantidos pela Secretaria Municipal de Educação de Tangará da Serra — MT. ' +
      'Caso sejam identificadas divergências, omissões ou possíveis erros, a coordenação da escola deve fazer o pedido em Pedidos de correção, na Área da Escola, com identificação do servidor, do evento ou formação e descrição objetiva da inconsistência.</p>' +
      '<p class="source">Fonte das informações: dados consolidados a partir das bases institucionais de registro de eventos e formações, participação, presença e certificação mantidas pela Secretaria Municipal de Educação de Tangará da Serra — MT.</p>' +
      '<p class="source">Novos registros serão incorporados ao relatório à medida que forem disponibilizados. Este relatório não substitui os certificados individuais.</p></section>' +
      '<section class="auth-block"><h2>Autenticidade do documento</h2><p><b>Unidade institucional autenticada:</b> ' + e(D.escola) + ', por ' + e(AF.usuario.nome) + '.</p>' +
      '<p>Documento emitido eletronicamente pela Área da Escola do Portal SEMEC, mediante acesso confirmado por código enviado ao e-mail institucional da unidade. Dispensa assinatura manuscrita.</p>' +
      '<p>Cada participação relacionada corresponde a um certificado individual com código próprio, que pode ser conferido pelo QR Code impresso no certificado, na página pública de validação do Portal SEMEC.</p>' +
      '<p>Responsável pelos registros: Secretaria Municipal de Educação de Tangará da Serra — MT, Departamento Pedagógico.</p></section>' +
      '<p class="document-footer">Documento gerado eletronicamente pela Área da Escola do Portal SEMEC.</p></main></body></html>');
    jan.document.close();
    AF.registrar('abriu o relatório anual de ' + p.nome);
  };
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
      html: guia('certificados-emitido', 'Aqui estão os certificados da <b>sua escola</b>. Para qualquer servidor da rede (de outra escola, ou que mudou de escola), digite <b>nome e sobrenome</b>: dá para ver, baixar, mandar por e-mail e pedir correção. O CPF nunca aparece.') +
        '<div class="af-numeros">' +
          '<span><b>' + ativos.length + '</b><span>certificados ativos</span></span>' +
          '<span><b>' + new Set(ativos.map((c) => c.p)).size + '</b><span>servidores com certificado</span></span>' +
          '<span><b>' + esc(F.ano) + '</b><span>ano escolhido</span></span>' +
        '</div>' +
        '<section class="panel af-form">' +
          '<label class="af-busca"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/></svg><span class="sr-only">Nome do servidor</span>' +
          '<input id="busca" data-busca-cert type="search" placeholder="Nome e sobrenome (procura na rede toda)" value="' + esc(F.termo) + '" autocomplete="off"></label>' +
          (termo.length >= 3 && termo.split(/\s+/).filter((x) => x.length >= 2).length < 2
            ? '<p class="af-quando">Com <b>nome e sobrenome</b> a pesquisa vai na <b>rede toda</b> (servidor de outra escola, quem mudou de escola).</p>' : '') +
          '<details class="af-filtros"' + (AF.estado.filtrosAbertos ? ' open' : '') + '><summary>Filtros: <b>' + esc(F.ano) + ' · ' + esc(F.formacao ? NOME_FORM(F.formacao) : 'todas as formações') + ' · ' + esc(F.situacao || 'todas as situações') + '</b></summary>' +
          '<div class="af-tres">' + campo('Ano', sel('fAno', anos().map((a) => [a, a]), F.ano)) +
            campo('Formação', sel('fForm', D.formacoes.map((f) => [f.id, f.nome]), F.formacao, 'Todas')) +
            campo('Situação', sel('fSit', [['Ativo', 'Ativo'], ['Substituído', 'Substituído'], ['Cancelado', 'Cancelado']], F.situacao, 'Todas')) + '</div>' +
          acoes(botao('limparCert', 'Limpar os filtros', 'button-ghost')) + '</details>' +
        '</section>' +
        '<div class="af-pc-cabeca"><div><p class="kicker">' + esc(termo.length >= 3 ? 'Resultado da pesquisa' : D.escola) + '</p><h2>' + (termo.length >= 3 ? 'Certificados encontrados' : 'Certificados da escola') + '</h2></div>' +
          '<span>' + achados.length + (achados.length === 1 ? ' certificado' : ' certificados') + ' · toque no nome para abrir</span></div>' +
        (achados.length ? agrupar(achados, termo.length >= 3, F.ano) : guia('sem-resultados', 'Nenhum certificado encontrado. Confira o nome ou mude os filtros.')) +
        (termo.length >= 3 ? (() => {
          const l = EXT().filter((x) => (pessoaQualquer(x.p) || { nome: '' }).nome.toLowerCase().includes(termo));
          return l.length ? '<section class="af-aviso-vermelho" role="note"><p class="kicker">Certificado de outra instituição</p><h2>Também esteve em evento que a SEMEC não certifica</h2>' +
            '<ul>' + l.map((x) => linhaExt(x, true).replace('</b> — ', '</b> — ' + esc(x.evento) + ': ')).join('') + '</ul>' +
            '<p>Peça para a pessoa procurar no e-mail (inclusive no spam). A SEMEC não reenvia.</p></section>' : '';
        })() : '') +
        '<p class="af-quando">A pessoa participou e não aparece? Veja os <a href="#/eventos">eventos com certificado</a> e o que fazer.</p>' +
        AF.avisoExternos(true)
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
        AF.blocoExternosPessoa(p.id) +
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
        '<section class="panel"><p class="kicker">' + esc(NOME_FORM(c.formacao)) + '</p><h2 class="af-h2">' + esc(tituloCertificado(c.evento)) + '</h2><p class="af-quando">' + esc(p.nome) + ' · ' + c.horas + ' horas · ' + esc(c.data) + '</p></section>' +
        '<p class="af-rotulo">O que está errado?</p><div class="af-opcoes">' + MOTIVOS.map((m) => '<button type="button" class="af-opcao' + (C.motivo === m ? ' escolhida' : '') + '" data-acao="motivo" data-v="' + esc(m) + '"><b>' + esc(m) + '</b></button>').join('') + '</div>' +
        (C.motivo ? '<section class="panel af-form">' +
          (C.motivo === 'Nome errado' ? campo('Nome correto', '<input type="text" id="cNome" placeholder="Nome completo, com acentos">') : '') +
          (C.motivo === 'Falta um encontro ou evento' ? campoParte(c, 'Qual encontro ou evento está faltando? (pode ser mais de um)', 'Assim quem fez a formação já inclui o encontro certo no verso do certificado.')
            : (C.motivo === 'Horas erradas' && c.partes === 'etapa1' ? campoParte(c, 'Em qual evento da Etapa I está o erro? (pode ser mais de um)', 'O pedido vai para a ilha que fez esse evento.') : '')) +
          (C.motivo === 'Horas erradas' ? campo('Carga horária certa (horas)', '<input type="number" id="cHoras" min="1">') : '') +
          campo('Explique' + (C.motivo === 'Outro motivo' ? '' : ' (se precisar)'), '<textarea id="cDetalhe" rows="3" placeholder="Não escreva CPF aqui."></textarea>') +
          acoes(botao('enviarCorrigir', 'Enviar o pedido'), link('#/servidor/' + p.id, 'Cancelar', 'button-ghost')) + '</section>' : '')
    };
  };
  AF.ACOES.motivo = (el) => { AF.estado.corrigir.motivo = el.dataset.v; AF.desenhar(true); };
  AF.ACOES.enviarCorrigir = () => {
    const c = D.certificados.find((x) => x.id === location.hash.split('/')[2]); const p = pessoaQualquer(c.p); const C = AF.estado.corrigir;
    const v = (id) => (document.getElementById(id) || { value: '' }).value.trim();
    if (C.motivo === 'Nome errado' && !v('cNome')) { AF.aviso('Escreva o nome correto.'); return; }
    if (C.motivo === 'Horas erradas' && !v('cHoras')) { AF.aviso('Escreva a carga horária certa.'); return; }
    if (C.motivo === 'Outro motivo' && !v('cDetalhe')) { AF.aviso('Explique o que está errado.'); return; }
    const parte = (AF.lerVarios('cParte') || []).join('; ');
    if (C.motivo === 'Falta um encontro ou evento' && !parte) { AF.aviso('Diga qual encontro ou evento está faltando.'); return; }
    if (C.motivo === 'Horas erradas' && c.partes === 'etapa1' && !parte) { AF.aviso('Escolha em qual evento foi.'); return; }
    D.pedidos.unshift({ id: AF.novoId('m'), tipo: 'corrigir', pessoa: p.nome, certificado: c.evento + (parte ? ' (' + parte + ')' : ''), motivo: C.motivo, para: c.responsavel, data: hojeBR(), situacao: 'Em andamento', resposta: '', visto: true });
    AF.registrar('pediu correção do certificado de ' + p.nome); AF.estado.corrigir = null;
    AF.aviso('Pedido enviado para ' + c.responsavel + '.'); location.hash = '#/pedidos';
  };

  /* ===== ENVIAR POR E-MAIL (mesmo método da Central) =====
     Escolhe os certificados (os marcados ou todos), digita o e-mail do servidor, confirma e envia.
     Dá para deixar o e-mail guardado para a próxima vez: fica no cadastro do servidor e aparece escondido. */
  const esconder = (em) => { const [u, d] = String(em).split('@'); return (u || '').slice(0, 2) + '•••••@' + (d || ''); };
  const emailOk = (em) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em);
  AF.estado.envio = null;
  AF.TELAS.enviar = (partes) => {
    const p = pessoaQualquer(partes[1]);
    if (!p) return { titulo: 'Enviar por e-mail', lugar: 'certificados', caminho: [['Consultar certificados', '#/certificados'], ['Enviar por e-mail']], html: guia('404', 'Não achei esse servidor.') };
    const certs = D.certificados.filter((c) => c.p === p.id && c.situacao === 'Ativo').sort((a, b) => b.ano - a.ano);
    if (!AF.estado.envio || AF.estado.envio.p !== p.id) {
      // começa com: o certificado do botão Enviar, ou os que estavam marcados, ou nenhum
      const ini = partes[2] ? [partes[2]] : certs.filter((c) => AF.estado.marcados[c.id]).map((c) => c.id);
      AF.estado.envio = { p: p.id, sel: ini, usarSalvo: !!D.emailsSalvos[p.id] };
    }
    const E = AF.estado.envio; const salvo = D.emailsSalvos[p.id];
    return {
      titulo: 'Enviar por e-mail', lugar: 'certificados', caminho: [['Consultar certificados', '#/certificados'], [p.nome, '#/servidor/' + p.id], ['Enviar por e-mail']],
      html: guia('comunicado', 'Vou mandar os certificados de <b>' + esc(p.nome) + '</b> para o e-mail que você indicar. <b>1.</b> Marque os certificados. <b>2.</b> Confira o e-mail. <b>3.</b> Envie.') +
        painel('1. Certificados', 'Quais certificados?', '<p class="af-quando">Marque os que vão no e-mail. Ou use o botão <b>Enviar todos</b> lá embaixo.</p>' +
          certs.map((c) => AF.certLinha({ titulo: tituloCertificado(c.evento), meta: NOME_FORM(c.formacao) + ' · ' + c.data + ' · ' + c.horas + ' horas', escolher: c.id, marcado: E.sel.includes(c.id) })).join(''),
          E.sel.length + ' de ' + certs.length + ' marcados') +
        painel('2. E-mail', 'Para qual e-mail?',
          (salvo ? '<div class="af-opcoes">' +
              '<button type="button" class="af-opcao' + (E.usarSalvo ? ' escolhida' : '') + '" data-acao="emailSalvo" data-v="1"><b>Usar o e-mail guardado</b><small>' + esc(esconder(salvo)) + '</small></button>' +
              '<button type="button" class="af-opcao' + (E.usarSalvo ? '' : ' escolhida') + '" data-acao="emailSalvo" data-v="0"><b>Digitar outro e-mail</b><small>O guardado continua guardado, a menos que você troque.</small></button></div>' : '') +
          (!salvo || !E.usarSalvo ? '<div class="af-form">' +
              campo('E-mail do servidor', '<input type="email" id="eEmail" autocomplete="off" inputmode="email" placeholder="nome@exemplo.com">', 'Confira letra por letra antes de enviar.') +
              '<label class="check"><input type="checkbox" id="eGuardar"><span>Guardar este e-mail para a próxima vez' + (salvo ? ' (troca o que estava guardado)' : '') + '</span></label></div>' : '') +
          '<label class="check"><input type="checkbox" id="eConfirmo"><span>Confirmo que este e-mail é de <b>' + esc(p.nome) + '</b>.</span></label>') +
        painel('3. Enviar', 'Pronto para enviar?', acoes(
          botao('enviarEmail', 'Enviar os marcados (' + E.sel.length + ')', 'button-primary', ' data-modo="marcados"' + (E.sel.length ? '' : ' disabled')),
          botao('enviarEmail', 'Enviar todos (' + certs.length + ')', 'button-ghost', ' data-modo="todos"'),
          link('#/servidor/' + p.id, 'Cancelar', 'button-ghost')) +
          '<p class="af-quando">O e-mail sai do Portal SEMEC, com o link de cada certificado. O CPF não vai no e-mail.</p>')
    };
  };
  AF.ACOES.emailSalvo = (el) => { AF.estado.envio.usarSalvo = el.dataset.v === '1'; AF.desenhar(true); };
  AF.MUDANCAS.escolherCert = (el) => {
    const id = el.dataset.escolherCert;
    if (location.hash.startsWith('#/enviar/') && AF.estado.envio) {
      const s = AF.estado.envio.sel; const i = s.indexOf(id);
      if (el.checked && i < 0) s.push(id); if (!el.checked && i >= 0) s.splice(i, 1);
      AF.desenhar(true); return;
    }
    if (el.checked) AF.estado.marcados[id] = true; else delete AF.estado.marcados[id];
  };
  AF.ACOES.enviarEmail = (el) => {
    const E = AF.estado.envio; const p = pessoaQualquer(E.p);
    const ids = el.dataset.modo === 'todos' ? D.certificados.filter((c) => c.p === p.id && c.situacao === 'Ativo').map((c) => c.id) : E.sel;
    if (!ids.length) { AF.aviso('Marque pelo menos um certificado.'); return; }
    const campoEm = document.getElementById('eEmail');
    const email = campoEm ? campoEm.value.trim() : D.emailsSalvos[p.id];
    if (!emailOk(email)) { AF.aviso('Confira o e-mail: parece incompleto.'); if (campoEm) campoEm.focus(); return; }
    if (!document.getElementById('eConfirmo').checked) { AF.aviso('Marque a confirmação de que o e-mail é do servidor.'); return; }
    const guardar = document.getElementById('eGuardar');
    if (guardar && guardar.checked) D.emailsSalvos[p.id] = email;
    ids.forEach((id) => { delete AF.estado.marcados[id]; });
    AF.registrar('enviou ' + ids.length + (ids.length === 1 ? ' certificado' : ' certificados') + ' de ' + p.nome + ' por e-mail');
    AF.estado.envio = null;
    AF.aviso('No teste o e-mail não sai. De verdade: ' + ids.length + (ids.length === 1 ? ' certificado enviado' : ' certificados enviados') + ' para ' + esconder(email) + '.');
    location.hash = '#/servidor/' + p.id;
  };

  /* ===== EVENTOS COM CERTIFICADO ===== */
  AF.TELAS.eventos = () => {
    const E = D.eventosCert;
    return {
      titulo: 'Eventos com certificado', lugar: 'eventos', caminho: [['Eventos com certificado']],
      html: guia('pensando', 'A pessoa participou e não recebeu? Antes de pedir, veja aqui se o evento <b>já teve certificado</b> e por que o nome pode não aparecer.') +
        AF.avisoExternos() + blocoExternosEscola() +
        painel('Passo a passo', 'Como verificar um certificado', '<ol class="af-passo-a-passo">' +
          '<li>Veja se o evento está na lista abaixo. Se não estiver, o certificado ainda não saiu.</li>' +
          '<li>Muitos eventos <b>não têm certificado próprio</b>: entram no certificado da Formação em Rede. Procure esse certificado da pessoa.</li>' +
          '<li><a href="#/certificados">Procure a pessoa</a> pelo nome e confira o ano e a formação nos filtros.</li>' +
          '<li>Não apareceu? Faça um <a href="#/pedidos/novo">pedido de "participou e não recebeu"</a> ou, para várias pessoas com a lista assinada, uma <a href="#/conferencia">conferência de presença</a>. Vai direto para quem fez o evento.</li></ol>') +
        painel('Situação em ' + E.atualizado, 'Certificados já gerados', lista(E.gerados.map((g) => linha('', '', tituloCertificado(g.nome), esc(g.info), '<span class="af-sub">' + esc(NOME_FORM(g.formacao)) + ' · responsável: ' + esc(g.responsavel) + '</span>')))) +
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
    const N = AF.estado.novoPedido; const evs = (D.eventosCert.pedido || D.eventosCert.gerados).filter((g) => !N.formacao || g.formacao === N.formacao);
    const novo = partes[1] === 'novo';
    return {
      titulo: 'Pedidos de correção', lugar: 'pedidos', caminho: novo ? [['Pedidos de correção', '#/pedidos'], ['Participou e não recebeu']] : [['Pedidos de correção']],
      html: guia('comunicado', 'O pedido vai direto para <b>quem fez o evento</b>, que confere e reemite. A resposta e o certificado novo aparecem aqui.') +
        (novo ? '' : painel('Novo pedido', 'O que precisa ser corrigido?',
          '<div class="af-opcoes"><a class="af-opcao" href="#/certificados"><b>Um certificado que já saiu está errado</b><small>Procure a pessoa e toque em Corrigir no certificado.</small></a>' +
          '<a class="af-opcao" href="#/pedidos/novo"><b>A pessoa estava no evento e o certificado não saiu</b><small>Uma pessoa. Antes, veja os <span>eventos com certificado</span>.</small></a>' +
          '<a class="af-opcao" href="#/conferencia"><b>Conferência de presença (várias pessoas, com a lista)</b><small>Anexe a lista assinada e marque quem participou. Quem fez o evento confere e gera.</small></a></div>')) +
        (novo ? AF.avisoExternos(true) + '<section class="panel af-form">' +
          campo('Formação', '<select id="pForm" data-muda="pedidoForm"><option value="">Escolha…</option>' + D.formacoes.map((x) => '<option value="' + x.id + '"' + (x.id === N.formacao ? ' selected' : '') + '>' + esc(x.nome) + '</option>').join('') + '</select>') +
          (N.formacao && !evs.length ? '<div class="af-caixa-dica"><p>Nesta formação o pedido não é feito por aqui, porque o certificado depende da lista de quem organizou.</p>' +
            acoes(link('#/conferencia', 'Pedir a conferência de presença'), link('#/eventos', 'Ver os eventos com certificado', 'button-ghost')) + '</div>' :
          campo('Qual certificado?', '<select id="pEvento"><option value="">Escolha…</option>' + evs.map((g) => '<option' + (g.nome === N.evento || evs.length === 1 ? ' selected' : '') + ' value="' + esc(g.nome) + '">' + esc(tituloCertificado(g.nome)) + '</option>').join('') + '</select>', 'Cada certificado tem um responsável, que recebe o pedido.')) +
          (PARTES(N.formacao).length ? selParte('pParte', N.formacao) : '') +
          campo('Nome completo da pessoa', '<input type="text" id="pNome" placeholder="Como deve sair no certificado, com acentos">') +
          campo('CPF (se souber)', '<input type="text" id="pCpf" inputmode="numeric" maxlength="14" data-mascara="cpf" autocomplete="off">', 'Ajuda a achar a pessoa no cadastro. Não aparece em nenhuma tela.') +
          campo('Carga horária certa (horas)', '<input type="number" id="pHoras" min="1">') +
          campo('Explique (se precisar)', '<textarea id="pDetalhe" rows="3" placeholder="Não escreva CPF aqui."></textarea>') +
          acoes(botao('enviarNaoRecebi', 'Enviar o pedido'), link('#/pedidos', 'Cancelar', 'button-ghost')) + '</section>' : '') +
        (novo ? '' : painel('Acompanhar', 'Pedidos da escola', '<div class="af-chips">' + chip('andamento', 'Em andamento') + chip('respondidos', 'Respondidos') + chip('todos', 'Todos') + '</div>' +
          lista(mostra.map((m) => '<div class="af-linha"><span><span class="af-nome">' + esc(m.pessoa) + ' — ' + esc(m.certificado) + '</span>' +
            '<span class="af-sub">' + esc(m.motivo) + ' · para ' + esc(m.para) + ' · ' + esc(m.data) + (m.lote ? ' · ' + esc(m.lote) : '') + '</span>' +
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
    const ev = (D.eventosCert.pedido || D.eventosCert.gerados).find((g) => g.nome === v('pEvento'));
    const parteEl = document.getElementById('pParte'); const parte = parteEl ? parteEl.value : '';
    if (parteEl && !parte) { AF.aviso('Escolha em qual evento a pessoa esteve.'); return; }
    document.getElementById('pCpf').value = ''; // o CPF vai só para conferência, não fica na tela
    D.pedidos.unshift({ id: AF.novoId('m'), tipo: 'naoRecebi', pessoa: v('pNome'), certificado: ev.nome + (parte ? ' (' + parte + ')' : ''), motivo: 'Estava no evento e o certificado não saiu', para: ev.responsavel, data: hojeBR(), situacao: 'Em andamento', resposta: '', visto: true });
    AF.registrar('pediu o certificado de ' + v('pNome') + ' (' + ev.nome + ')'); AF.estado.novoPedido = { formacao: '', evento: '' }; AF.estado.pedidosFiltro = 'andamento';
    AF.aviso('Pedido enviado para ' + ev.responsavel + '.'); location.hash = '#/pedidos';
  };

  /* ===== RELATÓRIO DA ESCOLA ===== */
  AF.estado.soAviso = false;
  // Quem entra no relatório: lotado na escola, com atuação na escola pelo cadastro e quem a escola marcou como servidor do local
  const VINCULO = { lotacao: 'Lotação na escola', atuacao: 'Atuação na escola (cadastro)', marcado: 'Marcado pela escola' };
  const porque = (p) => p.vinculo === 'atuacao' ? VINCULO.atuacao + (p.lotadaEm ? ' · lotação: ' + p.lotadaEm : '') : (VINCULO[p.vinculo] || VINCULO.lotacao);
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
          '<span><b>' + D.pessoas.length + '</b><span>servidores no relatório</span></span>' +
          '<span><b>' + linhas.filter((l) => l.aviso).length + '</b><span>com aviso</span></span>' +
        '</div>' +
        '<p class="af-quando">Entram no relatório: <b>' + D.pessoas.filter((p) => (p.vinculo || 'lotacao') === 'lotacao').length + '</b> com lotação na escola, <b>' +
          D.pessoas.filter((p) => p.vinculo === 'atuacao').length + '</b> com atuação na escola pelo cadastro e <b>' + D.pessoas.filter((p) => p.vinculo === 'marcado').length + '</b> marcado(s) pela escola como servidor do local. Para mudar quem aparece, use o <a href="#/quadro">Nosso quadro</a>.</p>' +
        '<div class="af-chips"><button class="af-chip" type="button" data-acao="soAviso" aria-pressed="' + !AF.estado.soAviso + '">Todos</button><button class="af-chip" type="button" data-acao="soAviso" aria-pressed="' + AF.estado.soAviso + '">Só quem tem aviso</button></div>' +
        painel(D.regras.formacaoEscola.nome, 'Lista da escola × certificado',
          '<p class="af-quando">Cada encontro mostra o que está marcado na presença (✓ participou, – não marcado). As horas do certificado vêm dessa lista.</p>' +
          '<div class="af-tabela-rolar"><table class="af-tabela"><thead><tr><th>Servidor</th>' + encs.map((e) => '<th title="' + esc(e.titulo) + '">' + esc(AF.dataBR(e.data).slice(0, 5)) + '</th>').join('') + '<th>Lista</th><th>Certificado</th></tr></thead><tbody>' +
          mostrar.map((l) => '<tr' + (l.aviso ? ' class="af-com-aviso"' : '') + '><td><b>' + esc(l.p.nome) + '</b><br><small class="af-vinculo">' + esc(porque(l.p)) + '</small>' + (l.aviso ? '<br><small>' + esc(l.aviso) + '</small>' : '') + '</td>' +
            l.marc.map((m) => '<td class="af-c">' + (m ? '✓' : '–') + '</td>').join('') + '<td class="af-c">' + l.horasLista + ' h</td><td class="af-c">' + (l.cert ? l.cert.horas + ' h' : '—') + '</td></tr>').join('') +
          '</tbody></table></div>') +
        painel('Por pessoa', 'Todos os certificados de ' + ano, lista(D.pessoas.map((p) => { const cs = doAno.filter((c) => c.p === p.id);
          return linha('#/servidor/' + p.id, iniciais(p.nome), p.nome, esc(porque(p)) + ' — ' + (cs.length ? cs.map((c) => esc(tituloCertificado(c.evento)) + ' (' + c.horas + ' h)').join(' · ') : 'Nenhum certificado em ' + ano)); }))) +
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
