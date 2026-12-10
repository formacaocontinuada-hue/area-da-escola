/*
  ÁREA DA ESCOLA — Cadastro do horário (07/12/2026)

  A escola informa, um passo de cada vez, o que o gerador precisa:
    1. Horário do sino (turnos)   2. Turmas   3. Professores
    4. Aulas de cada turma         5. Espaços especiais
  O gerador (#/horario) monta a grade com este cadastro.
  Cada escola vê e mexe só no próprio cadastro. Nada de CPF.
  Guarda neste aparelho e, com o Apps Script ligado, na planilha (horario.ler / horario.salvar).
*/
(function (AF) {
  'use strict';
  const { D, esc, guia, painel, botao, acoes, campo, pill } = AF;

  const DIAS = [
    { id: 'seg', nome: 'Segunda-feira', curto: 'Seg' }, { id: 'ter', nome: 'Terça-feira', curto: 'Ter' },
    { id: 'qua', nome: 'Quarta-feira', curto: 'Qua' }, { id: 'qui', nome: 'Quinta-feira', curto: 'Qui' },
    { id: 'sex', nome: 'Sexta-feira', curto: 'Sex' }
  ];
  const COMPONENTES = [
    ['portugues', 'Língua Portuguesa', 'LP', '#1d5fa8', '#e7f0fb'], ['matematica', 'Matemática', 'MAT', '#0f766e', '#e2f5f1'],
    ['ciencias', 'Ciências', 'CIE', '#3f7d20', '#ecf6e3'], ['historia', 'História', 'HIS', '#9a5b13', '#fbf0dd'],
    ['geografia', 'Geografia', 'GEO', '#6d4bb8', '#f0ecfd'], ['ingles', 'Língua Inglesa', 'ING', '#0e7490', '#e0f4f8'],
    ['arte', 'Arte', 'ART', '#b83280', '#fbe9f2'], ['edfisica', 'Educação Física', 'EF', '#c2410c', '#fdeee6'],
    ['informatica', 'Informática', 'INF', '#0369a1', '#e3f2fb'], ['biblioteca', 'Biblioteca', 'BIB', '#8a5a00', '#fdf3dc'],
    ['projeto', 'Projeto', 'PRO', '#475569', '#eef2f7'], ['ensinoreligioso', 'Ensino Religioso', 'ER', '#7c3aed', '#f1ebfe'],
    ['linguagem', 'Linguagem', 'LIN', '#1d4ed8', '#e8efff'], ['natureza', 'Natureza e Sociedade', 'NAS', '#4d7c0f', '#f0f7e2'],
    ['corpo', 'Corpo e Movimento', 'CM', '#b45309', '#fdf0e3']
  ].map((c) => ({ id: c[0], nome: c[1], sigla: c[2], cor: c[3], corClara: c[4] }));
  const ESPACO_TIPOS = [['sala', 'Sala da turma'], ['arte', 'Sala de Arte'], ['quadra', 'Quadra'], ['informatica', 'Sala de Informática'],
    ['biblioteca', 'Biblioteca'], ['projeto', 'Sala de Projetos']];
  const TIPO_DO_COMPONENTE = { arte: 'arte', edfisica: 'quadra', corpo: 'quadra', informatica: 'informatica', biblioteca: 'biblioteca', projeto: 'projeto' };
  const PASSOS = [['sino', 'Horário do sino'], ['turmas', 'Turmas'], ['professores', 'Professores'], ['aulas', 'Aulas de cada turma'], ['espacos', 'Espaços']];

  const chaveEscola = () => (AF.acesso && AF.acesso.escola) || 'teste';
  const chaveLocal = () => 'ae-horario-base-' + chaveEscola();
  const novoId = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  function baseVazia() {
    const id = chaveEscola();
    const nome = D.escola || 'Minha escola';
    return {
      versao: 1, ano: new Date().getFullYear() + (new Date().getMonth() >= 9 ? 1 : 0), escolaId: id,
      dias: DIAS, componentes: COMPONENTES,
      escolas: [{ id, nome, curto: nome.replace(/^(Centro Municipal de Ensino|CME|CMEI|EMEF|EMEI|Escola Municipal)\s+/i, ''), turnos: {}, espacos: [] }],
      turmas: [], professores: [], necessidades: [],
      regras: { deslocamentoMin: 15, maxAulasSeguidas: 4, evitarRepeticaoNoDia: true, evitarJanelas: true, preferirMesmaEscola: true, tentativas: 40 }
    };
  }
  function lerBase() {
    const b = AF.ler(chaveLocal());
    return b && b.escolas && b.escolas.length ? b : null;
  }
  let B = null;
  let avisouFalha = false;
  // Enquanto o Horario.gs não estiver instalado na API, a planilha responde "ação desconhecida": guarda só no aparelho, sem assustar a escola.
  const SEM_PLANILHA = /desconhecid|não existe|nao existe|not found/i;
  AF.horarioSemPlanilha = SEM_PLANILHA;
  function base() { if (!B) B = lerBase() || baseVazia(); return B; }
  function escola() { return base().escolas[0]; }
  function salvar(msg) {
    AF.gravar(chaveLocal(), B);
    if (AF.modoTeste === false && AF.api) AF.api('horario.salvar', { base: B }).catch((e) => { if (!avisouFalha && !SEM_PLANILHA.test(e.message)) { avisouFalha = true; AF.aviso('Guardei neste aparelho. A planilha ainda não recebeu: ' + e.message); } });
    if (msg) AF.aviso(msg);
  }
  /** O gerador usa esta base. Sem turmas, ele mostra o caminho para o cadastro. */
  AF.horarioBase = function () { const b = lerBase(); return b && b.turmas.length && b.necessidades.length ? JSON.parse(JSON.stringify(b)) : null; };
  let carregou = false;
  /** Busca na planilha o que a escola guardou (uma vez por visita). Resolve true quando trouxe algo. */
  AF.horarioCarregar = function () {
    if (carregou || AF.modoTeste !== false || !AF.api) return Promise.resolve(false);
    carregou = true;
    return AF.api('horario.ler', null).then((r) => {
      let trouxe = false;
      if (r && r.base) { B = r.base; AF.gravar(chaveLocal(), B); trouxe = true; }
      if (r && r.grade && !AF.ler('ae-horario-previa-' + chaveEscola())) { AF.gravar('ae-horario-previa-' + chaveEscola(), r.grade); trouxe = true; }
      return trouxe;
    }).catch(() => false);
  };

  AF.estado.hc = AF.estado.hc || { passo: 'sino' };

  /* ---------- telas ---------- */
  function abas(ativo) {
    return '<nav class="hc-passos" aria-label="Passos do cadastro">' + PASSOS.map((p, i) =>
      '<button type="button" class="hc-passo' + (p[0] === ativo ? ' ativo' : '') + '" data-acao="hcPasso" data-p="' + p[0] + '"' + (p[0] === ativo ? ' aria-current="step"' : '') + '>' +
      '<b>' + (i + 1) + '</b><span>' + esc(p[1]) + '</span>' + (feito(p[0]) ? '<i aria-label="feito">✓</i>' : '') + '</button>').join('') + '</nav>';
  }
  function feito(p) {
    const b = base();
    if (p === 'sino') return Object.keys(escola().turnos).length > 0;
    if (p === 'turmas') return b.turmas.length > 0;
    if (p === 'professores') return b.professores.length > 0;
    if (p === 'aulas') return b.turmas.length > 0 && b.turmas.every((t) => b.necessidades.some((n) => n.turmaId === t.id));
    if (p === 'espacos') return escola().espacos.some((e) => e.tipo !== 'sala');
    return false;
  }
  function navegar(p) {
    const i = PASSOS.findIndex((x) => x[0] === p);
    return '<div class="af-acoes-linha hc-nav">' + (i > 0 ? botao('hcPasso', '‹ Voltar', 'button-ghost', ' data-p="' + PASSOS[i - 1][0] + '"') : '') +
      (i < PASSOS.length - 1 ? botao('hcPasso', 'Próximo: ' + PASSOS[i + 1][1] + ' ›', 'button-primary', ' data-p="' + PASSOS[i + 1][0] + '"')
        : '<a class="button button-primary" href="#/horario">Pronto: montar o horário ›</a>') + '</div>';
  }

  function passoSino() {
    const t = escola().turnos;
    const bloco = (id, rotulo, ini) => {
      const x = t[id];
      return '<article class="hc-cartao"><label class="check"><input type="checkbox" data-muda="hcTurnoLigar" data-t="' + id + '"' + (x ? ' checked' : '') + '><span><b>' + rotulo + '</b><small>A escola tem aulas neste turno</small></span></label>' +
        (x ? '<div class="hc-grade4">' +
          campo('Começa às', '<input type="time" data-muda="hcTurno" data-t="' + id + '" data-c="inicio" value="' + esc(x.inicio) + '">') +
          campo('Aulas por dia', '<input type="number" min="1" max="8" data-muda="hcTurno" data-t="' + id + '" data-c="aulas" value="' + x.aulas + '">') +
          campo('Minutos de cada aula', '<input type="number" min="30" max="120" step="5" data-muda="hcTurno" data-t="' + id + '" data-c="duracao" value="' + x.duracao + '">') +
          campo('Recreio depois da aula', '<input type="number" min="1" max="7" data-muda="hcTurno" data-t="' + id + '" data-c="intervaloApos" value="' + x.intervaloApos + '">') +
          campo('Minutos de recreio', '<input type="number" min="0" max="60" step="5" data-muda="hcTurno" data-t="' + id + '" data-c="intervaloMin" value="' + x.intervaloMin + '">') +
          '</div><p class="af-quando">Horários do dia: ' + esc(sinos(x).join(' · ')) + '</p>' : '') + '</article>';
    };
    return guia('calendario-escolar-02', 'Primeiro, o <b>horário do sino</b>. Marque os turnos que a escola tem e diga a que horas começa, quantas aulas são e onde fica o recreio.') +
      painel('Passo 1', 'Horário do sino', bloco('manha', 'Manhã', '07:00') + bloco('tarde', 'Tarde', '13:00') + bloco('noite', 'Noite', '19:00') + navegar('sino'));
  }
  function sinos(x) {
    const out = []; let [h, m] = String(x.inicio || '07:00').split(':').map(Number); let min = h * 60 + m;
    for (let i = 1; i <= Number(x.aulas || 0); i++) {
      const f = (v) => String(Math.floor(v / 60)).padStart(2, '0') + ':' + String(v % 60).padStart(2, '0');
      out.push(i + 'ª ' + f(min) + '–' + f(min + Number(x.duracao || 50)));
      min += Number(x.duracao || 50); if (i === Number(x.intervaloApos)) min += Number(x.intervaloMin || 0);
    }
    return out;
  }

  function nomeTurno(id) { return { manha: 'Manhã', tarde: 'Tarde', noite: 'Noite' }[id] || id; }
  function passoTurmas() {
    const b = base(); const turnos = Object.keys(escola().turnos);
    if (!turnos.length) return guia('atencao', 'Antes das turmas, marque pelo menos um turno no <b>Horário do sino</b>.') + navegar('turmas');
    const linhas = b.turmas.map((t) => '<tr><td>' + esc(t.nome) + '</td><td>' + esc(nomeTurno(t.turno)) + '</td><td>' + esc(t.ano || '') + '</td>' +
      '<td class="hc-acao">' + botao('hcApagarTurma', 'Tirar', 'button-ghost', ' data-id="' + esc(t.id) + '"') + '</td></tr>').join('');
    return guia('area-formador-03', 'Agora as <b>turmas</b>. Escreva o nome como a escola usa (ex.: 1º ano A) e o turno.') +
      painel('Passo 2', 'Turmas da escola',
        '<div class="hc-grade4">' + campo('Nome da turma', '<input id="hcTurmaNome" maxlength="40" placeholder="Ex.: 1º ano A">') +
        campo('Turno', '<select id="hcTurmaTurno">' + turnos.map((x) => '<option value="' + x + '">' + nomeTurno(x) + '</option>').join('') + '</select>') +
        campo('Etapa (opcional)', '<input id="hcTurmaAno" maxlength="40" placeholder="Ex.: 1º ano, Pré II">') + '</div>' +
        acoes(botao('hcAddTurma', 'Incluir turma')) +
        (linhas ? '<div class="hc-tabela"><table><thead><tr><th>Turma</th><th>Turno</th><th>Etapa</th><th></th></tr></thead><tbody>' + linhas + '</tbody></table></div>' : '<p class="af-quando">Nenhuma turma ainda.</p>') +
        navegar('turmas'), String(b.turmas.length));
  }

  function passoProfessores() {
    const b = base(); const turnos = Object.keys(escola().turnos);
    const doQuadro = (D.pessoas || []).filter((p) => /professor/i.test(p.cargo || '') && !b.professores.some((x) => x.id === p.id));
    const cartao = (p) => {
      const disp = (p.disponibilidade || [])[0] || { dias: [], turno: turnos[0] };
      const turnosDele = (p.disponibilidade || []).map((d) => d.turno);
      const diasDele = disp.dias || [];
      return '<article class="hc-cartao"><div class="hc-topo"><b>' + esc(p.nome) + '</b>' + botao('hcApagarProf', 'Tirar', 'button-ghost', ' data-id="' + esc(p.id) + '"') + '</div>' +
        '<div class="hc-grade4">' + campo('Máximo de aulas na semana', '<input type="number" min="1" max="60" data-muda="hcProf" data-id="' + esc(p.id) + '" data-c="maxSemana" value="' + (p.maxSemana || 25) + '">') + '</div>' +
        '<p class="hc-rot">Turnos em que dá aula aqui</p><div class="af-chips">' + turnos.map((x) => '<label class="hc-chk"><input type="checkbox" data-muda="hcProfTurno" data-id="' + esc(p.id) + '" data-t="' + x + '"' + (turnosDele.includes(x) ? ' checked' : '') + '>' + nomeTurno(x) + '</label>').join('') + '</div>' +
        '<p class="hc-rot">Dias em que está na escola</p><div class="af-chips">' + DIAS.map((d) => '<label class="hc-chk"><input type="checkbox" data-muda="hcProfDia" data-id="' + esc(p.id) + '" data-d="' + d.id + '"' + (diasDele.includes(d.id) ? ' checked' : '') + '>' + d.curto + '</label>').join('') + '</div></article>';
    };
    return guia('quadro-servidores-02', 'Os <b>professores</b> que dão aula nas turmas. Diga em que dias e turnos cada um está na escola. Quem trabalha em outra escola também: marque só os dias daqui.') +
      painel('Passo 3', 'Professores',
        (doQuadro.length ? campo('Do quadro da escola', '<select id="hcProfQuadro"><option value="">Escolha…</option>' + doQuadro.map((p) => '<option value="' + esc(p.id) + '">' + esc(p.nome) + '</option>').join('') + '</select>') + acoes(botao('hcAddProfQuadro', 'Incluir do quadro')) : '') +
        campo('Ou escreva o nome', '<input id="hcProfNome" maxlength="80" placeholder="Nome do professor">') + acoes(botao('hcAddProf', 'Incluir professor', 'button-ghost')) +
        '<div class="hc-lista">' + b.professores.map(cartao).join('') + '</div>' + navegar('professores'), String(b.professores.length));
  }

  function passoAulas() {
    const b = base();
    if (!b.turmas.length || !b.professores.length) return guia('atencao', 'Para dizer as aulas, cadastre antes as <b>turmas</b> e os <b>professores</b>.') + navegar('aulas');
    const hc = AF.estado.hc; if (!b.turmas.some((t) => t.id === hc.turma)) hc.turma = b.turmas[0].id;
    const t = b.turmas.find((x) => x.id === hc.turma);
    const capacidade = (escola().turnos[t.turno] || {}).aulas * 5 || 25;
    const das = b.necessidades.filter((n) => n.turmaId === t.id);
    const total = das.reduce((s, n) => s + Number(n.aulas || 0), 0);
    const linha = (c) => {
      const n = das.find((x) => x.componenteId === c.id);
      return '<tr><td><span class="hc-cor" style="background:' + c.cor + '"></span>' + esc(c.nome) + '</td>' +
        '<td><input class="hc-num" type="number" min="0" max="10" data-muda="hcAula" data-c="' + c.id + '" value="' + (n ? n.aulas : 0) + '" aria-label="Aulas por semana de ' + esc(c.nome) + '"></td>' +
        '<td><select data-muda="hcAulaProf" data-c="' + c.id + '" aria-label="Professor de ' + esc(c.nome) + '"><option value="">—</option>' + b.professores.map((p) => '<option value="' + esc(p.id) + '"' + (n && n.professorId === p.id ? ' selected' : '') + '>' + esc(p.nome) + '</option>').join('') + '</select></td></tr>';
    };
    return guia('area-formador-05', 'Agora diga <b>quantas aulas por semana</b> cada turma tem de cada componente e <b>quem dá</b>. Deixe 0 no que a turma não tem.') +
      painel('Passo 4', 'Aulas de cada turma',
        '<div class="hc-grade4">' + campo('Turma', '<select data-muda="hcTurmaSel">' + b.turmas.map((x) => '<option value="' + esc(x.id) + '"' + (x.id === t.id ? ' selected' : '') + '>' + esc(x.nome) + ' · ' + nomeTurno(x.turno) + '</option>').join('') + '</select>') + '</div>' +
        '<p class="af-quando">' + pill(total > capacidade ? 'pill-danger' : (total === capacidade ? 'pill-ok' : 'pill-waiting'), total + ' de ' + capacidade + ' aulas na semana') +
        (total > capacidade ? ' Passou do que cabe no turno. Tire algumas aulas.' : '') + '</p>' +
        '<div class="hc-tabela"><table><thead><tr><th>Componente</th><th>Aulas por semana</th><th>Professor</th></tr></thead><tbody>' + b.componentes.map(linha).join('') + '</tbody></table></div>' +
        acoes(botao('hcCopiarAulas', 'Copiar estas aulas para as outras turmas do mesmo turno', 'button-ghost')) + navegar('aulas'));
  }

  function passoEspacos() {
    const esp = escola().espacos.filter((e) => e.tipo !== 'sala');
    return guia('area-formador-02', 'Por último, os <b>espaços especiais</b> que as turmas dividem (quadra, sala de arte, informática, biblioteca). Assim duas turmas não caem no mesmo lugar ao mesmo tempo. A sala de cada turma já é contada sozinha.') +
      painel('Passo 5', 'Espaços especiais',
        '<div class="hc-grade4">' + campo('Tipo', '<select id="hcEspTipo">' + ESPACO_TIPOS.filter((x) => x[0] !== 'sala').map((x) => '<option value="' + x[0] + '">' + x[1] + '</option>').join('') + '</select>') +
        campo('Nome (opcional)', '<input id="hcEspNome" maxlength="40" placeholder="Ex.: Quadra coberta">') + '</div>' + acoes(botao('hcAddEsp', 'Incluir espaço')) +
        (esp.length ? '<ul class="hc-ul">' + esp.map((e) => '<li><span>' + esc(e.nome) + '</span>' + botao('hcApagarEsp', 'Tirar', 'button-ghost', ' data-id="' + esc(e.id) + '"') + '</li>').join('') + '</ul>' : '<p class="af-quando">Nenhum espaço especial. Se a escola não tem quadra, a Educação Física acontece na sala ou no pátio.</p>') +
        navegar('espacos'));
  }

  AF.TELAS['horario-cadastro'] = () => {
    const p = AF.estado.hc.passo;
    const corpo = { sino: passoSino, turmas: passoTurmas, professores: passoProfessores, aulas: passoAulas, espacos: passoEspacos }[p] || passoSino;
    return { titulo: 'Cadastro do horário', lugar: 'horario', caminho: [['Gerador de horário', '#/horario'], ['Cadastro']], html: abas(p) + corpo(),
      depois: () => { AF.horarioCarregar().then((trouxe) => { if (trouxe) AF.desenhar(true); }); } };
  };

  /* ---------- ações ---------- */
  const redesenhar = () => AF.desenhar(true);
  const valor = (id) => (document.getElementById(id) || {}).value || '';
  AF.ACOES.hcPasso = (el) => { AF.estado.hc.passo = el.dataset.p; AF.desenhar(); };
  AF.MUDANCAS.hcTurnoLigar = (el) => {
    const t = escola().turnos;
    if (el.checked) t[el.dataset.t] = { nome: nomeTurno(el.dataset.t), inicio: { manha: '07:00', tarde: '13:00', noite: '19:00' }[el.dataset.t], aulas: 5, duracao: 50, intervaloApos: 3, intervaloMin: 20 };
    else if (base().turmas.some((x) => x.turno === el.dataset.t)) { el.checked = true; AF.aviso('Há turmas neste turno. Tire as turmas antes.'); return; }
    else delete t[el.dataset.t];
    salvar(); redesenhar();
  };
  AF.MUDANCAS.hcTurno = (el) => { const x = escola().turnos[el.dataset.t]; x[el.dataset.c] = el.dataset.c === 'inicio' ? el.value : Number(el.value); salvar(); redesenhar(); };
  AF.ACOES.hcAddTurma = () => {
    const nome = valor('hcTurmaNome').trim(); if (!nome) return AF.aviso('Escreva o nome da turma.');
    if (base().turmas.some((t) => t.nome.toLowerCase() === nome.toLowerCase())) return AF.aviso('Essa turma já está na lista.');
    const id = novoId('t'); const salaId = id + '-sala';
    base().turmas.push({ id, escolaId: escola().id, nome, ano: valor('hcTurmaAno').trim(), turno: valor('hcTurmaTurno'), salaId });
    escola().espacos.push({ id: salaId, escolaId: escola().id, nome: 'Sala do ' + nome, tipo: 'sala', capacidade: 35 });
    salvar('Turma incluída.'); redesenhar();
  };
  AF.ACOES.hcApagarTurma = (el) => {
    const b = base(); const t = b.turmas.find((x) => x.id === el.dataset.id); if (!t) return;
    b.turmas = b.turmas.filter((x) => x !== t); b.necessidades = b.necessidades.filter((n) => n.turmaId !== t.id);
    escola().espacos = escola().espacos.filter((e) => e.id !== t.salaId);
    salvar('Turma tirada.'); redesenhar();
  };
  function addProf(id, nome) {
    const b = base(); if (!nome) return AF.aviso('Escreva o nome do professor.');
    if (b.professores.some((p) => p.nome.toLowerCase() === nome.toLowerCase())) return AF.aviso('Esse professor já está na lista.');
    const turnos = Object.keys(escola().turnos);
    b.professores.push({ id: id || novoId('p'), nome, curto: nome.split(/\s+/)[0], maxSemana: 25,
      disponibilidade: turnos.map((t) => ({ escolaId: escola().id, turno: t, dias: DIAS.map((d) => d.id) })) });
    salvar('Professor incluído. Confira os dias e turnos dele.'); redesenhar();
  }
  AF.ACOES.hcAddProf = () => addProf('', valor('hcProfNome').trim());
  AF.ACOES.hcAddProfQuadro = () => { const p = (D.pessoas || []).find((x) => x.id === valor('hcProfQuadro')); if (p) addProf(p.id, p.nome); else AF.aviso('Escolha o professor na lista.'); };
  AF.ACOES.hcApagarProf = (el) => {
    const b = base();
    if (b.necessidades.some((n) => n.professorId === el.dataset.id)) return AF.aviso('Este professor tem aulas no passo 4. Troque o professor dessas aulas antes.');
    b.professores = b.professores.filter((p) => p.id !== el.dataset.id); salvar('Professor tirado.'); redesenhar();
  };
  const prof = (id) => base().professores.find((p) => p.id === id);
  AF.MUDANCAS.hcProf = (el) => { const p = prof(el.dataset.id); if (p) { p[el.dataset.c] = Number(el.value) || 25; salvar(); } };
  AF.MUDANCAS.hcProfTurno = (el) => {
    const p = prof(el.dataset.id); if (!p) return;
    const dias = ((p.disponibilidade || [])[0] || {}).dias || DIAS.map((d) => d.id);
    p.disponibilidade = (p.disponibilidade || []).filter((d) => d.turno !== el.dataset.t);
    if (el.checked) p.disponibilidade.push({ escolaId: escola().id, turno: el.dataset.t, dias: dias.slice() });
    salvar(); redesenhar();
  };
  AF.MUDANCAS.hcProfDia = (el) => {
    const p = prof(el.dataset.id); if (!p) return;
    if (!(p.disponibilidade || []).length) { AF.aviso('Marque antes um turno para este professor.'); el.checked = false; return; }
    p.disponibilidade.forEach((d) => { d.dias = d.dias.filter((x) => x !== el.dataset.d); if (el.checked) d.dias.push(el.dataset.d); d.dias.sort((a, b) => DIAS.findIndex((x) => x.id === a) - DIAS.findIndex((x) => x.id === b)); });
    salvar();
  };
  AF.MUDANCAS.hcTurmaSel = (el) => { AF.estado.hc.turma = el.value; redesenhar(); };
  function necessidade(turmaId, compId) {
    const b = base(); let n = b.necessidades.find((x) => x.turmaId === turmaId && x.componenteId === compId);
    if (!n) { n = { id: 'n-' + turmaId + '-' + compId, turmaId, componenteId: compId, professorId: '', aulas: 0, espacoTipo: TIPO_DO_COMPONENTE[compId] || 'sala' }; b.necessidades.push(n); }
    return n;
  }
  function limparVazias() { const b = base(); b.necessidades = b.necessidades.filter((n) => Number(n.aulas) > 0); }
  AF.MUDANCAS.hcAula = (el) => {
    const n = necessidade(AF.estado.hc.turma, el.dataset.c); n.aulas = Math.max(0, Math.min(10, Number(el.value) || 0));
    if (n.aulas && !n.professorId) { const t = base().turmas.find((x) => x.id === AF.estado.hc.turma); const outra = base().necessidades.find((x) => x.turmaId === t.id && x.professorId); if (outra) n.professorId = outra.professorId; }
    limparVazias(); salvar(); redesenhar();
  };
  AF.MUDANCAS.hcAulaProf = (el) => { const n = necessidade(AF.estado.hc.turma, el.dataset.c); n.professorId = el.value; if (!n.aulas) n.aulas = 1; limparVazias(); salvar(); redesenhar(); };
  AF.ACOES.hcCopiarAulas = () => {
    const b = base(); const t = b.turmas.find((x) => x.id === AF.estado.hc.turma);
    const modelo = b.necessidades.filter((n) => n.turmaId === t.id);
    const outras = b.turmas.filter((x) => x.id !== t.id && x.turno === t.turno && !b.necessidades.some((n) => n.turmaId === x.id));
    if (!outras.length) return AF.aviso('Todas as outras turmas deste turno já têm aulas. Só copio para turmas vazias.');
    // O regente (quem tem mais aulas na turma) não vai junto: cada turma tem o seu. Arte, Ed. Física etc. vão.
    const conta = {}; modelo.forEach((n) => { if (n.professorId) conta[n.professorId] = (conta[n.professorId] || 0) + Number(n.aulas); });
    const regente = Object.keys(conta).sort((x, y) => conta[y] - conta[x])[0] || '';
    outras.forEach((o) => modelo.forEach((n) => b.necessidades.push(Object.assign({}, n, { id: 'n-' + o.id + '-' + n.componenteId, turmaId: o.id, professorId: n.professorId === regente ? '' : n.professorId }))));
    salvar('Copiei as aulas para ' + outras.length + ' turma(s). Agora escolha o professor regente de cada uma (os campos com —).'); redesenhar();
  };
  AF.ACOES.hcAddEsp = () => {
    const tipo = valor('hcEspTipo'); const rot = (ESPACO_TIPOS.find((x) => x[0] === tipo) || [tipo, tipo])[1];
    escola().espacos.push({ id: novoId('e'), escolaId: escola().id, nome: valor('hcEspNome').trim() || rot, tipo, capacidade: tipo === 'quadra' ? 60 : 35 });
    salvar('Espaço incluído.'); redesenhar();
  };
  AF.ACOES.hcApagarEsp = (el) => { escola().espacos = escola().espacos.filter((e) => e.id !== el.dataset.id); salvar('Espaço tirado.'); redesenhar(); };
  /** Para o gerador saber o que falta: lista curta e em português. */
  AF.horarioFaltas = function () {
    const b = lerBase(); if (!b) return ['Comece pelo cadastro: horário do sino, turmas, professores e aulas.'];
    const f = [];
    if (!Object.keys(b.escolas[0].turnos).length) f.push('Marque os turnos no Horário do sino.');
    if (!b.turmas.length) f.push('Cadastre as turmas.');
    if (!b.professores.length) f.push('Cadastre os professores.');
    const semAula = b.turmas.filter((t) => !b.necessidades.some((n) => n.turmaId === t.id)).map((t) => t.nome);
    if (semAula.length) f.push('Diga as aulas de: ' + semAula.join(', ') + '.');
    const semProf = b.necessidades.filter((n) => !n.professorId).length;
    if (semProf) f.push(semProf + ' aula(s) sem professor no passo 4.');
    b.professores.forEach((p) => {
      const tot = b.necessidades.filter((n) => n.professorId === p.id).reduce((x, n) => x + Number(n.aulas || 0), 0);
      if (tot > Number(p.maxSemana || 25)) f.push(p.nome + ' ficou com ' + tot + ' aulas, mais que o máximo de ' + p.maxSemana + ' (passo 3).');
    });
    return f;
  };
})(window.AF);
