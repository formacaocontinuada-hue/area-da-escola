/*
  ÁREA DA ESCOLA — Gerador de Horário Escolar (SPA).

  A tela fala com a internet? Não. Ela usa a base de demonstração de
  js/horario-dados.js, monta o horário com js/horario-motor.js e guarda a
  prévia neste navegador quando a pessoa pede.

  Em produção a leitura da base e a publicação passam pelo Apps Script; o
  contrato de dados está documentado em ENTREGA-GERADOR-HORARIO.md.
*/
(function (AF) {
  'use strict';

  const Motor = window.HorarioMotor;
  const Exemplo = window.HorarioExemplo;
  if (!Motor || !Exemplo) return;

  const chaveLocal = () => 'ae-horario-previa-' + ((AF.acesso && AF.acesso.escola) || 'teste');
  const VERSAO_ARQUIVO = 1;

  const ABAS = [
    { id: 'grade', rotulo: 'Grade' },
    { id: 'professores', rotulo: 'Professores' },
    { id: 'espacos', rotulo: 'Espaços' },
    { id: 'rede', rotulo: 'Rede' },
    { id: 'conferencia', rotulo: 'Conferência' },
    { id: 'ajustes', rotulo: 'Ajustes' }
  ];

  function topoTela(exemplo) {
    const faltas = AF.horarioFaltas ? AF.horarioFaltas() : [];
    if (!exemplo) return AF.guia('calendario-escolar-01', 'Aqui o <b>horário da ' + AF.esc(AF.D.escola || 'escola') + '</b> é montado com o cadastro da escola. Clique em <b>Gerar horário</b>, confira e ajuste. Para mudar turmas, professores ou aulas, use o <b>cadastro</b>.') +
      (faltas.length ? '<div class="notice is-warning"><div><strong>Antes de gerar, confira o cadastro</strong><span>' + faltas.map(AF.esc).join(' ') + '</span></div></div>' : '') +
      '<div class="af-acoes-linha hc-topo-acoes"><a class="button button-ghost" href="#/horario-cadastro">Abrir o cadastro do horário</a></div>';
    return AF.guia('calendario-escolar-01', 'Para montar o horário da escola, primeiro faça o <b>cadastro</b>: horário do sino, turmas, professores e aulas de cada turma. Leva poucos minutos.') +
      '<div class="notice is-warning"><div><strong>O que falta no cadastro</strong><span>' + faltas.map(AF.esc).join(' ') + '</span></div></div>' +
      '<div class="af-acoes-linha hc-topo-acoes"><a class="button button-primary" href="#/horario-cadastro">Fazer o cadastro do horário ›</a></div>' +
      '<div class="notice"><div><strong>Exemplo para conhecer</strong><span>Abaixo há um horário de exemplo, com escolas e pessoas fictícias, só para ver como funciona.</span></div></div>';
  }

  const TELA = `

    <p class="alert is-success" id="mensagem" role="status" aria-live="polite" hidden></p>

    <div id="resumo-geral" aria-label="Resumo do horário"></div>

    <div class="tabs" role="tablist" aria-label="Seções do gerador de horário">
      ${ABAS.map((a) => `<button class="button ${a.id === 'grade' ? 'button-primary' : 'button-ghost'}" type="button" role="tab" id="aba-${a.id}" data-aba="${a.id}" aria-selected="${a.id === 'grade' ? 'true' : 'false'}" aria-controls="painel-${a.id}">${a.rotulo}</button>`).join('')}
    </div>

    <!-- ===== GRADE ===== -->
    <section class="panel" role="tabpanel" id="painel-grade" aria-labelledby="aba-grade" data-painel="grade">
      <div class="panel-heading">
        <div>
          <p class="kicker">Grade semanal</p>
          <h2>Horário da turma</h2>
        </div>
        <span id="grade-status">Nenhum horário gerado</span>
      </div>

      <div class="horario-toolbar">
        <label class="field field-inline"><span>Escola</span><select id="filtro-escola"></select></label>
        <label class="field field-inline"><span>Turma</span><select id="filtro-turma"></select></label>
        <div class="horario-acoes">
          <button class="button button-primary" type="button" id="btn-gerar">Gerar horário</button>
          <button class="button button-ghost" type="button" id="btn-limpar">Limpar</button>
          <button class="button button-ghost" type="button" id="btn-imprimir">Imprimir</button>
          <button class="button button-ghost" type="button" id="btn-csv">Baixar CSV</button>
        </div>
      </div>

      <p class="meta" id="grade-resumo">Escolha a escola e a turma. Depois clique em Gerar horário.</p>
      <div id="grade-wrap"></div>
      <div class="legenda" id="legenda-grade" aria-label="Legenda dos componentes"></div>

      <section class="editor-aula" id="editor-aula" aria-labelledby="editor-titulo" hidden>
        <div class="panel-heading">
          <div>
            <p class="kicker">Aula selecionada</p>
            <h3 id="editor-titulo">Ajustar aula</h3>
          </div>
          <button class="button button-ghost" type="button" id="btn-fechar-editor">Fechar</button>
        </div>
        <div class="ficha-resumo" id="editor-info"></div>
        <div class="horario-toolbar">
          <label class="field field-inline"><span>Dia</span><select id="editor-dia"></select></label>
          <label class="field field-inline"><span>Aula</span><select id="editor-periodo"></select></label>
          <div class="horario-acoes">
            <button class="button button-primary" type="button" id="btn-mover">Mover ou trocar</button>
            <button class="button button-ghost" type="button" id="btn-fixar">Fixar nesta posição</button>
          </div>
        </div>
        <p class="meta">A aula fixada continua no lugar quando você gerar o horário de novo. Se o horário de destino já tiver aula, as duas são trocadas. Para trocar de professor ou de espaço, ajuste a necessidade da turma.</p>
      </section>

      <p class="meta">Clique em uma aula da grade para trocar o dia ou o horário e fixar a posição.</p>
    </section>

    <!-- ===== PROFESSORES ===== -->
    <section class="panel" role="tabpanel" id="painel-professores" aria-labelledby="aba-professores" data-painel="professores" hidden>
      <div class="panel-heading">
        <div>
          <p class="kicker">Professores</p>
          <h2>Agenda de cada professor</h2>
        </div>
        <span>Inclui quem atende mais de uma escola</span>
      </div>
      <div class="horario-toolbar">
        <label class="field field-inline"><span>Professor</span><select id="filtro-professor"></select></label>
      </div>
      <div class="ficha-resumo" id="professor-resumo"></div>
      <div id="professor-grade"></div>
      <p class="meta">As janelas livres aparecem como “Livre”. O gerador tenta reduzir janelas e trocas de escola no mesmo dia.</p>
    </section>

    <!-- ===== ESPAÇOS ===== -->
    <section class="panel" role="tabpanel" id="painel-espacos" aria-labelledby="aba-espacos" data-painel="espacos" hidden>
      <div class="panel-heading">
        <div>
          <p class="kicker">Espaços</p>
          <h2>Quadra, informática, biblioteca e projetos</h2>
        </div>
        <span>Uma turma por espaço em cada horário</span>
      </div>
      <div class="horario-toolbar">
        <label class="field field-inline"><span>Espaço</span><select id="filtro-espaco"></select></label>
      </div>
      <div class="ficha-resumo" id="espaco-resumo"></div>
      <div id="espaco-grade"></div>
      <p class="meta">A sala comum de cada turma não aparece aqui: ela acompanha a turma e não é compartilhada.</p>
    </section>

    <!-- ===== REDE ===== -->
    <section class="panel" role="tabpanel" id="painel-rede" aria-labelledby="aba-rede" data-painel="rede" hidden>
      <div class="panel-heading">
        <div>
          <p class="kicker">Rede</p>
          <h2>Professores que atuam em mais de uma escola</h2>
        </div>
        <span>Conflito de professor é conferido entre todas as escolas</span>
      </div>
      <div id="rede-resumo"></div>
      <div id="rede-tabela"></div>
      <p class="meta">Ao mudar de escola no mesmo dia, o professor precisa de tempo de deslocamento. O gerador não coloca aulas coladas em prédios diferentes.</p>
    </section>

    <!-- ===== CONFERÊNCIA ===== -->
    <section class="panel" role="tabpanel" id="painel-conferencia" aria-labelledby="aba-conferencia" data-painel="conferencia" hidden>
      <div class="panel-heading">
        <div>
          <p class="kicker">Conferência</p>
          <h2>O que precisa de atenção</h2>
        </div>
        <button class="button button-primary" type="button" id="btn-conferir">Conferir de novo</button>
      </div>
      <div id="conferencia-resumo"></div>
      <div id="conferencia-lista"></div>
      <div id="carga-turmas"></div>
      <div id="conferencia-metricas"></div>
    </section>

    <!-- ===== AJUSTES ===== -->
    <section class="panel" role="tabpanel" id="painel-ajustes" aria-labelledby="aba-ajustes" data-painel="ajustes" hidden>
      <div class="panel-heading">
        <div>
          <p class="kicker">Ajustes</p>
          <h2>Regras e dados</h2>
        </div>
        <span>As regras valem para a próxima geração</span>
      </div>

      <div class="ajustes-grade">
        <section class="ajustes-bloco" aria-labelledby="regras-titulo">
          <h3 id="regras-titulo">Regras do gerador</h3>
          <div class="ajustes-campos">
            <label class="field"><span>Semente do sorteio</span><input type="number" id="regra-seed" min="1" step="1" value="2027"></label>
            <label class="field"><span>Deslocamento entre escolas (min)</span><input type="number" id="regra-deslocamento" min="0" step="5" value="15"></label>
            <label class="field"><span>Máximo de aulas seguidas</span><input type="number" id="regra-seguidas" min="1" max="8" step="1" value="4"></label>
            <label class="field"><span>Tentativas de geração</span><input type="number" id="regra-tentativas" min="1" max="200" step="1" value="40"></label>
          </div>
          <div class="ajustes-opcoes">
            <label class="check"><input type="checkbox" id="regra-repeticao" checked><span>Espalhar o mesmo componente na semana<small>Evita duas aulas iguais no mesmo dia quando há horário suficiente.</small></span></label>
            <label class="check"><input type="checkbox" id="regra-janelas" checked><span>Reduzir janelas livres<small>Tenta manter as aulas do professor em sequência.</small></span></label>
            <label class="check"><input type="checkbox" id="regra-escola" checked><span>Preferir uma escola por dia<small>Diminui o deslocamento do professor entre prédios.</small></span></label>
          </div>
          <div class="horario-acoes">
            <button class="button button-primary" type="button" id="btn-gerar-ajustes">Gerar com estas regras</button>
            <button class="button button-ghost" type="button" id="btn-restaurar-regras">Restaurar regras sugeridas</button>
          </div>
        </section>

        <section class="ajustes-bloco" aria-labelledby="dados-titulo">
          <h3 id="dados-titulo">Dados usados</h3>
          <div id="dados-resumo"></div>
          <p class="meta" id="dados-nota"></p>
        </section>

        <section class="ajustes-bloco" aria-labelledby="previa-titulo">
          <h3 id="previa-titulo">Guardar o horário</h3>
          <p class="meta">Guarda o horário montado para abrir depois. Não publica para as famílias.</p>
          <div class="horario-acoes">
            <button class="button button-primary" type="button" id="btn-salvar-local">Guardar horário</button>
            <button class="button button-ghost" type="button" id="btn-carregar-local">Abrir horário guardado</button>
            <button class="button button-ghost" type="button" id="btn-apagar-local">Apagar horário guardado</button>
          </div>
          <p class="meta" id="local-status" role="status" aria-live="polite"></p>
        </section>

        <section class="ajustes-bloco" aria-labelledby="arquivo-titulo">
          <h3 id="arquivo-titulo">Arquivo do horário</h3>
          <p class="meta">O arquivo JSON guarda aulas, regras e semente. Pode ser conferido em outro computador com a mesma base.</p>
          <div class="horario-acoes">
            <button class="button button-primary" type="button" id="btn-exportar">Baixar JSON</button>
            <label class="button button-ghost" for="arquivo-importar">Importar JSON</label>
            <input class="entrada-arquivo" type="file" id="arquivo-importar" accept="application/json,.json">
          </div>
        </section>

      </div>
    </section>
  `;

  AF.TELAS.horario = () => ({
    titulo: 'Gerador de horário',
    lugar: 'horario',
    caminho: [['Gerador de horário']],
    html: topoTela(!(AF.horarioBase && AF.horarioBase())) + TELA,
    depois: () => {
      const base = AF.horarioBase ? AF.horarioBase() : null;
      const marca = base ? JSON.stringify(base) : 'exemplo';
      if (!controlador || controlador.marca !== marca) { controlador = criarControlador(base); controlador.marca = marca; }
      controlador.montar();
      if (AF.horarioCarregar) AF.horarioCarregar().then((trouxe) => { if (trouxe) AF.desenhar(true); });
    }
  });

  let controlador = null;

  function criarControlador(base) {
    const exemplo = !base;
    const dados = base || Exemplo.criar();
    const idx = Motor.indexar(dados);
    const estado = {
      aulas: [],
      resultado: null,
      conferencia: null,
      regras: Motor.normalizarRegras(dados.regras),
      seed: 2027,
      escolaId: dados.escolas[0].id,
      turmaId: '',
      professorId: '',
      espacoId: '',
      aulaSelecionadaId: null,
      gerado: false,
      aba: 'grade'
    };

    /* ---------- peças simples ---------- */
    function porId(id) { return document.getElementById(id); }

    function el(tag, classe, texto) {
      const node = document.createElement(tag);
      if (classe) node.className = classe;
      if (texto !== undefined && texto !== null) node.textContent = texto;
      return node;
    }

    function limpar(node) { if (node) node.replaceChildren(); }

    function juntar(pai, filhos) { (filhos || []).forEach((filho) => { if (filho) pai.appendChild(filho); }); return pai; }

    function vazio(titulo, texto) { return juntar(el('div', 'empty'), [el('strong', '', titulo), el('span', '', texto)]); }

    function mensagem(texto, tipo) {
      const caixa = porId('mensagem');
      if (!caixa) return;
      caixa.className = 'alert' + (tipo === 'sucesso' ? ' is-success' : tipo === 'erro' ? ' is-error' : '');
      caixa.textContent = texto;
      caixa.hidden = !texto;
    }

    function nomeTurma(id) { return (idx.turmas[id] || {}).nome || 'Turma'; }
    function nomeComponente(id) { return (idx.componentes[id] || {}).nome || 'Componente'; }
    function siglaComponente(id) { return (idx.componentes[id] || {}).sigla || '?'; }
    function nomeProfessor(id) { return (idx.professores[id] || {}).nome || 'Professor'; }
    function curtoProfessor(id) { return (idx.professores[id] || {}).curto || nomeProfessor(id); }
    function nomeEspaco(id) { return (idx.espacos[id] || {}).nome || 'Espaço'; }
    function turnoDaTurma(turma) { const escola = idx.escolas[turma.escolaId]; return escola && escola.turnos ? escola.turnos[turma.turno] : null; }
    function ordenarAulas(a, b) {
      const diaA = dados.dias.findIndex((d) => d.id === a.dia);
      const diaB = dados.dias.findIndex((d) => d.id === b.dia);
      if (diaA !== diaB) return diaA - diaB;
      if (Number(a.periodo) !== Number(b.periodo)) return Number(a.periodo) - Number(b.periodo);
      return nomeTurma(a.turmaId).localeCompare(nomeTurma(b.turmaId));
    }
    function aulasOrdenadas(lista) { return (lista || []).slice().sort(ordenarAulas); }
    function diaNome(id) { const dia = idx.dias[id]; return dia ? dia.nome : id; }
    function diaCurto(id) { const dia = idx.dias[id]; return dia ? dia.curto : id; }
    function periodoTexto(periodo) { return Number(periodo) + 'ª aula'; }
    function pill(texto, classe) { return el('span', 'pill ' + (classe || 'pill-info'), texto); }
    function chipsEscolas(escolaIds) {
      const caixa = el('span', 'chips');
      (escolaIds || []).forEach((id) => { caixa.appendChild(pill((idx.escolas[id] || {}).curto || id, 'pill-info')); });
      return caixa;
    }

    /* ---------- faixa de resumo ---------- */
    function faixaResumo(itens, colunas) {
      const faixa = el('div', 'summary-strip');
      faixa.style.setProperty('--summary-columns', String(colunas || 4));
      itens.forEach((item) => {
        const bloco = el('div', 'summary-item');
        if (item.classe) bloco.className += ' ' + item.classe;
        bloco.appendChild(el('strong', '', String(item.valor)));
        bloco.appendChild(el('span', '', item.rotulo));
        faixa.appendChild(bloco);
      });
      return faixa;
    }

    function renderResumoGeral() {
      const alvo = porId('resumo-geral');
      limpar(alvo);
      const c = estado.conferencia;
      const resumo = c ? c.resumo : null;
      alvo.appendChild(faixaResumo([
        { valor: estado.gerado ? estado.aulas.length : '—', rotulo: 'Aulas na grade' },
        { valor: resumo ? resumo.faltando : '—', rotulo: 'Aulas faltando' },
        { valor: resumo ? resumo.conflitos : '—', rotulo: 'Conflitos encontrados' },
        { valor: resumo ? resumo.qualidade + '/100' : '—', rotulo: 'Nota de organização' }
      ], 4));
    }

    /* ---------- tabela ---------- */
    function construirTabela(slots, diaIds, celula, tituloTabela) {
      const rolagem = el('div', 'grade-scroll');
      const tabela = el('table', 'grade-table');
      const legenda = el('caption', 'sr-only', tituloTabela || 'Horário semanal');
      const thead = el('thead');
      const linhaCabecalho = el('tr');
      const thCab = el('th', 'grade-canto', 'Dia');
      thCab.scope = 'col';
      linhaCabecalho.appendChild(thCab);
      slots.forEach((slot) => {
        const th = el('th', 'grade-hora');
        th.scope = 'col';
        th.appendChild(el('strong', '', periodoTexto(slot.periodo)));
        th.appendChild(el('small', '', slot.inicio + '–' + slot.fim));
        linhaCabecalho.appendChild(th);
      });
      thead.appendChild(linhaCabecalho);
      const tbody = el('tbody');
      diaIds.forEach((diaId) => {
        const tr = el('tr');
        const th = el('th', 'grade-dia');
        th.scope = 'row';
        th.textContent = diaNome(diaId);
        tr.appendChild(th);
        slots.forEach((slot) => {
          const td = el('td', 'grade-celula');
          const conteudo = celula(diaId, slot);
          if (conteudo) td.appendChild(conteudo);
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
      juntar(tabela, [legenda, thead, tbody]);
      rolagem.appendChild(tabela);
      return rolagem;
    }

    function celulaAula(aula, opcoes) {
      opcoes = opcoes || {};
      const comp = idx.componentes[aula.componenteId] || {};
      const botao = el('button', 'grade-aula');
      botao.type = 'button';
      botao.dataset.aulaId = aula.id;
      botao.style.setProperty('--cor', comp.cor || '#1767ad');
      botao.style.setProperty('--cor-clara', comp.corClara || '#eef5fc');
      botao.appendChild(el('strong', 'grade-aula-sigla', comp.sigla || '?'));
      if (opcoes.mostrarTurma) botao.appendChild(el('span', 'grade-aula-turma', nomeTurma(aula.turmaId)));
      else botao.appendChild(el('span', 'grade-aula-prof', curtoProfessor(aula.professorId)));
      const detalhe = opcoes.mostrarEspaco === false ? nomeTurma(aula.turmaId) : nomeEspaco(aula.espacoId);
      botao.appendChild(el('small', 'grade-aula-espaco', detalhe));
      if (aula.fixa) {
        const fixa = el('span', 'grade-aula-fixa', 'fixada');
        fixa.title = 'Esta aula não muda quando o horário é gerado de novo.';
        botao.appendChild(fixa);
      }
      botao.setAttribute('aria-label',
        nomeComponente(aula.componenteId) + ', ' + nomeTurma(aula.turmaId) + ', ' +
        nomeProfessor(aula.professorId) + ', ' + nomeEspaco(aula.espacoId) + ', ' +
        diaNome(aula.dia) + ', ' + periodoTexto(aula.periodo)
      );
      botao.addEventListener('click', () => opcoes.aoClicar(aula));
      return botao;
    }

    function celulaLivre(texto) { return el('div', 'grade-vazia', texto || 'Livre'); }

    function legendaComponentes(lista) {
      const vistos = Object.create(null);
      const caixa = el('div', 'legenda');
      lista.forEach((aula) => {
        if (vistos[aula.componenteId]) return;
        vistos[aula.componenteId] = true;
        const comp = idx.componentes[aula.componenteId] || {};
        const item = el('span', 'legenda-item');
        const marca = el('span', 'legenda-cor');
        marca.style.background = comp.cor || '#1767ad';
        item.appendChild(marca);
        item.appendChild(document.createTextNode(comp.nome || aula.componenteId));
        caixa.appendChild(item);
      });
      return caixa;
    }

    /* ---------- grade ---------- */
    function renderGrade() {
      const wrap = porId('grade-wrap');
      limpar(wrap);
      const turma = idx.turmas[estado.turmaId];
      const status = porId('grade-status');
      const resumo = porId('grade-resumo');

      if (!turma) {
        resumo.textContent = 'Escolha uma turma para ver o horário.';
        status.textContent = 'Nenhum horário gerado';
        wrap.appendChild(vazio('Turma não escolhada', 'Selecione a escola e a turma nos campos acima.'));
        porId('legenda-grade').replaceChildren();
        return;
      }

      const escola = idx.escolas[turma.escolaId];
      const turno = turnoDaTurma(turma);
      const slots = Motor.slotsTurno(turno);
      const lista = aulasOrdenadas(estado.aulas.filter((a) => a.turmaId === turma.id));
      const capacidade = turno.aulas * dados.dias.length;

      resumo.textContent = escola.nome + ' · ' + turma.nome + ' · ' + turno.nome + ' · ' + lista.length + ' de ' + capacidade + ' horários preenchidos';

      if (!estado.gerado) {
        status.textContent = 'Nenhum horário gerado';
        wrap.appendChild(vazio('Horário ainda não montado', 'Clique em Gerar horário para montar a semana desta turma e das demais escolas.'));
        porId('legenda-grade').replaceChildren();
        return;
      }

      status.textContent = lista.length + ' aula(s) nesta turma';
      wrap.appendChild(construirTabela(slots, dados.dias.map((d) => d.id), (dia, slot) => {
        let aula = null;
        lista.forEach((item) => { if (item.dia === dia && Number(item.periodo) === Number(slot.periodo)) aula = item; });
        if (!aula) return celulaLivre('Livre');
        return celulaAula(aula, { aoClicar: (selecionada) => selecionarAula(selecionada.id) });
      }, 'Horário da turma ' + turma.nome + ' em ' + escola.nome));

      const legenda = porId('legenda-grade');
      limpar(legenda);
      const nova = legendaComponentes(lista);
      while (nova.firstChild) legenda.appendChild(nova.firstChild);
    }

    /* ---------- edição manual ---------- */
    function selecionarAula(id) { estado.aulaSelecionadaId = id; renderEditor(); }

    function aulaSelecionada() {
      let encontrada = null;
      estado.aulas.forEach((a) => { if (a.id === estado.aulaSelecionadaId) encontrada = a; });
      return encontrada;
    }

    function renderEditor() {
      const painel = porId('editor-aula');
      const aula = aulaSelecionada();
      if (!aula) { painel.hidden = true; return; }
      painel.hidden = false;
      const comp = idx.componentes[aula.componenteId] || {};
      const turma = idx.turmas[aula.turmaId];
      const info = porId('editor-info');
      limpar(info);
      info.appendChild(juntar(el('div', 'ficha-linha'), [
        el('strong', '', comp.nome || 'Componente'),
        pill(aula.fixa ? 'Fixada' : 'Livre para mudar', aula.fixa ? 'pill-waiting' : 'pill-ok')
      ]));
      info.appendChild(el('span', '', turma.nome + ' · ' + nomeProfessor(aula.professorId) + ' · ' + nomeEspaco(aula.espacoId)));
      info.appendChild(el('span', '', diaNome(aula.dia) + ', ' + periodoTexto(aula.periodo)));

      const selectDia = porId('editor-dia');
      limpar(selectDia);
      dados.dias.forEach((dia) => { selectDia.appendChild(new Option(dia.nome, dia.id)); });
      selectDia.value = aula.dia;

      const selectPeriodo = porId('editor-periodo');
      limpar(selectPeriodo);
      const slots = Motor.slotsTurno(turnoDaTurma(turma));
      slots.forEach((slot) => { selectPeriodo.appendChild(new Option(periodoTexto(slot.periodo) + ' (' + slot.inicio + '–' + slot.fim + ')', String(slot.periodo))); });
      selectPeriodo.value = String(aula.periodo);

      porId('btn-fixar').textContent = aula.fixa ? 'Soltar desta posição' : 'Fixar nesta posição';
    }

    function moverSelecionada() {
      const aula = aulaSelecionada();
      if (!aula) return;
      const dia = porId('editor-dia').value;
      const periodo = Number(porId('editor-periodo').value);
      const resultado = Motor.mover(dados, estado.aulas, aula.id, dia, periodo, { regras: estado.regras });
      if (!resultado.ok) { mensagem(resultado.erro, 'erro'); return; }
      estado.aulas = resultado.aulas;
      estado.gerado = true;
      conferir();
      renderTudo();
      mensagem(resultado.trocada
        ? 'Aulas trocadas de horário. As duas posições ficaram fixadas.'
        : 'Aula movida para ' + diaNome(dia) + ', ' + periodoTexto(periodo) + '. A posição ficou fixada.', 'sucesso');
    }

    function alternarFixa() {
      const aula = aulaSelecionada();
      if (!aula) return;
      estado.aulas = estado.aulas.map((a) => {
        if (a.id !== aula.id) return a;
        const copia = Object.assign({}, a);
        copia.fixa = !a.fixa;
        return copia;
      });
      const nova = aulaSelecionada();
      renderTudo();
      mensagem(nova.fixa
        ? 'Aula fixada. Ela será mantida na próxima geração.'
        : 'Aula liberada. Ela pode mudar na próxima geração.', 'sucesso');
    }

    /* ---------- professores ---------- */
    function renderProfessores() {
      const select = porId('filtro-professor');
      if (!select.options.length) {
        dados.professores.forEach((p) => { select.appendChild(new Option(p.nome + ' (' + p.curto + ')', p.id)); });
      }
      if (!estado.professorId) estado.professorId = dados.professores[0].id;
      select.value = estado.professorId;

      const professor = idx.professores[estado.professorId];
      const ficha = porId('professor-resumo');
      const wrap = porId('professor-grade');
      limpar(ficha);
      limpar(wrap);
      if (!professor) return;

      const lista = aulasOrdenadas(estado.aulas.filter((a) => a.professorId === professor.id));
      const escolas = [];
      let janelas = 0;
      dados.dias.forEach((dia) => {
        const doDia = lista.filter((a) => a.dia === dia.id);
        if (!doDia.length) return;
        const periodos = doDia.map((a) => Number(a.periodo));
        janelas += Math.max(0, Math.max.apply(null, periodos) - Math.min.apply(null, periodos) + 1 - periodos.length);
      });
      lista.forEach((a) => {
        const turma = idx.turmas[a.turmaId];
        if (turma && escolas.indexOf(turma.escolaId) === -1) escolas.push(turma.escolaId);
      });

      ficha.appendChild(juntar(el('div', 'ficha-linha'), [
        el('strong', '', professor.nome),
        pill(professor.maxSemana + ' aulas/semana no máximo', 'pill-info')
      ]));
      ficha.appendChild(juntar(el('div', 'ficha-linha'), [
        el('span', '', lista.length + ' aula(s) na grade'),
        chipsEscolas(escolas)
      ]));
      const disp = el('div', 'chips');
      (professor.disponibilidade || []).forEach((janela) => {
        const escola = idx.escolas[janela.escolaId] || {};
        const turno = escola.turnos && escola.turnos[janela.turno] ? escola.turnos[janela.turno].nome : janela.turno;
        disp.appendChild(pill((escola.curto || janela.escolaId) + ' · ' + turno + ' · ' +
          janela.dias.map((d) => diaCurto(d)).join(', '), 'pill-muted'));
      });
      ficha.appendChild(disp);
      ficha.appendChild(el('span', 'meta', janelas ? janelas + ' janela(s) livre(s) na semana.' : 'Sem janelas livres na semana.'));

      if (!estado.gerado) { wrap.appendChild(vazio('Agenda ainda não montada', 'Gere o horário para ver a semana deste professor.')); return; }
      if (!lista.length) { wrap.appendChild(vazio('Sem aulas nesta grade', 'Este professor está disponível, mas não recebeu aulas na geração atual.')); return; }

      const slots = Motor.slotsTurno({ aulas: 5, inicio: '07:00', duracao: 50, intervaloApos: 3, intervaloMin: 20 });
      wrap.appendChild(construirTabela(slots, dados.dias.map((d) => d.id), (dia, slot) => {
        const encontradas = lista.filter((a) => a.dia === dia && Number(a.periodo) === Number(slot.periodo));
        if (!encontradas.length) return celulaLivre('Livre');
        const caixa = el('div', 'grade-empilhada');
        encontradas.forEach((aula) => {
          const turma = idx.turmas[aula.turmaId];
          const escola = idx.escolas[turma.escolaId] || {};
          const comp = idx.componentes[aula.componenteId] || {};
          const botao = el('button', 'grade-aula');
          botao.type = 'button';
          botao.dataset.aulaId = aula.id;
          botao.style.setProperty('--cor', comp.cor || '#1767ad');
          botao.style.setProperty('--cor-clara', comp.corClara || '#eef5fc');
          botao.appendChild(el('strong', 'grade-aula-sigla', comp.sigla || '?'));
          botao.appendChild(el('span', 'grade-aula-turma', turma.nome));
          botao.appendChild(el('small', 'grade-aula-espaco', (escola.curto || '') + ' · ' + nomeEspaco(aula.espacoId)));
          botao.setAttribute('aria-label', comp.nome + ', ' + turma.nome + ', ' + escola.nome);
          botao.addEventListener('click', () => irParaTurma(turma.escolaId, turma.id));
          caixa.appendChild(botao);
        });
        return caixa;
      }, 'Agenda de ' + professor.nome));
    }

    /* ---------- espaços ---------- */
    function preencherEspacos() {
      const select = porId('filtro-espaco');
      limpar(select);
      dados.escolas.forEach((escola) => {
        const grupo = el('optgroup');
        grupo.label = escola.nome;
        escola.espacos.forEach((espaco) => {
          if (espaco.tipo === 'sala') return;
          grupo.appendChild(new Option(espaco.nome, espaco.id));
        });
        if (grupo.children.length) select.appendChild(grupo);
      });
      const primeiro = select.options.length ? select.options[0].value : '';
      if (!estado.espacoId) estado.espacoId = primeiro;
      select.value = estado.espacoId;
    }

    function renderEspacos() {
      const select = porId('filtro-espaco');
      if (!select.options.length) preencherEspacos();
      select.value = estado.espacoId;
      const espaco = idx.espacos[estado.espacoId];
      const ficha = porId('espaco-resumo');
      const wrap = porId('espaco-grade');
      limpar(ficha);
      limpar(wrap);
      if (!espaco) return;

      const escola = idx.escolas[espaco.escolaId] || {};
      const lista = aulasOrdenadas(estado.aulas.filter((a) => a.espacoId === espaco.id));
      let turno = null;
      const turmas = [];
      lista.forEach((aula) => {
        const turma = idx.turmas[aula.turmaId];
        if (!turma) return;
        if (turmas.indexOf(turma.id) === -1) turmas.push(turma.id);
        if (!turno) turno = turma.turno;
      });
      const capacidade = (turno && escola.turnos && escola.turnos[turno] ? escola.turnos[turno].aulas : 5) * dados.dias.length;

      ficha.appendChild(juntar(el('div', 'ficha-linha'), [
        el('strong', '', espaco.nome),
        pill(Motor.TIPOS_ESPACO[espaco.tipo] || espaco.tipo, 'pill-info')
      ]));
      ficha.appendChild(el('span', '', escola.nome + ' · capacidade ' + espaco.capacidade + ' pessoas'));
      ficha.appendChild(el('span', '', lista.length + ' aula(s) na grade · ' + turmas.length + ' turma(s) atendida(s)'));
      if (estado.gerado) ficha.appendChild(el('span', 'meta', 'Ocupação: ' + Math.round((lista.length / capacidade) * 100) + '% dos horários do turno.'));

      if (!estado.gerado) { wrap.appendChild(vazio('Ocupação ainda não montada', 'Gere o horário para ver quando cada espaço está livre.')); return; }

      const slots = Motor.slotsTurno((turno && escola.turnos[turno]) || { aulas: 5, inicio: '07:00', duracao: 50, intervaloApos: 3, intervaloMin: 20 });
      wrap.appendChild(construirTabela(slots, dados.dias.map((d) => d.id), (dia, slot) => {
        const encontradas = lista.filter((a) => a.dia === dia && Number(a.periodo) === Number(slot.periodo));
        if (!encontradas.length) return celulaLivre('Livre');
        const caixa = el('div', 'grade-empilhada');
        encontradas.forEach((aula) => {
          const comp = idx.componentes[aula.componenteId] || {};
          const botao = el('button', 'grade-aula');
          botao.type = 'button';
          botao.dataset.aulaId = aula.id;
          botao.style.setProperty('--cor', comp.cor || '#1767ad');
          botao.style.setProperty('--cor-clara', comp.corClara || '#eef5fc');
          botao.appendChild(el('strong', 'grade-aula-sigla', comp.sigla || '?'));
          botao.appendChild(el('span', 'grade-aula-turma', nomeTurma(aula.turmaId)));
          botao.appendChild(el('small', 'grade-aula-espaco', curtoProfessor(aula.professorId)));
          botao.setAttribute('aria-label', comp.nome + ', ' + nomeTurma(aula.turmaId) + ', ' + nomeProfessor(aula.professorId));
          botao.addEventListener('click', () => { const turma = idx.turmas[aula.turmaId]; if (turma) irParaTurma(turma.escolaId, turma.id); });
          caixa.appendChild(botao);
        });
        return caixa;
      }, 'Ocupação de ' + espaco.nome));
    }

    /* ---------- rede ---------- */
    function renderRede() {
      const resumo = Motor.resumoRede(dados, estado.aulas);
      const escolas = Object.keys(idx.escolas);
      const aulasCompartilhadas = resumo.compartilhados.reduce((soma, item) => soma + item.aulas, 0);

      const alvoResumo = porId('rede-resumo');
      limpar(alvoResumo);
      alvoResumo.appendChild(faixaResumo([
        { valor: escolas.length, rotulo: 'Escolas na rede' },
        { valor: resumo.compartilhados.length, rotulo: 'Professores compartilhados' },
        { valor: aulasCompartilhadas, rotulo: 'Aulas dadas por eles' },
        { valor: estado.gerado ? 'Conferida' : '—', rotulo: 'Grade entre escolas' }
      ], 4));

      const alvo = porId('rede-tabela');
      limpar(alvo);
      if (!resumo.compartilhados.length) { alvo.appendChild(vazio('Nenhum professor compartilhado', 'Todos os professores da demonstração atuam em uma única escola.')); return; }

      const rolagem = el('div', 'tabela-rolagem');
      const tabela = el('table', 'tabela');
      const thead = el('thead');
      const tr = el('tr');
      ['Professor', 'Escolas', 'Aulas na semana', 'Dias por escola'].forEach((titulo) => {
        const th = el('th', '', titulo);
        th.scope = 'col';
        tr.appendChild(th);
      });
      thead.appendChild(tr);
      const tbody = el('tbody');

      resumo.compartilhados.forEach((item) => {
        const professor = item.professor;
        const aulas = estado.aulas.filter((a) => a.professorId === professor.id);
        const porEscola = Object.create(null);
        aulas.forEach((aula) => {
          const turma = idx.turmas[aula.turmaId];
          if (!turma) return;
          if (!porEscola[turma.escolaId]) porEscola[turma.escolaId] = { dias: [], aulas: 0 };
          if (porEscola[turma.escolaId].dias.indexOf(aula.dia) === -1) porEscola[turma.escolaId].dias.push(aula.dia);
          porEscola[turma.escolaId].aulas += 1;
        });

        const linha = el('tr');
        const tdProfessor = el('td');
        tdProfessor.appendChild(el('strong', '', professor.nome));
        tdProfessor.appendChild(el('small', '', professor.curto + ' · máximo ' + professor.maxSemana + ' aulas'));
        linha.appendChild(tdProfessor);

        const tdEscolas = el('td');
        tdEscolas.appendChild(chipsEscolas(item.escolas));
        linha.appendChild(tdEscolas);

        linha.appendChild(el('td', '', String(aulas.length)));

        const tdDias = el('td');
        item.escolas.forEach((escolaId) => {
          const dadosEscola = porEscola[escolaId] || { dias: [], aulas: 0 };
          const linhaEscola = el('div', 'rede-linha');
          linhaEscola.appendChild(pill((idx.escolas[escolaId] || {}).curto || escolaId, dadosEscola.aulas ? 'pill-ok' : 'pill-muted'));
          linhaEscola.appendChild(el('span', '', dadosEscola.dias.length
            ? dadosEscola.dias.map(diaCurto).join(', ') + ' (' + dadosEscola.aulas + ' aulas)'
            : 'sem aula nesta escola'));
          tdDias.appendChild(linhaEscola);
        });
        linha.appendChild(tdDias);
        tbody.appendChild(linha);
      });

      juntar(tabela, [thead, tbody]);
      rolagem.appendChild(tabela);
      alvo.appendChild(rolagem);
    }

    /* ---------- conferência ---------- */
    function conferir() { estado.conferencia = Motor.validar(dados, estado.aulas, { regras: estado.regras }); }

    function renderConferencia() {
      const resumo = porId('conferencia-resumo');
      const lista = porId('conferencia-lista');
      const carga = porId('carga-turmas');
      const metricas = porId('conferencia-metricas');
      limpar(resumo);
      limpar(lista);
      limpar(carga);
      limpar(metricas);

      const c = estado.conferencia;
      if (!c || !estado.gerado) {
        resumo.appendChild(vazio('Nada para conferir ainda', 'Monte o horário na aba Grade. Depois volte aqui para ver conflitos, aulas faltando e a qualidade da grade.'));
        return;
      }

      resumo.appendChild(faixaResumo([
        { valor: c.resumo.aulas, rotulo: 'Aulas na grade' },
        { valor: c.resumo.previstas, rotulo: 'Aulas previstas' },
        { valor: c.resumo.faltando, rotulo: 'Aulas faltando' },
        { valor: c.resumo.conflitos, rotulo: 'Conflitos' }
      ], 4));

      const altos = c.conflitos.filter((item) => item.gravidade === 'alta');
      if (!c.conflitos.length && !c.faltando.length) {
        lista.appendChild(el('p', 'alert is-success', 'Nenhum conflito e nenhuma aula faltando nas regras conferidas: turma, professor entre escolas, espaço, disponibilidade, carga e deslocamento.'));
      } else {
        if (altos.length) lista.appendChild(el('p', 'alert is-error', altos.length + ' conflito(s) alto(s) precisam ser resolvidos antes de publicar.'));
        else if (c.conflitos.length) lista.appendChild(el('p', 'alert', c.conflitos.length + ' ponto(s) de atenção encontrados. Nenhum impede a publicação.'));
        if (c.conflitos.length) {
          lista.appendChild(el('h3', 'secao-menor', 'Conflitos'));
          const bloco = el('div', 'conflito-lista');
          c.conflitos.slice(0, 80).forEach((item) => {
            const caixa = el('div', 'conflito-item' + (item.gravidade === 'alta' ? ' is-alta' : ''));
            const texto = el('div');
            texto.appendChild(el('strong', '', item.titulo));
            texto.appendChild(el('span', '', item.detalhe));
            caixa.appendChild(texto);
            caixa.appendChild(pill(item.gravidade === 'alta' ? 'Alta' : 'Média', item.gravidade === 'alta' ? 'pill-danger' : 'pill-waiting'));
            bloco.appendChild(caixa);
          });
          if (c.conflitos.length > 80) bloco.appendChild(el('p', 'meta', 'Mostrando os 80 primeiros conflitos de ' + c.conflitos.length + '.'));
          lista.appendChild(bloco);
        }
        if (c.faltando.length) {
          lista.appendChild(el('h3', 'secao-menor', 'Aulas faltando'));
          const blocoFalta = el('div', 'conflito-lista');
          c.faltando.forEach((item) => {
            const caixa = el('div', 'conflito-item');
            const texto = el('div');
            texto.appendChild(el('strong', '', 'Faltam ' + item.quantidade + ' aula(s) de ' + nomeComponente(item.componenteId)));
            texto.appendChild(el('span', '', nomeTurma(item.turmaId) + ' · ' + nomeProfessor(item.professorId)));
            caixa.appendChild(texto);
            caixa.appendChild(pill('Faltando', 'pill-waiting'));
            blocoFalta.appendChild(caixa);
          });
          lista.appendChild(blocoFalta);
        }
      }

      if (estado.resultado && estado.resultado.ignoradas && estado.resultado.ignoradas.length) {
        lista.appendChild(el('h3', 'secao-menor', 'Aulas fixadas que não couberam'));
        const blocoIgnoradas = el('div', 'conflito-lista');
        estado.resultado.ignoradas.forEach((item) => {
          const caixa = el('div', 'conflito-item is-alta');
          const texto = el('div');
          texto.appendChild(el('strong', '', 'Aula fixada ignorada na geração'));
          texto.appendChild(el('span', '', item.motivo));
          caixa.appendChild(texto);
          caixa.appendChild(pill('Alta', 'pill-danger'));
          blocoIgnoradas.appendChild(caixa);
        });
        lista.appendChild(blocoIgnoradas);
      }

      /* carga por turma */
      carga.appendChild(el('h3', 'secao-menor', 'Carga por turma'));
      const rolagem = el('div', 'tabela-rolagem');
      const tabela = el('table', 'tabela');
      const thead = el('thead');
      const cabecalho = el('tr');
      ['Turma', 'Escola', 'Turno', 'Previstas', 'Na grade', 'Faltando', 'Situação'].forEach((titulo) => {
        const th = el('th', '', titulo);
        th.scope = 'col';
        cabecalho.appendChild(th);
      });
      thead.appendChild(cabecalho);
      const tbody = el('tbody');
      dados.turmas.forEach((turma) => {
        const previstas = (idx.necessidadesPorTurma[turma.id] || []).reduce((soma, n) => soma + Number(n.aulas), 0);
        const naGrade = estado.aulas.filter((a) => a.turmaId === turma.id).length;
        const falta = Math.max(0, previstas - naGrade);
        const linha = el('tr');
        linha.appendChild(el('td', '', turma.nome));
        linha.appendChild(el('td', '', (idx.escolas[turma.escolaId] || {}).curto || turma.escolaId));
        linha.appendChild(el('td', '', turnoDaTurma(turma) ? turnoDaTurma(turma).nome : turma.turno));
        linha.appendChild(el('td', '', String(previstas)));
        linha.appendChild(el('td', '', String(naGrade)));
        linha.appendChild(el('td', '', String(falta)));
        const td = el('td');
        td.appendChild(pill(falta ? 'Atenção' : 'Completa', falta ? 'pill-waiting' : 'pill-ok'));
        linha.appendChild(td);
        tbody.appendChild(linha);
      });
      juntar(tabela, [thead, tbody]);
      rolagem.appendChild(tabela);
      carga.appendChild(rolagem);

      /* métricas de qualidade */
      const metricasEl = porId('conferencia-metricas');
      metricasEl.appendChild(el('h3', 'secao-menor', 'Organização da grade'));
      const gradeMetricas = el('div', 'metricas-grade');
      [
        { valor: c.metricas.repetidas, rotulo: 'Componentes repetidos no mesmo dia', explicacao: 'Quanto menor, mais espalhada fica a semana.' },
        { valor: c.metricas.adjacentes, rotulo: 'Aulas iguais em sequência', explicacao: 'Aulas geminadas do mesmo componente.' },
        { valor: c.metricas.janelas, rotulo: 'Janelas livres dos professores', explicacao: 'Horários vazios entre aulas do mesmo turno.' },
        { valor: c.metricas.trocasEscola, rotulo: 'Trocas de escola no mesmo dia', explicacao: 'Cada troca exige deslocamento.' },
        { valor: c.metricas.diasSeguidos, rotulo: 'Dias com mais de 4 aulas', explicacao: 'Pode cansar o professor; a regra de aulas seguidas é conferida à parte.' },
        { valor: c.metricas.professorSobrecarregado, rotulo: 'Dias com mais de 6 aulas', explicacao: 'Acima do comum para um turno.' }
      ].forEach((item) => {
        const caixa = el('div', 'metrica-item');
        caixa.appendChild(el('strong', '', String(item.valor)));
        caixa.appendChild(el('span', '', item.rotulo));
        caixa.appendChild(el('small', '', item.explicacao));
        gradeMetricas.appendChild(caixa);
      });
      metricasEl.appendChild(gradeMetricas);
    }

    /* ---------- ajustes ---------- */
    function preencherFormulario() {
      porId('regra-seed').value = String(estado.seed);
      porId('regra-deslocamento').value = String(estado.regras.deslocamentoMin);
      porId('regra-seguidas').value = String(estado.regras.maxAulasSeguidas);
      porId('regra-tentativas').value = String(estado.regras.tentativas);
      porId('regra-repeticao').checked = Boolean(estado.regras.evitarRepeticaoNoDia);
      porId('regra-janelas').checked = Boolean(estado.regras.evitarJanelas);
      porId('regra-escola').checked = Boolean(estado.regras.preferirMesmaEscola);
    }

    function lerRegrasDoFormulario() {
      const regras = {
        deslocamentoMin: Number(porId('regra-deslocamento').value),
        maxAulasSeguidas: Number(porId('regra-seguidas').value),
        tentativas: Number(porId('regra-tentativas').value),
        evitarRepeticaoNoDia: porId('regra-repeticao').checked,
        evitarJanelas: porId('regra-janelas').checked,
        preferirMesmaEscola: porId('regra-escola').checked
      };
      estado.regras = Motor.normalizarRegras(regras);
      estado.seed = Math.max(1, Math.floor(Number(porId('regra-seed').value) || 2027));
      preencherFormulario();
    }

    function renderDadosResumo() {
      const alvo = porId('dados-resumo');
      limpar(alvo);
      const espacos = dados.escolas.reduce((soma, e) => soma + e.espacos.filter((x) => x.tipo !== 'sala').length, 0);
      const previstas = dados.necessidades.reduce((soma, n) => soma + Number(n.aulas), 0);
      alvo.appendChild(faixaResumo([
        { valor: dados.escolas.length, rotulo: 'Escolas' },
        { valor: dados.turmas.length, rotulo: 'Turmas' },
        { valor: dados.professores.length, rotulo: 'Professores' },
        { valor: espacos, rotulo: 'Espaços compartilhados' }
      ], 4));
      alvo.appendChild(el('p', 'meta', dados.necessidades.length + ' necessidades semanais · ' + previstas + ' aulas previstas · ' + dados.dias.length + ' dias letivos na semana.'));
    }

    /* ---------- local, arquivo ---------- */
    function instantaneo() {
      return {
        versao: VERSAO_ARQUIVO,
        ano: dados.ano,
        demonstracao: exemplo,
        seed: estado.seed,
        regras: Object.assign({}, estado.regras),
        aulas: estado.aulas,
        geradoEm: new Date().toISOString()
      };
    }

    function validarArquivo(obj) {
      if (!obj || typeof obj !== 'object') return 'O arquivo não parece um horário do Portal SEMEC.';
      if (!Array.isArray(obj.aulas)) return 'O arquivo não tem a lista de aulas.';
      if (obj.aulas.length > 3000) return 'O arquivo tem aulas demais para esta demonstração.';
      const vistos = Object.create(null);
      for (let i = 0; i < obj.aulas.length; i += 1) {
        const aula = obj.aulas[i];
        if (!aula || typeof aula !== 'object') return 'Uma das aulas está incompleta.';
        const turma = idx.turmas[aula.turmaId];
        if (!turma) return 'Uma aula aponta para uma turma que não existe nesta base.';
        if (!idx.componentes[aula.componenteId]) return 'Uma aula aponta para um componente que não existe nesta base.';
        if (!idx.professores[aula.professorId]) return 'Uma aula aponta para um professor que não existe nesta base.';
        if (!idx.espacos[aula.espacoId]) return 'Uma aula aponta para um espaço que não existe nesta base.';
        if (!idx.dias[aula.dia]) return 'Uma aula está em um dia que não existe nesta base.';
        const slots = idx.slots[turma.escolaId + '|' + turma.turno] || [];
        if (!slots.some((s) => s.periodo === Number(aula.periodo))) return 'Uma aula está fora dos horários do turno da turma.';
        if (aula.id && vistos[aula.id]) return 'O arquivo tem duas aulas com o mesmo identificador.';
        if (aula.id) vistos[aula.id] = true;
      }
      return '';
    }

    function aplicarArquivo(obj, origem) {
      const erro = validarArquivo(obj);
      if (erro) { mensagem(erro, 'erro'); return false; }
      estado.aulas = obj.aulas.map((aula, indice) => ({
        id: aula.id || 'imp-' + indice + '-' + Date.now(),
        turmaId: aula.turmaId,
        dia: aula.dia,
        periodo: Number(aula.periodo),
        turno: aula.turno || idx.turmas[aula.turmaId].turno,
        componenteId: aula.componenteId,
        professorId: aula.professorId,
        espacoId: aula.espacoId,
        necessidadeId: aula.necessidadeId || '',
        fixa: Boolean(aula.fixa)
      }));
      estado.regras = Motor.normalizarRegras(Object.assign({}, estado.regras, obj.regras || {}));
      estado.seed = Math.max(1, Math.floor(Number(obj.seed) || estado.seed));
      estado.resultado = null;
      estado.gerado = true;
      estado.aulaSelecionadaId = null;
      conferir();
      preencherFormulario();
      renderTudo();
      mensagem(origem + ' carregado. A conferência foi refeita' + (exemplo ? ' nesta base de exemplo.' : '.'), 'sucesso');
      return true;
    }

    function baixar(nome, conteudo, tipo) {
      const blob = new Blob([conteudo], { type: tipo || 'application/json;charset=utf-8' });
      const endereco = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = endereco;
      link.download = nome;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => { URL.revokeObjectURL(endereco); }, 1000);
    }

    function salvarLocal() {
      if (!estado.gerado) { mensagem('Gere o horário antes de guardar.', 'erro'); return; }
      try {
        window.localStorage.setItem(chaveLocal(), JSON.stringify(instantaneo()));
        porId('local-status').textContent = 'Guardado em ' + new Date().toLocaleString('pt-BR') + '.';
        mensagem('Horário guardado. Ele não foi publicado.', 'sucesso');
        if (!exemplo && AF.modoTeste === false && AF.api) AF.api('horario.salvarGrade', { grade: instantaneo() }, null).then(() => mensagem('Horário guardado também na planilha da SEMEC.', 'sucesso'), (e) => { if (!(AF.horarioSemPlanilha && AF.horarioSemPlanilha.test(e.message))) mensagem('Guardei neste aparelho. A planilha ainda não recebeu: ' + e.message, 'erro'); });
      } catch (erro) { mensagem('Não foi possível salvar neste navegador. O armazenamento pode estar cheio ou bloqueado.', 'erro'); }
    }

    function carregarLocal() {
      let bruto = '';
      try { bruto = window.localStorage.getItem(chaveLocal()) || ''; } catch (erro) { bruto = ''; }
      if (!bruto) { mensagem('Ainda não há horário guardado.', 'erro'); return; }
      try {
        aplicarArquivo(JSON.parse(bruto), 'Horário guardado');
        porId('local-status').textContent = 'Horário guardado aberto.';
      } catch (erro) { mensagem('O horário guardado está ilegível. Guarde outro.', 'erro'); }
    }

    function apagarLocal() {
      try {
        window.localStorage.removeItem(chaveLocal());
        porId('local-status').textContent = 'Horário guardado apagado.';
        mensagem('Horário guardado apagado.', 'sucesso');
      } catch (erro) { mensagem('Não consegui apagar o horário guardado.', 'erro'); }
    }

    /* ---------- geração ---------- */
    function gerar() {
      lerRegrasDoFormulario();
      const botao = porId('btn-gerar');
      const botaoAjustes = porId('btn-gerar-ajustes');
      botao.disabled = true;
      botaoAjustes.disabled = true;
      botao.textContent = 'Montando...';
      mensagem('Montando o horário com as regras escolhidas. Isso pode levar alguns segundos.', '');

      setTimeout(() => {
        const inicio = Date.now();
        const fixas = estado.aulas.filter((a) => a.fixa);
        const resultado = Motor.gerar(dados, { seed: estado.seed, regras: estado.regras, fixas: fixas });
        estado.aulas = resultado.aulas;
        estado.resultado = resultado;
        estado.gerado = true;
        estado.aulaSelecionadaId = null;
        conferir();
        renderTudo();

        botao.disabled = false;
        botaoAjustes.disabled = false;
        botao.textContent = 'Gerar horário';

        const segundos = ((Date.now() - inicio) / 1000).toFixed(1).replace('.', ',');
        let texto = 'Horário montado em ' + segundos + 's: ' + resultado.aulas.length + ' aulas, ' + resultado.faltandoTotal + ' faltando, ' + resultado.conflitosTotal + ' conflito(s) e nota ' + resultado.qualidade + '/100.';
        if (resultado.ignoradas.length) texto += ' ' + resultado.ignoradas.length + ' aula(s) fixada(s) não coube(ram) e foram ignoradas.';
        mensagem(texto, resultado.conflitosTotal || resultado.faltandoTotal ? 'erro' : 'sucesso');
      }, 40);
    }

    let limpezaPendente = false;
    let temporizadorLimpeza = null;

    function limparHorario() {
      const botao = porId('btn-limpar');
      if (estado.gerado && !limpezaPendente) {
        limpezaPendente = true;
        botao.textContent = 'Confirmar limpeza';
        mensagem('Clique de novo em Confirmar limpeza para apagar a grade. As aulas fixadas também serão perdidas.', '');
        clearTimeout(temporizadorLimpeza);
        temporizadorLimpeza = setTimeout(() => { limpezaPendente = false; botao.textContent = 'Limpar'; }, 8000);
        return;
      }
      clearTimeout(temporizadorLimpeza);
      limpezaPendente = false;
      botao.textContent = 'Limpar';
      estado.aulas = [];
      estado.resultado = null;
      estado.conferencia = null;
      estado.gerado = false;
      estado.aulaSelecionadaId = null;
      renderTudo();
      mensagem('Horário limpo. Os dados do cadastro continuam carregados.', 'sucesso');
    }

    /* ---------- navegação ---------- */
    function irParaTurma(escolaId, turmaId) {
      estado.escolaId = escolaId;
      estado.turmaId = turmaId;
      porId('filtro-escola').value = escolaId;
      preencherTurmas();
      porId('filtro-turma').value = turmaId;
      ativarAba('grade');
    }

    function ativarAba(nome) {
      estado.aba = nome;
      document.querySelectorAll('[data-aba]').forEach((botao) => {
        const ativo = botao.dataset.aba === nome;
        botao.classList.toggle('button-primary', ativo);
        botao.classList.toggle('button-ghost', !ativo);
        botao.setAttribute('aria-selected', ativo ? 'true' : 'false');
        botao.tabIndex = ativo ? 0 : -1;
      });
      document.querySelectorAll('[data-painel]').forEach((painel) => { painel.hidden = painel.dataset.painel !== nome; });
      if (nome === 'grade') renderGrade();
      if (nome === 'professores') renderProfessores();
      if (nome === 'espacos') renderEspacos();
      if (nome === 'rede') renderRede();
      if (nome === 'conferencia') renderConferencia();
      if (nome === 'ajustes') { preencherFormulario(); renderDadosResumo(); }
    }

    /* ---------- carga ---------- */
    function preencherEscolas() {
      const select = porId('filtro-escola');
      limpar(select);
      dados.escolas.forEach((escola) => { select.appendChild(new Option(escola.nome + (exemplo ? ' (exemplo)' : ''), escola.id)); });
      const rotulo = select.closest('label'); if (rotulo) rotulo.hidden = dados.escolas.length < 2;
      select.value = estado.escolaId;
    }

    function preencherTurmas() {
      const select = porId('filtro-turma');
      limpar(select);
      const turmas = dados.turmas.filter((t) => t.escolaId === estado.escolaId);
      turmas.forEach((turma) => { select.appendChild(new Option(turma.nome + ' · ' + (turnoDaTurma(turma) ? turnoDaTurma(turma).nome : turma.turno), turma.id)); });
      if (!turmas.some((t) => t.id === estado.turmaId)) { estado.turmaId = turmas.length ? turmas[0].id : ''; }
      select.value = estado.turmaId;
    }

    function renderTudo() {
      renderResumoGeral();
      renderGrade();
      renderProfessores();
      renderEspacos();
      renderRede();
      renderConferencia();
      renderDadosResumo();
    }

    function ligarEventos() {
      document.querySelectorAll('[data-aba]').forEach((botao) => {
        botao.addEventListener('click', () => ativarAba(botao.dataset.aba));
        botao.addEventListener('keydown', (evento) => {
          if (evento.key !== 'ArrowLeft' && evento.key !== 'ArrowRight') return;
          const botoes = Array.prototype.slice.call(document.querySelectorAll('[data-aba]'));
          const posicao = botoes.indexOf(botao);
          const proximo = evento.key === 'ArrowRight' ? botoes[(posicao + 1) % botoes.length] : botoes[(posicao - 1 + botoes.length) % botoes.length];
          evento.preventDefault();
          proximo.focus();
          ativarAba(proximo.dataset.aba);
        });
      });

      porId('filtro-escola').addEventListener('change', () => {
        estado.escolaId = porId('filtro-escola').value;
        estado.aulaSelecionadaId = null;
        preencherTurmas();
        renderGrade();
      });

      porId('filtro-turma').addEventListener('change', () => {
        estado.turmaId = porId('filtro-turma').value;
        estado.aulaSelecionadaId = null;
        renderGrade();
      });

      porId('filtro-professor').addEventListener('change', () => { estado.professorId = porId('filtro-professor').value; renderProfessores(); });

      porId('filtro-espaco').addEventListener('change', () => { estado.espacoId = porId('filtro-espaco').value; renderEspacos(); });

      porId('btn-gerar').addEventListener('click', gerar);
      porId('btn-gerar-ajustes').addEventListener('click', gerar);
      porId('btn-limpar').addEventListener('click', limparHorario);
      porId('btn-conferir').addEventListener('click', () => {
        if (!estado.gerado) { mensagem('Monte o horário antes de conferir.', 'erro'); return; }
        conferir();
        renderTudo();
        mensagem('Conferência refeita com as regras atuais.', 'sucesso');
      });

      porId('btn-imprimir').addEventListener('click', () => {
        ativarAba('grade');
        document.body.setAttribute('data-imprimir', 'grade');
        window.print();
        setTimeout(() => { document.body.removeAttribute('data-imprimir'); }, 0);
      });

      porId('btn-csv').addEventListener('click', () => {
        if (!estado.gerado) { mensagem('Gere o horário antes de baixar o CSV.', 'erro'); return; }
        const csv = Motor.paraCSV(dados, estado.aulas, estado.escolaId);
        baixar('horario-' + estado.escolaId + '-2027.csv', '\uFEFF' + csv, 'text/csv;charset=utf-8');
        mensagem('CSV da escola baixado. Ele abre no Excel e no Google Planilhas.', 'sucesso');
      });

      porId('btn-mover').addEventListener('click', moverSelecionada);
      porId('btn-fixar').addEventListener('click', alternarFixa);
      porId('btn-fechar-editor').addEventListener('click', () => { estado.aulaSelecionadaId = null; renderEditor(); });

      porId('btn-restaurar-regras').addEventListener('click', () => {
        estado.regras = Motor.normalizarRegras(dados.regras);
        estado.seed = 2027;
        preencherFormulario();
        mensagem('Regras sugeridas restauradas. Elas valem para a próxima geração.', 'sucesso');
      });

      porId('btn-salvar-local').addEventListener('click', salvarLocal);
      porId('btn-carregar-local').addEventListener('click', carregarLocal);
      porId('btn-apagar-local').addEventListener('click', apagarLocal);

      porId('btn-exportar').addEventListener('click', () => {
        if (!estado.gerado) { mensagem('Gere o horário antes de baixar o JSON.', 'erro'); return; }
        baixar('horario-' + (exemplo ? 'exemplo' : 'escola') + '-' + dados.ano + '.json', JSON.stringify(instantaneo(), null, 2));
        mensagem('Arquivo JSON baixado. Ele guarda aulas, regras e semente.', 'sucesso');
      });

      const arquivoImportar = porId('arquivo-importar');
      arquivoImportar.addEventListener('change', () => {
        const arquivo = arquivoImportar.files && arquivoImportar.files[0];
        if (!arquivo) return;
        const leitor = new FileReader();
        leitor.onload = () => {
          try { aplicarArquivo(JSON.parse(String(leitor.result)), 'Arquivo'); } catch (erro) { mensagem('O arquivo não é um JSON válido.', 'erro'); }
          arquivoImportar.value = '';
        };
        leitor.onerror = () => { mensagem('Não foi possível ler o arquivo escolhido.', 'erro'); arquivoImportar.value = ''; };
        leitor.readAsText(arquivo, 'utf-8');
      });
    }

    function montar() {
      if (!porId('painel-grade')) return;
      porId('dados-nota').textContent = exemplo ? 'Os nomes de escolas e pessoas do exemplo são fictícios.' : 'Os dados vêm do cadastro do horário da escola.';
      if (!exemplo) { const aba = porId('aba-rede'); if (aba) aba.remove(); if (estado.aba === 'rede') estado.aba = 'grade'; }
      preencherEscolas();
      if (!estado.turmaId || !idx.turmas[estado.turmaId]) estado.turmaId = dados.turmas[0] ? dados.turmas[0].id : '';
      preencherTurmas();
      preencherEspacos();
      if (!estado.professorId) estado.professorId = dados.professores[0] ? dados.professores[0].id : '';
      preencherFormulario();
      ligarEventos();
      renderTudo();
      ativarAba(estado.aba || 'grade');
    }

    return { montar };
  }

})(window.AF);
