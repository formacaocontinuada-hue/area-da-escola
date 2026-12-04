/*
  AJUDA RÁPIDA — o Tangará no cantinho da tela.
  Respostas prontas, escritas pela equipe (sem inteligência artificial):
  funciona sem internet e nenhum dado sai do aparelho.
  Para mudar uma resposta, é só editar a lista PERGUNTAS.
*/
(function (AF) {
  'use strict';
  const { esc, mascote } = AF;
  const CONTATO = 'https://formacaocontinuada-hue.github.io/central-certificados-semec/entrar-em-contato.html?de=escola';

  // lugares: em quais telas a pergunta aparece primeiro
  const PERGUNTAS = [
    { id: 'cert', p: 'Como vejo os certificados de um servidor?', lugares: ['inicio', 'certificados'], chaves: 'certificado ver baixar abrir procurar servidor',
      r: '<ol><li>Toque em <b>Consultar certificados</b>. Já aparecem os da sua escola.</li><li>Para outro servidor, digite pelo menos 3 letras do nome. Use os filtros de ano, formação e situação.</li><li>Escolha <b>Abrir</b>, <b>Baixar</b> ou <b>Enviar por e-mail</b>.</li></ol><p>O CPF nunca aparece.</p>', ir: '#/certificados' },
    { id: 'email', p: 'Como mando o certificado por e-mail?', lugares: ['certificados'], chaves: 'email e-mail enviar mandar certificado servidor guardar',
      r: '<ol><li>Em <b>Consultar certificados</b>, abra o nome da pessoa.</li><li>Marque os certificados (ou não marque nenhum) e toque em <b>Enviar por e-mail</b>.</li><li>Digite o e-mail, confirme que é da pessoa e escolha <b>os marcados</b> ou <b>todos</b>.</li></ol><p>Dá para deixar o e-mail guardado para a próxima vez.</p>', ir: '#/certificados' },
    { id: 'agenda', p: 'Como uso o calendário e o planner?', lugares: ['calendario', 'inicio'], chaves: 'calendario agenda planner tarefa google datas pdf lembrete',
      r: '<p>Em <b>Calendário e planner</b> ficam as datas que vêm e o calendário escolar em PDF. Toque em <b>Pôr no Google Agenda</b> para guardar uma data. No planner, escreva a tarefa da equipe e marque quando fizer.</p>', ir: '#/calendario' },
    { id: 'funcoes', p: 'Onde fica o Tangará Sorteia e a Calculadora?', lugares: ['funcoes', 'inicio'], chaves: 'sorteia sorteio bingo calculadora funcoes adicionais ferramentas extras',
      r: '<p>No menu ☰, em <b>Funções adicionais</b>. Cada ferramenta abre nesta mesma aba: para voltar, use o botão <b>Voltar</b> dela.</p>', ir: '#/funcoes' },
    { id: 'material', p: 'Como faço o pedido mensal de material?', lugares: ['material', 'inicio'], chaves: 'material logistica pedido mensal limpeza papel expediente 1doc memorando',
      r: '<ol><li>Em <b>Pedido de material</b>, escolha o mês.</li><li>Escreva os itens ou toque em <b>Usar a lista do mês passado</b>.</li><li>Toque em <b>Escrever o pedido</b>, copie o texto e envie pelo 1Doc para a Logística.</li><li>Anote o número do 1Doc.</li></ol>', ir: '#/material' },
    { id: 'correcao', p: 'O certificado está errado. O que faço?', lugares: ['certificados', 'pedidos'], chaves: 'correcao corrigir errado horas nome falta certificado pedido',
      r: '<ol><li>Em <b>Consultar certificados</b>, procure a pessoa.</li><li>No certificado, toque em <b>Corrigir</b> e escolha o que está errado.</li><li>Envie. O pedido vai direto para quem fez a formação.</li></ol><p>A resposta aparece em <b>Pedidos de correção</b>.</p>', ir: '#/certificados' },
    { id: 'naorecebi', p: 'A pessoa participou e não recebeu o certificado', lugares: ['inicio', 'certificados', 'eventos', 'pedidos'], chaves: 'participou nao recebeu nao saiu certificado sumiu nao aparece evento',
      r: '<ol><li>Veja em <b>Eventos com certificado</b> se o evento já teve certificado. Muitos entram no certificado da Formação em Rede.</li><li>Se o certificado já saiu e o nome não aparece, faça o pedido <b>"participou e não recebeu"</b> em Pedidos de correção.</li></ol>', ir: '#/eventos' },
    { id: 'faltaenc', p: 'Falta um encontro no certificado', lugares: ['certificados', 'pedidos'], chaves: 'falta encontro evento verso faltando incluir presenca certificado incompleto horas',
      r: '<ol><li>Em <b>Consultar certificados</b>, procure a pessoa e toque em <b>Corrigir</b>.</li><li>Escolha <b>Falta um encontro ou evento</b> e diga <b>qual</b> encontro está faltando.</li><li>Envie. A ilha que fez o evento inclui a presença e o certificado sai de novo, com o verso certo.</li></ol>', ir: '#/certificados' },
    { id: 'conferencia', p: 'Várias pessoas participaram e o certificado não saiu', lugares: ['inicio', 'certificados', 'eventos', 'pedidos', 'conferencia'], chaves: 'conferencia presenca lista assinada varias pessoas nao saiu gerar certificado faltando anexar',
      r: '<ol><li>Abra <b>Conferência de presença</b>.</li><li>Escolha o evento e anexe a <b>lista assinada</b> (foto ou PDF).</li><li>Marque quem participou e envie.</li></ol><p>Quem fez o evento confere a lista e gera os certificados. A resposta aparece em <b>Pedidos de correção</b>.</p>', ir: '#/conferencia' },
    { id: 'externos', p: 'O certificado é de outra instituição', lugares: ['certificados', 'eventos', 'pedidos', 'conferencia'], chaves: 'outra instituicao seduc mec avamec universidade sebrae externo curso nao emitido semec',
      r: '<p>Cursos e eventos de <b>outras instituições</b> (SEDUC-MT, MEC/AVAMEC, universidades, SEBRAE e outras) têm o certificado emitido por quem promoveu. A SEMEC não gera nem corrige esses certificados: procure a instituição.</p><p>A lista dos que já sabemos fica em <b>Eventos com certificado</b>.</p>', ir: '#/eventos' },
    { id: 'evento', p: 'Este evento tem certificado?', lugares: ['inicio', 'eventos', 'certificados', 'pedidos'], chaves: 'evento tem certificado palestra seminario encontro saiu procurar',
      r: '<p>Escreva aqui embaixo o <b>nome do evento</b> (ou parte dele) e, se souber, a data. Eu procuro e digo se tem certificado próprio, se entra no certificado da Etapa I ou se é de outra instituição.</p>' },
    { id: 'relescola', p: 'Como confiro a lista da escola com o certificado?', lugares: ['inicio', 'relatorio', 'certificados'], chaves: 'relatorio escola lista conferir imprimir pdf horas aviso',
      r: '<p>Abra o <b>Relatório da escola</b>. Ele mostra cada encontro (✓ ou –), as horas da lista e as horas do certificado. Use <b>Só quem tem aviso</b> para ver o que precisa de atenção, e <b>Imprimir ou salvar em PDF</b>.</p>', ir: '#/relatorio-escola' },
    { id: 'ponto', p: 'Como vejo quem esteve em formação (ponto)?', lugares: ['inicio', 'formacao'], chaves: 'ponto presenca formacao falta justificar mes evento esteve professor',
      r: '<p>Toque em <b>Quem está em formação</b> e escolha o mês. Aparecem as presenças dos servidores da escola nos eventos formativos, com dia, período e horas.</p>', ir: '#/formacao' },
    { id: 'encontro', p: 'Como marco um encontro na escola?', lugares: ['inicio', 'escola'], chaves: 'marcar encontro formacao escola agendar data',
      r: '<p>Toque em <b>Formação na escola</b> e depois em <b>Marcar um encontro</b>. Eu pergunto uma coisa de cada vez: dia, horário, lugar e tema.</p>', ir: '#/encontro/novo' },
    { id: 'presenca', p: 'Como registro a presença no encontro?', lugares: ['escola'], chaves: 'presenca registrar qr cracha lista assinada papel lancar',
      r: '<p>Abra o encontro e toque em <b>Registrar presença</b>. Valem três jeitos:</p><ol><li><b>QR do crachá</b>.</li><li><b>Lista assinada</b>: foto da lista e marcar quem assinou.</li><li><b>Lançada pela escola</b>: marcar quem participou e dizer o motivo.</li></ol>', ir: '#/escola' },
    { id: 'relatorio', p: 'Como faço o relatório do encontro?', lugares: ['inicio', 'escola'], chaves: 'relatorio encontro foto grupo ata',
      r: '<p>Abra o encontro e toque em <b>Relatório do encontro</b>. A parte de cima já vem pronta; escreva o que foi trabalhado e ponha a foto do grupo. Dá para guardar e terminar depois.</p>', ir: '#/escola' },
    { id: 'quadro', p: 'Como incluo ou tiro um servidor da escola?', lugares: ['inicio', 'quadro'], chaves: 'incluir tirar servidor quadro saida entrada novo foto cracha',
      r: '<p>Isso fica no <b>Nosso quadro</b>, que abre nesta aba (para voltar, use <b>Voltar à Área da Escola</b> no menu). Lá também ficam a foto e o crachá. A saída não apaga a pessoa nem os certificados.</p>', ir: '#/quadro' },
    { id: 'codigo', p: 'O código de entrada não chegou', lugares: ['inicio', 'equipe'], chaves: 'codigo entrar entrada login acesso email nao chegou spam senha aparelho',
      r: '<ol><li>O código vai para o <b>e-mail institucional da escola</b>.</li><li>Olhe também a caixa de <b>spam</b>.</li><li>Toque em <b>Mandar de novo</b>.</li></ol><p>O aparelho fica lembrado por 30 dias. Em computador emprestado, use <b>Sair deste aparelho</b> no menu ☰.</p>' },
    { id: 'quem', p: 'Não sou eu que estou usando', lugares: ['inicio', 'equipe'], chaves: 'trocar usuario nao sou eu outra pessoa nome',
      r: '<p>Abra o menu ☰ e toque em <b>Trocar de pessoa</b>. Depois é só tocar no seu nome.</p>' },
    { id: 'equipe', p: 'Meu nome não está na lista da equipe', lugares: ['equipe'], chaves: 'nome lista equipe gestora diretor coordenador secretario acesso',
      r: '<p>Fale com o <a href="' + CONTATO + '">Contato Administrativo do Portal SEMEC</a> para incluir o seu nome.</p>' }
  ];

  const tirarAcentos = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  function procurar(texto) {
    const palavras = tirarAcentos(texto).split(/[^a-z0-9]+/).filter((w) => w.length > 2);
    if (!palavras.length) return [];
    return PERGUNTAS.map((q) => {
      const alvo = tirarAcentos(q.p + ' ' + q.chaves);
      return { q, pontos: palavras.reduce((s, w) => s + (alvo.includes(w) ? 1 : 0), 0) };
    }).filter((x) => x.pontos > 0).sort((a, b) => b.pontos - a.pontos).slice(0, 3).map((x) => x.q);
  }

  /* Procurar eventos (os dados vêm da Área da Escola: eventos com certificado, Etapa I e outras instituições) */
  function procurarEventos(texto) {
    const D = AF.D; const E = D.eventosCert || { gerados: [], semProprio: [] };
    const palavras = tirarAcentos(texto).split(/[^a-z0-9/]+/).filter((w) => w.length > 2 && !['tem', 'certificado', 'evento', 'que', 'saiu', 'para', 'dos', 'das', 'com'].includes(w));
    if (!palavras.length) return [];
    const itens = E.gerados.map((g) => ({ nome: g.nome, txt: '<b>Tem certificado próprio.</b> ' + esc(g.info || '') + ' Quem responde: ' + esc(g.responsavel) + '.', ir: '#/eventos' }))
      .concat((E.semProprio || []).map((x) => ({ nome: x, txt: '<b>Entra no certificado da Etapa I</b> (Formação em Rede), no verso, com a data e a carga.', ir: '#/certificados' })))
      .concat((D.externos || []).map((x) => ({ nome: x.evento, txt: '<b style="color:#b71c1c">Não é emitido pela SEMEC.</b> Quem emite: ' + esc(x.quem) + '. ' + esc(x.como || ''), ir: '#/eventos' })));
    return itens.map((it) => ({ it, pontos: palavras.reduce((s, w) => s + (tirarAcentos(it.nome).includes(w) ? 1 : 0), 0) }))
      .filter((x) => x.pontos > 0).sort((a, b) => b.pontos - a.pontos).slice(0, 4).map((x) => x.it);
  }
  function respostaEventos(lista) {
    return 'Achei estes eventos:<ul class="af-ajuda-eventos">' + lista.map((x) => '<li><b>' + esc(x.nome) + '</b><br>' + x.txt + '</li>').join('') + '</ul>' +
      '<p class="af-msg-mais">Participou e não saiu? <a href="#/conferencia" data-ir>Conferência de presença ›</a></p>';
  }

  /* Montagem */
  const botao = document.createElement('button');
  botao.className = 'af-robo'; botao.type = 'button'; botao.setAttribute('aria-expanded', 'false'); botao.setAttribute('aria-controls', 'afAjuda');
  botao.innerHTML = '<img src="' + mascote('ajuda') + '" alt=""><span>Ajuda</span>';
  const janela = document.createElement('section');
  janela.className = 'af-ajuda'; janela.id = 'afAjuda'; janela.hidden = true; janela.setAttribute('role', 'dialog'); janela.setAttribute('aria-label', 'Ajuda do Tangará');
  document.body.append(botao, janela);

  let conversa = []; // [{ quem: 'eu'|'tangara', html }]
  const lugarAtual = () => { const a = document.querySelector('#menu-lateral [aria-current="page"]'); return a ? a.dataset.lugar : 'inicio'; };

  function sugestoes(lista) {
    return '<div class="af-ajuda-sugestoes">' + lista.map((q) => '<button type="button" data-pergunta="' + q.id + '">' + esc(q.p) + '</button>').join('') + '</div>';
  }
  function desenhar() {
    const daTela = PERGUNTAS.filter((q) => q.lugares.includes(lugarAtual())).slice(0, 4);
    const inicio = '<div class="af-msg tangara"><img src="' + mascote('ajuda') + '" alt=""><div>Oi! Sou o Tangará. Toque numa dúvida ou escreva com as suas palavras.</div></div>' +
      sugestoes(daTela.length ? daTela : PERGUNTAS.slice(0, 4));
    janela.innerHTML =
      '<header><img src="' + mascote('ajuda') + '" alt=""><div><strong>Tangará ajuda</strong><span>Respostas rápidas</span></div>' +
      '<button type="button" class="af-ajuda-fechar" aria-label="Fechar a ajuda">×</button></header>' +
      '<div class="af-ajuda-corpo" id="afAjudaCorpo">' + inicio +
        conversa.map((m) => m.quem === 'eu' ? '<div class="af-msg eu"><div>' + esc(m.html) + '</div></div>'
          : '<div class="af-msg tangara"><img src="' + mascote('ajuda') + '" alt=""><div>' + m.html + '</div></div>').join('') +
      '</div>' +
      '<form class="af-ajuda-form"><label class="sr-only" for="afPergunta">Escreva sua dúvida</label>' +
      '<input id="afPergunta" type="text" autocomplete="off" placeholder="Escreva sua dúvida ou o nome de um evento…"><button type="submit">Enviar</button></form>' +
      '<p class="af-ajuda-todas"><button type="button" data-pergunta="evento">Procurar um evento</button> · <button type="button" data-todas>Ver todas as dúvidas</button> · <a href="' + CONTATO + '">Falar com uma pessoa</a></p>';
    const corpo = document.getElementById('afAjudaCorpo'); corpo.scrollTop = corpo.scrollHeight;
  }
  function responder(q) {
    conversa.push({ quem: 'eu', html: q.p });
    conversa.push({ quem: 'tangara', html: q.r + (q.ir ? '<a class="af-msg-ir" href="' + q.ir + '" data-ir>Me leve lá ›</a>' : '') });
    desenhar();
  }
  function abrir() { janela.hidden = false; botao.setAttribute('aria-expanded', 'true'); botao.hidden = true; desenhar(); document.getElementById('afPergunta').focus(); }
  function fechar() { janela.hidden = true; botao.hidden = false; botao.setAttribute('aria-expanded', 'false'); botao.focus(); }

  botao.addEventListener('click', abrir);
  janela.addEventListener('click', (ev) => {
    if (ev.target.closest('.af-ajuda-fechar')) { fechar(); return; }
    const s = ev.target.closest('[data-pergunta]');
    if (s) { responder(PERGUNTAS.find((q) => q.id === s.dataset.pergunta)); return; }
    if (ev.target.closest('[data-todas]')) { conversa.push({ quem: 'tangara', html: 'Estas são todas as dúvidas que eu sei responder:' + sugestoes(PERGUNTAS) }); desenhar(); return; }
    if (ev.target.closest('[data-ir]')) { if (window.matchMedia('(max-width: 719px)').matches) fechar(); }
  });
  janela.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const campo = document.getElementById('afPergunta'); const t = campo.value.trim(); if (!t) return;
    const achou = procurar(t);
    const eventos = procurarEventos(t);
    conversa.push({ quem: 'eu', html: t });
    if (eventos.length && (!achou.length || eventos.length && /evento|palestra|semin|encontro|forma|\d{2}\//i.test(t) || achou[0].id === 'evento')) {
      conversa.push({ quem: 'tangara', html: respostaEventos(eventos) + (achou.length && achou[0].id !== 'evento' ? '<p class="af-msg-mais">Ou era isto?</p>' + sugestoes(achou.slice(0, 2)) : '') });
    } else if (achou.length) {
      const q = achou[0];
      conversa.push({ quem: 'tangara', html: q.r + (q.ir ? '<a class="af-msg-ir" href="' + q.ir + '" data-ir>Me leve lá ›</a>' : '') +
        (achou.length > 1 ? '<p class="af-msg-mais">Era outra coisa?</p>' + sugestoes(achou.slice(1)) : '') });
    } else {
      conversa.push({ quem: 'tangara', html: 'Não entendi bem. Tente com outras palavras, toque em <b>Ver todas as dúvidas</b> ou <a href="' + CONTATO + '">fale com o Contato Administrativo do Portal SEMEC</a>.' });
    }
    desenhar(); document.getElementById('afPergunta').focus();
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !janela.hidden) fechar(); });
  window.addEventListener('hashchange', () => { if (!janela.hidden) desenhar(); });
})(window.AF);
