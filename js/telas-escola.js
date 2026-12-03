/* ÁREA DA ESCOLA — telas (mesmo padrão da Área do Formador) */
(function (AF) {
  'use strict';
  const { D, esc, iniciais, mascote, guia, cartao, painel, linha, lista, pill, botao, link, acoes, campo, PORTAL } = AF;
  const QUADRO = location.hostname.endsWith('github.io') ? '../quadro-de-servidores/' : '';
  const CONTATO = 'https://formacaocontinuada-hue.github.io/central-certificados-semec/entrar-em-contato.html?de=escola';
  const FES = () => D.regras.formacaoEscola; // nome e carga vêm das regras do ano

  /* ========== ENTRADA: escola → código no e-mail → quem está usando ========== */
  const DIAS_LEMBRAR = 30;
  AF.estado.entrada = { passo: 'escola', escola: '' };
  function casca(fig, kicker, titulo, corpo) {
    return '<div class="auth-shell"><section class="auth-intro"><span class="auth-brand"><img src="' + PORTAL + 'assets/marca/brasao-tangara.webp" alt="Brasão de Tangará da Serra">' +
      '<span><strong>Prefeitura Municipal de Tangará da Serra</strong><small>SEMEC — Secretaria Municipal de Educação</small></span></span>' +
      '<p class="auth-kicker">Portal SEMEC</p><h2>Área da Escola</h2></section>' +
      '<section class="auth-card" aria-labelledby="entrada-titulo"><img class="auth-mascot" src="' + mascote(fig) + '" alt="">' +
      '<p class="auth-kicker">' + esc(kicker) + '</p><h1 id="entrada-titulo">' + titulo + '</h1>' + corpo + '</section></div>';
  }
  AF.TELAS.entrada = () => {
    const E = AF.estado.entrada;
    if (AF.acesso) {
      return { entrada: true, titulo: 'Quem está usando?', html: casca('boas-vindas', AF.acesso.nome, 'Quem está usando?',
        '<p>Toque no seu nome. Este aparelho vai lembrar de você.</p>' +
        '<div class="af-nomes">' + D.equipe.map((g) => '<button type="button" data-acao="entrar" data-id="' + g.id + '"><span class="af-ini">' + esc(iniciais(g.nome)) + '</span><span><b>' + esc(g.nome) + '</b><small>' + esc(g.funcao) + '</small></span></button>').join('') + '</div>' +
        '<p class="af-quando">Seu nome não está aqui? Fale com o <a href="' + CONTATO + '">Contato Administrativo do Portal SEMEC</a>.</p>' +
        '<p class="af-entrada-rodape"><button class="af-link" type="button" data-acao="sairAparelho">Não é esta escola? Entrar com outra</button></p>') };
    }
    if (E.passo === 'codigo') {
      const u = D.escolas.find((x) => x.id === E.escola);
      return { entrada: true, titulo: 'Código de acesso', html: casca('comunicado', u.nome, 'Digite o código',
        '<p>Mandei um <b>código de 6 números</b> para o e-mail da escola:<br><b>' + esc(u.email) + '</b></p>' +
        '<label class="field af-codigo-campo"><span>Código</span><input id="eCodigo" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000"></label>' +
        '<button class="auth-submit" type="button" data-acao="conferirCodigo">Entrar</button>' +
        '<p class="af-quando">Não chegou? Olhe também a caixa de spam. <button class="af-link" type="button" data-acao="reenviarCodigo">Mandar de novo</button></p>' +
        '<p class="af-teste">No teste, o código é <b>123456</b>.</p>' +
        '<p class="af-entrada-rodape"><button class="af-link" type="button" data-acao="voltarEscola">‹ Escolher outra escola</button></p>') };
    }
    return { entrada: true, titulo: 'Entrada', html: casca('login', 'Bem-vindos!', 'Qual é a sua escola?',
      '<p>Escolha a escola. Vamos mandar um código para o e-mail institucional dela.</p>' +
      '<label class="af-busca"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/></svg><span class="sr-only">Procurar a escola</span>' +
      '<input type="search" data-filtra="listaEscolas" placeholder="Procurar pelo nome" autocomplete="off"></label>' +
      '<div class="af-nomes" id="listaEscolas">' + D.escolas.map((u) => '<button type="button" data-acao="escolherEscola" data-id="' + u.id + '" data-busca="' + esc(u.nome.toLowerCase()) + '"><span><b>' + esc(u.nome) + '</b><small>' + esc(u.detalhe) + '</small></span></button>').join('') + '</div>') };
  };
  AF.ACOES.escolherEscola = (el) => { AF.estado.entrada = { passo: 'codigo', escola: el.dataset.id }; AF.desenhar(); setTimeout(() => { const c = document.getElementById('eCodigo'); if (c) c.focus(); }, 50); };
  AF.ACOES.voltarEscola = () => { AF.estado.entrada = { passo: 'escola', escola: '' }; AF.desenhar(); };
  AF.ACOES.reenviarCodigo = () => AF.aviso('Mandei um código novo. No teste, continua 123456.');
  AF.ACOES.conferirCodigo = () => {
    const v = document.getElementById('eCodigo').value.replace(/\D/g, '');
    if (v.length !== 6) { AF.aviso('O código tem 6 números.'); return; }
    if (v !== '123456') { AF.aviso('Código errado. Confira no e-mail e tente de novo.'); return; }
    const u = D.escolas.find((x) => x.id === AF.estado.entrada.escola);
    AF.acesso = { escola: u.id, nome: u.nome, ate: Date.now() + DIAS_LEMBRAR * 864e5 };
    AF.gravar('ae-acesso', AF.acesso); D.escola = u.nome;
    AF.estado.entrada = { passo: 'escola', escola: '' }; AF.desenhar();
  };
  AF.ACOES.entrar = (el) => { AF.usuario = D.equipe.find((g) => g.id === el.dataset.id); AF.gravar('ae-usuario', AF.usuario); location.hash = '#/inicio'; AF.desenhar(); };
  AF.ACOES.sairAparelho = () => { AF.gravar('ae-acesso', null); AF.gravar('ae-usuario', null); AF.acesso = null; AF.usuario = null; location.hash = '#/inicio'; AF.desenhar(); };
  AF.ACOES.teste = (el) => AF.aviso({ abrir: 'No teste o certificado não abre: os dados são de exemplo.', baixar: 'No teste o certificado não baixa: os dados são de exemplo.',
    pdf: 'No teste o PDF não é gerado.', email: 'No teste o e-mail não é enviado.' }[el.dataset.t] || 'Chega quando ligarmos o Apps Script.');

  /* ========== INÍCIO ========== */
  AF.TELAS.inicio = () => {
    const hora = new Date().getHours();
    const saud = hora < 12 ? 'Bom dia' : (hora < 18 ? 'Boa tarde' : 'Boa noite');
    const semRel = D.encontros.filter((e) => e.data < AF.hoje() && !(e.relatorio && e.relatorio.feito));
    const respondidos = D.pedidos.filter((m) => m.situacao === 'Respondido' && !m.visto);
    const proximos = D.encontros.filter((e) => e.data >= AF.hoje());
    const emFormacao = new Set(D.presencasRede.map((x) => x.p)).size;
    return {
      titulo: 'Início da Escola', lugar: 'inicio', caminho: [],
      html: guia(hora < 12 ? 'bom-dia' : (hora < 18 ? 'boa-tarde' : 'boa-noite'), '<b>' + saud + ', ' + esc(AF.usuario.nome.split(' ')[0]) + '!</b> O que a escola precisa hoje? Toque num dos cartões.') +
        '<div class="af-numeros">' +
          '<a href="#/certificados"><b>' + D.certificados.filter((c) => c.situacao === 'Ativo' && D.pessoas.some((p) => p.id === c.p)).length + '</b><span>certificados ativos</span></a>' +
          '<a href="#/formacao"><b>' + emFormacao + '</b><span>com presença em formação</span></a>' +
          '<a href="#/escola"><b>' + proximos.length + '</b><span>' + (proximos.length === 1 ? 'encontro marcado' : 'encontros marcados') + '</span></a>' +
        '</div>' +
        '<p class="af-titulo-secao">Certificados</p><div class="tool-grid">' +
          cartao('#/certificados', 'certificados-emitido', 'Consultar certificados', 'Da sua escola ou de qualquer servidor, pelo nome.', true) +
          cartao('#/pedidos', 'comunicado', 'Pedidos de correção', 'Certificado errado ou que não saiu. Acompanhe a resposta.') +
          cartao('#/relatorio-escola', 'relatorios', 'Relatório da escola', 'A lista da escola ao lado do certificado. Imprime em PDF.') +
        '</div>' +
        '<p class="af-titulo-secao">Formação e equipe</p><div class="tool-grid">' +
          cartao('#/formacao', 'presenca', 'Quem está em formação', 'Presenças nos eventos, para o ponto.') +
          cartao('#/escola', 'area-formador-05', FES().nome, 'Encontros na escola, presença e relatório.') +
          cartao('#/quadro', 'area-formador-04', 'Nosso quadro', 'Servidores da escola, foto e crachá.') +
          cartao('#/material', 'documentos', 'Pedido de material', 'O pedido mensal para a Logística, pronto para o 1Doc.') +
        '</div>' +
        (semRel.length || respondidos.length ? painel('Precisa de você', 'Para resolver',
          respondidos.map((m) => '<div class="af-pedido"><p>Seu pedido de correção para <b>' + esc(m.pessoa) + '</b> foi <b>respondido</b>.</p>' + acoes(link('#/pedidos', 'Ver a resposta')) + '</div>').join('') +
          semRel.map((e) => '<div class="af-pedido"><p>Falta o <b>relatório</b> do encontro "' + esc(e.titulo) + '" (' + AF.dataBR(e.data) + ').</p>' + acoes(link('#/relatorio/' + e.id, 'Fazer o relatório')) + '</div>').join(''),
          (semRel.length + respondidos.length) + ((semRel.length + respondidos.length) > 1 ? ' itens' : ' item')) : '')
    };
  };

  /* Certificados: ver telas-certificados.js */

  /* ========== QUEM ESTÁ EM FORMAÇÃO (presenças para acompanhamento e ponto) ========== */
  AF.estado.mes = '';
  AF.TELAS.formacao = () => {
    const meses = [...new Set(D.presencasRede.map((x) => x.data.slice(0, 7)))].sort().reverse();
    const mes = AF.estado.mes || meses[0] || '';
    const NOMES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    const nomeMes = (m) => NOMES[Number(m.slice(5)) - 1] + ' de ' + m.slice(0, 4);
    const doMes = D.presencasRede.filter((x) => x.data.startsWith(mes)).sort((a, b) => a.data.localeCompare(b.data));
    const comPresenca = new Set(doMes.map((x) => x.p));
    if (!meses.length) return {
      titulo: 'Quem está em formação', lugar: 'formacao', caminho: [['Quem está em formação']],
      html: guia('aguardando', 'Aqui vão aparecer as presenças dos servidores da escola nos <b>eventos formativos da rede</b>, para acompanhar e <b>justificar o ponto</b>.<br><small>Ainda não há presenças: elas entram quando os eventos registram a presença pelo QR do crachá no Portal.</small>') +
        '<section class="panel"><p>Enquanto isso:</p>' +
        acoes(link('#/certificados', 'Consultar certificados'), link('#/encontro/novo', 'Registrar a formação na escola', 'button-ghost')) + '</section>'
    };
    return {
      titulo: 'Quem está em formação', lugar: 'formacao', caminho: [['Quem está em formação']],
      html: guia('presenca', 'As presenças dos servidores da escola nos <b>eventos formativos</b>, para acompanhar e <b>justificar o ponto</b>. Relatórios e fotos dos encontros ficam com quem organizou.') +
        '<div class="af-chips">' + meses.map((m) => '<button class="af-chip" type="button" data-acao="mes" data-v="' + m + '" aria-pressed="' + (m === mes) + '">' + esc(nomeMes(m)) + '</button>').join('') + '</div>' +
        painel('Presenças', 'Em ' + nomeMes(mes), lista(doMes.map((x) => { const p = AF.pessoa(x.p);
          return linha('', iniciais(p.nome), p.nome, esc(AF.dataBR(x.data, true)) + ' · ' + esc(x.periodo) + ' · ' + x.horas + ' h', '<span class="af-sub">' + esc(x.evento) + ' · ' + esc(x.quem) + '</span>'); }),
          '<p class="af-quando">Nenhuma presença neste mês.</p>'), doMes.length + (doMes.length === 1 ? ' presença' : ' presenças')) +
        painel('Sem presença', 'Sem formação em ' + nomeMes(mes), lista(D.pessoas.filter((p) => !comPresenca.has(p.id)).map((p) => linha('', iniciais(p.nome), p.nome, esc(p.cargo))), '<p class="af-quando">Todos tiveram presença.</p>')) +
        acoes(botao('teste', 'Baixar a lista do mês', 'button-ghost', ' data-t="pdf"'))
    };
  };
  AF.ACOES.mes = (el) => { AF.estado.mes = el.dataset.v; AF.desenhar(true); };

  /* ========== FORMAÇÃO NA ESCOLA ========== */
  const situacaoRel = (e) => e.relatorio && e.relatorio.feito ? pill('pill-ok', 'Relatório feito') : (e.data < AF.hoje() ? pill('pill-waiting', 'Falta o relatório') : pill('pill-muted', 'Marcado'));
  const linhaEnc = (e) => linha('#/encontro/' + e.id, '', e.titulo, esc(AF.dataBR(e.data, true)) + ' · ' + esc(e.inicio) + ' às ' + esc(e.fim), situacaoRel(e));
  const horasEnc = (e) => { const [a, b] = [e.inicio, e.fim].map((h) => Number(h.slice(0, 2)) + Number(h.slice(3)) / 60); return Math.max(0, b - a); };
  AF.TELAS.escola = () => {
    const feitos = D.encontros.filter((e) => e.data < AF.hoje()).sort((a, b) => b.data.localeCompare(a.data));
    const prox = D.encontros.filter((e) => e.data >= AF.hoje()).sort((a, b) => a.data.localeCompare(b.data));
    const horas = feitos.reduce((s, e) => s + horasEnc(e), 0);
    return {
      titulo: FES().nome, lugar: 'escola', caminho: [[FES().nome]],
      html: guia('area-formador-05', 'Os encontros de formação feitos <b>na própria escola</b>. O nome e a carga seguem as regras de ' + D.ano + ' da coordenação.') +
        '<section class="panel"><p class="kicker">Regras de ' + D.ano + '</p><h2 class="af-h2">' + esc(FES().nome) + ': ' + FES().carga + ' horas no ano</h2>' +
        '<p class="af-contagem"><b>' + horas + '</b> de ' + FES().carga + ' horas feitas ' + AF.barra(horas, FES().carga) + '</p></section>' +
        '<div class="tool-grid">' + cartao('#/encontro/novo', 'calendario', 'Marcar um encontro', 'O Tangará pergunta uma coisa de cada vez.', true) + '</div>' +
        painel('Agenda', 'Próximos encontros', lista(prox.map(linhaEnc), '<p class="af-quando">Nenhum encontro marcado.</p>')) +
        painel('Já aconteceram', 'Encontros feitos', lista(feitos.map(linhaEnc), '<p class="af-quando">Nenhum ainda.</p>'))
    };
  };
  AF.TELAS.encontro = (partes) => {
    if (partes[1] === 'novo') return assistente();
    const e = AF.encontro(partes[1]);
    if (!e) return { titulo: 'Encontro', lugar: 'escola', caminho: [[FES().nome, '#/escola'], ['Encontro']], html: guia('404', 'Não achei esse encontro.') };
    const passou = e.data < AF.hoje(); const total = D.pessoas.length;
    const porForma = ['QR', 'Lista assinada', 'Lançada pela escola'].map((f) => [f, e.presentes.filter((x) => x.como === f || (f === 'QR' && x.como.startsWith('Manual'))).length]);
    return {
      titulo: 'Encontro', lugar: 'escola', caminho: [[FES().nome, '#/escola'], [e.titulo]],
      html: (passou && !(e.relatorio && e.relatorio.feito) ? guia('atencao', 'Este encontro já aconteceu e <b>falta o relatório</b>.') : '') +
        '<section class="panel"><p class="kicker">' + esc(FES().nome) + '</p><h2 class="af-h2">' + esc(e.titulo) + '</h2>' +
        '<dl class="data-list"><div><dt>Dia</dt><dd>' + esc(AF.dataBR(e.data, true)) + '</dd></div><div><dt>Horário</dt><dd>' + esc(e.inicio) + ' às ' + esc(e.fim) + ' (' + horasEnc(e) + ' h)</dd></div>' +
        '<div><dt>Onde</dt><dd>' + esc(e.local) + '</dd></div><div><dt>Presenças</dt><dd>' + e.presentes.length + ' de ' + total + ' ' + AF.barra(e.presentes.length, total) + '<br><small>' + porForma.map((f) => f[0] + ': ' + f[1]).join(' · ') + '</small></dd></div>' +
        '<div><dt>Relatório</dt><dd>' + situacaoRel(e) + '</dd></div></dl></section>' +
        '<div class="tool-grid">' +
          cartao('#/presenca/' + e.id, 'qr-code', 'Registrar presença', 'QR do crachá, lista assinada ou lançada pela escola.', !passou) +
          cartao('#/relatorio/' + e.id, 'relatorios', 'Relatório do encontro', e.relatorio && e.relatorio.feito ? 'Feito. Toque para ver.' : 'No modelo pronto.', passou && !(e.relatorio && e.relatorio.feito)) +
        '</div>'
    };
  };
  function assistente() {
    const N = AF.estado.novo || (AF.estado.novo = { passo: 0, data: '', inicio: '13:00', fim: '17:00', local: 'Sala dos professores', titulo: '' });
    const horas = []; for (let h = 7; h <= 21; h++) { horas.push(String(h).padStart(2, '0') + ':00'); if (h < 21) horas.push(String(h).padStart(2, '0') + ':30'); }
    const sel = (id, v) => '<select id="' + id + '">' + horas.map((h) => '<option' + (h === v ? ' selected' : '') + '>' + h + '</option>').join('') + '</select>';
    const TOTAL = 5; let fig, pergunta, conteudo;
    switch (N.passo) {
      case 0: fig = 'calendario'; pergunta = 'Em <b>que dia</b> vai ser o encontro?'; conteudo = campo('Dia', '<input type="date" id="nData" value="' + esc(N.data) + '" min="' + AF.hoje() + '">'); break;
      case 1: fig = 'prazo'; pergunta = 'Que <b>horas</b> começa e que horas termina?'; conteudo = '<div class="af-dois">' + campo('Começa', sel('nIni', N.inicio)) + campo('Termina', sel('nFim', N.fim)) + '</div>'; break;
      case 2: fig = 'area-formador-03'; pergunta = '<b>Onde</b> vai ser?'; conteudo = campo('Lugar', '<input type="text" id="nLocal" value="' + esc(N.local) + '">'); break;
      case 3: fig = 'editar-perfil'; pergunta = 'Qual o <b>tema</b> do encontro?'; conteudo = campo('Tema', '<input type="text" id="nTitulo" maxlength="80" value="' + esc(N.titulo) + '" placeholder="Ex.: Avaliação na Educação Infantil">'); break;
      default: fig = 'concluido'; pergunta = 'Confira e toque em <b>Marcar o encontro</b>.';
        conteudo = '<section class="panel"><dl class="data-list">' + [['Dia', AF.dataBR(N.data, true)], ['Horário', N.inicio + ' às ' + N.fim], ['Onde', N.local], ['Tema', N.titulo], ['Quem participa', 'Os servidores da escola']].map((r) => '<div><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd></div>').join('') + '</dl></section>';
    }
    return {
      titulo: 'Marcar um encontro', lugar: 'escola', caminho: [[FES().nome, '#/escola'], ['Marcar um encontro']],
      html: '<p class="af-passos">Passo ' + (N.passo + 1) + ' de ' + TOTAL + ' ' + AF.barra(N.passo + 1, TOTAL) + '</p>' + guia(fig, pergunta) + conteudo +
        acoes(N.passo < 4 ? botao('nSeguir', 'Continuar') : botao('nMarcar', 'Marcar o encontro'), N.passo > 0 ? botao('nVoltar', '‹ Voltar uma pergunta', 'button-ghost') : '')
    };
  }
  AF.ACOES.nVoltar = () => { AF.estado.novo.passo--; AF.desenhar(); };
  AF.ACOES.nSeguir = () => {
    const N = AF.estado.novo; const v = (id) => (document.getElementById(id) || {}).value || '';
    if (N.passo === 0) { if (!v('nData')) { AF.aviso('Escolha o dia.'); return; } N.data = v('nData'); }
    if (N.passo === 1) { if (v('nFim') <= v('nIni')) { AF.aviso('O fim precisa ser depois do começo.'); return; } N.inicio = v('nIni'); N.fim = v('nFim'); }
    if (N.passo === 2) { if (!v('nLocal').trim()) { AF.aviso('Escreva o lugar.'); return; } N.local = v('nLocal').trim(); }
    if (N.passo === 3) { if (!v('nTitulo').trim()) { AF.aviso('Escreva o tema.'); return; } N.titulo = v('nTitulo').trim(); }
    N.passo++; AF.desenhar();
  };
  AF.ACOES.nMarcar = () => {
    const N = AF.estado.novo; const id = AF.novoId('e');
    D.encontros.push({ id, turma: 'ts', titulo: N.titulo, data: N.data, inicio: N.inicio, fim: N.fim, modo: 'Presencial', local: N.local, presentes: [], relatorio: null });
    AF.registrar('marcou o encontro ' + N.titulo); AF.estado.novo = null; AF.aviso('Encontro marcado!'); location.hash = '#/encontro/' + id;
  };

  /* Relatório do encontro (modelo pronto) */
  const PERGUNTAS = [
    ['trabalhado', 'O que foi trabalhado no encontro', 'Tema, objetivos e atividades realizadas.'],
    ['participacao', 'Como o grupo participou', 'Interesse, falas, dúvidas e o que chamou a atenção.'],
    ['encaminhamentos', 'Encaminhamentos', 'O que fica combinado para o próximo encontro.']
  ];
  AF.TELAS.relatorio = (partes) => {
    const e = AF.encontro(partes[1]);
    if (!e) return { titulo: 'Relatório', lugar: 'escola', caminho: [[FES().nome, '#/escola'], ['Relatório']], html: guia('404', 'Não achei esse encontro.') };
    const R = e.relatorio || (e.relatorio = { feito: false, texto: {}, foto: '' }); R.texto = R.texto || {};
    const cab = '<section class="panel"><p class="kicker">Relatório do encontro</p><h2 class="af-h2">' + esc(e.titulo) + '</h2>' +
      '<dl class="data-list"><div><dt>Escola</dt><dd>' + esc(D.escola) + '</dd></div><div><dt>Dia e horário</dt><dd>' + esc(AF.dataBR(e.data, true)) + ' · ' + esc(e.inicio) + ' às ' + esc(e.fim) + '</dd></div>' +
      '<div><dt>Presenças</dt><dd>' + e.presentes.length + ' de ' + D.pessoas.length + ' (vem do registro de presença)</dd></div></dl></section>';
    const caminho = [[FES().nome, '#/escola'], [e.titulo, '#/encontro/' + e.id], ['Relatório']];
    if (R.feito) return { titulo: 'Relatório do encontro', lugar: 'escola', caminho,
      html: guia('concluido', 'Relatório <b>concluído</b>.') + cab + PERGUNTAS.map((q) => painel('Relatório', q[1], '<p>' + esc(R.texto[q[0]] || '—') + '</p>')).join('') +
        (R.foto ? painel('Registro', 'Foto do grupo', '<img class="af-foto-grupo" src="' + R.foto + '" alt="Foto do grupo no encontro">') : '') +
        acoes(botao('teste', 'Baixar em PDF', 'button-primary', ' data-t="pdf"'), botao('editarRelatorio', 'Corrigir o relatório', 'button-ghost')) };
    return { titulo: 'Relatório do encontro', lugar: 'escola', caminho,
      html: guia('relatorios', 'Este é o <b>modelo pronto</b>. A parte de cima já vem preenchida. Dá para <b>guardar</b> e terminar depois.') + cab +
        '<section class="panel af-form">' + PERGUNTAS.map((q) => campo(q[1], '<textarea id="r_' + q[0] + '" rows="4" placeholder="' + esc(q[2]) + '">' + esc(R.texto[q[0]] || '') + '</textarea>')).join('') +
        campo('Foto do grupo', '<input type="file" accept="image/*" data-muda="fotoRelatorio">', 'Fica com acesso restrito.') +
        (R.foto ? '<img class="af-foto-grupo" src="' + R.foto + '" alt="Foto do grupo escolhida">' : '') +
        '<label class="check"><input type="checkbox" id="r_confirmo"><span>Confirmo que as informações estão corretas.</span></label>' +
        acoes(botao('concluirRelatorio', 'Concluir o relatório'), botao('guardarRelatorio', 'Guardar e terminar depois', 'button-ghost')) + '</section>' };
  };
  function lerTextos(e) { PERGUNTAS.forEach((q) => { const el = document.getElementById('r_' + q[0]); if (el) e.relatorio.texto[q[0]] = el.value.trim(); }); }
  const encDaTela = () => AF.encontro(location.hash.split('/')[2]);
  AF.ACOES.guardarRelatorio = () => { lerTextos(encDaTela()); AF.aviso('Guardado. Você pode terminar depois.'); };
  AF.ACOES.concluirRelatorio = () => {
    const e = encDaTela(); lerTextos(e);
    if (!e.relatorio.texto.trabalhado) { AF.aviso('Escreva pelo menos o que foi trabalhado.'); return; }
    if (!document.getElementById('r_confirmo').checked) { AF.aviso('Marque que confirma as informações.'); return; }
    e.relatorio.feito = true; AF.registrar('concluiu o relatório de ' + e.titulo); window.scrollTo(0, 0); AF.desenhar();
  };
  AF.ACOES.editarRelatorio = () => { encDaTela().relatorio.feito = false; AF.desenhar(); };
  AF.MUDANCAS.fotoRelatorio = (input) => {
    const e = encDaTela(); lerTextos(e); const f = input.files && input.files[0]; if (!f) return;
    const r = new FileReader(); r.onload = () => { e.relatorio.foto = r.result; AF.desenhar(true); }; r.readAsDataURL(f);
  };

  /* ========== NOSSO QUADRO (repositório próprio) ========== */
  AF.TELAS.quadro = () => ({
    titulo: 'Nosso quadro', lugar: 'quadro', caminho: [['Nosso quadro']],
    html: guia('area-formador-04', 'O <b>Nosso quadro</b> agora é um lugar próprio: os servidores da escola, a foto, o crachá e o perfil do professor.') +
      '<section class="panel"><ul class="af-construcao"><li>Ver, incluir e marcar a saída de servidores (a saída não apaga a pessoa nem os certificados)</li><li>Conferir a foto e emitir o crachá</li><li>O CPF nunca aparece na tela</li></ul>' +
      acoes(QUADRO ? '<a class="button button-primary" href="' + QUADRO + '" target="_blank" rel="noopener">Abrir o Nosso quadro</a>' : botao('teste', 'Abrir o Nosso quadro', 'button-primary', ' data-t="quadro"')) + '</section>'
  });

  /* ========== CALENDÁRIO E PLANNER (tela em agenda.js, igual à do Formador) ========== */
  AF.agendaChave = () => 'ae-' + (AF.acesso ? AF.acesso.escola : '');
  AF.agendaFontes = () => D.calendario.map((c) => ({ data: c.data, titulo: c.o, tipo: c.tipo }))
    .concat(D.encontros.map((e) => ({ data: e.data, inicio: e.inicio, fim: e.fim, titulo: FES().nome + ': ' + e.titulo, tipo: 'Encontro', onde: e.local, href: '#/encontro/' + e.id })));
  AF.agendaTarefasIniciais = () => AF.modoTeste === false ? [] : [
    { texto: 'Revisar o Nosso quadro (a cada 2 meses)', data: '2026-12-15' },
    { texto: 'Conferir o relatório da escola antes do recesso', data: '2026-12-18' },
    { texto: 'Responder os pedidos de correção em andamento', data: '' }
  ];
  AF.agendaExtra = () => '<div class="tool-grid">' + cartao('#/calendario', 'prazo', 'Horário escolar', 'Turmas e componentes da escola. Chega quando ligarmos o sistema de horário.') + '</div>';

  /* ========== EQUIPE GESTORA ========== */
  AF.TELAS.equipe = () => ({
    titulo: 'Equipe gestora', lugar: 'equipe', caminho: [['Equipe gestora']],
    html: guia('area-formador-02', 'Quem pode usar a Área da Escola: <b>gestores, coordenadores e secretário(a) escolar</b>. Cada ação fica registrada com o nome de quem fez.') +
      painel('Equipe', D.escola, lista(D.equipe.map((g) => linha('', iniciais(g.nome), g.nome, esc(g.funcao), g.id === AF.usuario.id ? pill('pill-info', 'Você') : ''))), String(D.equipe.length)) +
      '<p class="af-quando">A equipe mudou? Fale com o <a href="' + CONTATO + '">Contato Administrativo do Portal SEMEC</a>.</p>' +
      painel('Registro', 'O que a equipe fez', lista(D.registro.slice(0, 12).map((r) => '<div class="af-linha"><span class="af-ini">' + esc(iniciais(r.quem)) + '</span><span><span class="af-nome">' + esc(r.quem) + '</span><span class="af-sub">' + esc(r.oque) + ' · ' + esc(r.quando) + '</span></span></div>'))) +
      painel('Conta', 'Quem está usando', '<p>Você entrou como <b>' + esc(AF.usuario.nome) + '</b>.</p>' + acoes(botao('trocar', 'Não sou eu: trocar', 'button-ghost')))
  });

  /* ========== FUNÇÕES ADICIONAIS ========== */
  AF.AREA = 'escola'; // Funções adicionais: tela em funcoes.js, igual à do Formador
})(window.AF);
