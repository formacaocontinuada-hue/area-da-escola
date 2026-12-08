/*
  Portal SEMEC — Gerador de Horário Escolar
  Dados de demonstração.

  ATENÇÃO: escolas, pessoas, turmas e aulas deste arquivo são fictícias.
  Servem só para mostrar como o gerador funciona. Em produção, a escola
  recebe os dados do Apps Script (Workspace) e nada daqui é usado.

  Estrutura de um horário:
    escola    -> turnos com horário de sino próprio
    turma     -> pertence a uma escola e a um turno
    professor -> pode atender mais de uma escola, em dias e turnos definidos
    espaço    -> sala comum, sala de arte, quadra, informática, biblioteca, projetos
    necessidade -> turma + componente + professor + aulas por semana + tipo de espaço
*/

(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.HorarioExemplo = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var DIAS = [
    { id: "seg", nome: "Segunda-feira", curto: "Seg" },
    { id: "ter", nome: "Terça-feira", curto: "Ter" },
    { id: "qua", nome: "Quarta-feira", curto: "Qua" },
    { id: "qui", nome: "Quinta-feira", curto: "Qui" },
    { id: "sex", nome: "Sexta-feira", curto: "Sex" }
  ];

  var COMPONENTES = [
    { id: "portugues", nome: "Língua Portuguesa", sigla: "LP", cor: "#1d5fa8", corClara: "#e7f0fb" },
    { id: "matematica", nome: "Matemática", sigla: "MAT", cor: "#0f766e", corClara: "#e2f5f1" },
    { id: "ciencias", nome: "Ciências", sigla: "CIE", cor: "#3f7d20", corClara: "#ecf6e3" },
    { id: "historia", nome: "História", sigla: "HIS", cor: "#9a5b13", corClara: "#fbf0dd" },
    { id: "geografia", nome: "Geografia", sigla: "GEO", cor: "#6d4bb8", corClara: "#f0ecfd" },
    { id: "arte", nome: "Arte", sigla: "ART", cor: "#b83280", corClara: "#fbe9f2" },
    { id: "edfisica", nome: "Educação Física", sigla: "EF", cor: "#c2410c", corClara: "#fdeee6" },
    { id: "informatica", nome: "Informática", sigla: "INF", cor: "#0369a1", corClara: "#e3f2fb" },
    { id: "biblioteca", nome: "Biblioteca", sigla: "BIB", cor: "#8a5a00", corClara: "#fdf3dc" },
    { id: "projeto", nome: "Projeto", sigla: "PRO", cor: "#475569", corClara: "#eef2f7" },
    { id: "linguagem", nome: "Linguagem", sigla: "LIN", cor: "#1d4ed8", corClara: "#e8efff" },
    { id: "natureza", nome: "Natureza e Sociedade", sigla: "NAS", cor: "#4d7c0f", corClara: "#f0f7e2" },
    { id: "corpo", nome: "Corpo e Movimento", sigla: "CM", cor: "#b45309", corClara: "#fdf0e3" }
  ];

  function turno(inicio) {
    return {
      nome: inicio < "12:00" ? "Manhã" : "Tarde",
      inicio: inicio,
      aulas: 5,
      duracao: 50,
      intervaloApos: 3,
      intervaloMin: 20
    };
  }

  function escola(id, nome, curto, inicioManha, inicioTarde, salas) {
    var espacos = [];
    var i;
    for (i = 1; i <= salas; i += 1) {
      espacos.push({
        id: id + "-sala-" + i,
        escolaId: id,
        nome: "Sala " + i,
        tipo: "sala",
        capacidade: 32
      });
    }
    espacos.push(
      { id: id + "-arte", escolaId: id, nome: "Sala de Arte", tipo: "arte", capacidade: 32 },
      { id: id + "-quadra", escolaId: id, nome: "Quadra de Esportes", tipo: "quadra", capacidade: 60 },
      { id: id + "-informatica", escolaId: id, nome: "Sala de Informática", tipo: "informatica", capacidade: 30 },
      { id: id + "-biblioteca", escolaId: id, nome: "Biblioteca", tipo: "biblioteca", capacidade: 30 },
      { id: id + "-projetos", escolaId: id, nome: "Sala de Projetos", tipo: "projeto", capacidade: 32 }
    );

    return {
      id: id,
      nome: nome,
      curto: curto,
      turnos: {
        manha: turno(inicioManha),
        tarde: turno(inicioTarde)
      },
      espacos: espacos
    };
  }

  function professor(id, nome, curto, maxSemana, disponibilidade) {
    return {
      id: id,
      nome: nome,
      curto: curto,
      maxSemana: maxSemana,
      disponibilidade: disponibilidade
    };
  }

  function janela(escolaId, turnoId, dias) {
    return { escolaId: escolaId, turno: turnoId, dias: dias };
  }

  var TODOS = ["seg", "ter", "qua", "qui", "sex"];

  function turma(id, escolaId, nome, ano, turnoId, alunos, salaId) {
    return {
      id: id,
      escolaId: escolaId,
      nome: nome,
      ano: ano,
      turno: turnoId,
      alunos: alunos,
      salaId: salaId
    };
  }

  function necessidade(id, turmaId, componenteId, professorId, aulas, espacoTipo) {
    return {
      id: id,
      turmaId: turmaId,
      componenteId: componenteId,
      professorId: professorId,
      aulas: aulas,
      espacoTipo: espacoTipo || "sala"
    };
  }

  function criar() {
    var escolas = [
      escola("A", "EMEF Horizonte", "Horizonte", "07:00", "13:00", 4),
      escola("B", "EMEF Nascente", "Nascente", "07:30", "13:15", 4),
      escola("C", "EMEI Ipê Amarelo", "Ipê Amarelo", "07:45", "13:30", 3)
    ];

    var professores = [
      /* Regentes da EMEF Horizonte */
      professor("p-a1", "Ana Clara", "Ana Clara", 25, [janela("A", "manha", TODOS)]),
      professor("p-a2", "Beatriz Lima", "Beatriz", 25, [janela("A", "manha", TODOS)]),
      professor("p-a3", "Carlos Eduardo", "Carlos", 25, [janela("A", "manha", TODOS)]),
      professor("p-a4", "Débora Nunes", "Débora", 25, [janela("A", "manha", TODOS)]),

      /* Regentes da EMEF Nascente */
      professor("p-b1", "Eduardo Paz", "Eduardo", 25, [janela("B", "manha", TODOS)]),
      professor("p-b2", "Fernanda Rocha", "Fernanda", 25, [janela("B", "manha", TODOS)]),
      professor("p-b3", "Gabriela Souza", "Gabriela", 25, [janela("B", "tarde", TODOS)]),
      professor("p-b4", "Henrique Alves", "Henrique", 25, [janela("B", "tarde", TODOS)]),

      /* Regentes da EMEI Ipê Amarelo */
      professor("p-c1", "Isabela Martins", "Isabela", 25, [janela("C", "manha", TODOS)]),
      professor("p-c2", "João Pedro", "João Pedro", 25, [janela("C", "manha", TODOS)]),
      professor("p-c3", "Karina Lopes", "Karina", 25, [janela("C", "tarde", TODOS)]),

      /* Especialistas que atendem mais de uma escola */
      professor("p-arte-ab", "Lúcia Ferreira", "Lúcia", 20, [
        janela("A", "manha", ["seg", "ter", "qua"]),
        janela("B", "manha", ["qua", "qui", "sex"]),
        janela("B", "tarde", ["qua", "qui", "sex"])
      ]),
      professor("p-arte-c", "Marcos Vinícius", "Marcos", 20, [janela("C", "manha", TODOS), janela("C", "tarde", TODOS)]),
      professor("p-ef-ab", "Natália Gomes", "Natália", 20, [
        janela("A", "manha", ["seg", "ter"]),
        janela("B", "manha", ["ter", "qua", "qui"]),
        janela("B", "tarde", ["ter", "qua", "qui"])
      ]),
      professor("p-corpo-c", "Otávio Ramos", "Otávio", 20, [janela("C", "manha", TODOS), janela("C", "tarde", TODOS)]),
      professor("p-info-a", "Patrícia Melo", "Patrícia", 20, [janela("A", "manha", ["qui", "sex"])]),
      professor("p-info-bc", "Rafael Costa", "Rafael", 20, [
        janela("B", "manha", ["seg", "ter", "qua"]),
        janela("B", "tarde", ["seg", "ter", "qua"]),
        janela("C", "manha", ["qui", "sex"]),
        janela("C", "tarde", ["qui", "sex"])
      ]),
      professor("p-bib", "Sônia Duarte", "Sônia", 16, [
        janela("A", "manha", ["seg"]),
        janela("B", "manha", ["ter"]),
        janela("B", "tarde", ["ter"]),
        janela("C", "manha", ["qua"]),
        janela("C", "tarde", ["qua"])
      ])
    ];

    var turmas = [
      turma("t-a1", "A", "1º ano A", "1º ano", "manha", 26, "A-sala-1"),
      turma("t-a2", "A", "2º ano A", "2º ano", "manha", 28, "A-sala-2"),
      turma("t-a3", "A", "3º ano A", "3º ano", "manha", 27, "A-sala-3"),
      turma("t-a4", "A", "4º ano A", "4º ano", "manha", 29, "A-sala-4"),

      turma("t-b1", "B", "5º ano A", "5º ano", "manha", 30, "B-sala-1"),
      turma("t-b2", "B", "5º ano B", "5º ano", "manha", 28, "B-sala-2"),
      turma("t-b3", "B", "4º ano B", "4º ano", "tarde", 27, "B-sala-3"),
      turma("t-b4", "B", "3º ano B", "3º ano", "tarde", 25, "B-sala-4"),

      turma("t-c1", "C", "Infantil I", "Educação Infantil", "manha", 22, "C-sala-1"),
      turma("t-c2", "C", "Infantil II", "Educação Infantil", "manha", 24, "C-sala-2"),
      turma("t-c3", "C", "Infantil III", "Educação Infantil", "tarde", 23, "C-sala-3")
    ];

    var necessidades = [];
    var regentes = {
      "t-a1": "p-a1", "t-a2": "p-a2", "t-a3": "p-a3", "t-a4": "p-a4",
      "t-b1": "p-b1", "t-b2": "p-b2", "t-b3": "p-b3", "t-b4": "p-b4",
      "t-c1": "p-c1", "t-c2": "p-c2", "t-c3": "p-c3"
    };
    var arte = { A: "p-arte-ab", B: "p-arte-ab", C: "p-arte-c" };
    var ef = { A: "p-ef-ab", B: "p-ef-ab", C: "p-corpo-c" };
    var info = { A: "p-info-a", B: "p-info-bc", C: "p-info-bc" };

    function add(turmaId, componenteId, professorId, aulas, espacoTipo) {
      necessidades.push(necessidade(
        "n-" + turmaId + "-" + componenteId,
        turmaId,
        componenteId,
        professorId,
        aulas,
        espacoTipo
      ));
    }

    turmas.forEach(function (t) {
      var escolaId = t.escolaId;
      var regente = regentes[t.id];

      if (escolaId === "C") {
        add(t.id, "linguagem", regente, 7, "sala");
        add(t.id, "matematica", regente, 4, "sala");
        add(t.id, "natureza", regente, 4, "sala");
        add(t.id, "projeto", regente, 4, "projeto");
        add(t.id, "arte", arte[escolaId], 2, "arte");
        add(t.id, "corpo", ef[escolaId], 2, "quadra");
        add(t.id, "informatica", info[escolaId], 1, "informatica");
        add(t.id, "biblioteca", "p-bib", 1, "biblioteca");
        return;
      }

      add(t.id, "portugues", regente, 5, "sala");
      add(t.id, "matematica", regente, 5, "sala");
      add(t.id, "ciencias", regente, 3, "sala");
      add(t.id, "historia", regente, 2, "sala");
      add(t.id, "geografia", regente, 2, "sala");
      add(t.id, "arte", arte[escolaId], 2, "arte");
      add(t.id, "edfisica", ef[escolaId], 2, "quadra");
      add(t.id, "informatica", info[escolaId], 2, "informatica");
      add(t.id, "biblioteca", "p-bib", 1, "biblioteca");
      add(t.id, "projeto", regente, 1, "projeto");
    });

    return {
      versao: 1,
      demonstracao: true,
      ano: 2027,
      dias: DIAS,
      componentes: COMPONENTES,
      escolas: escolas,
      professores: professores,
      turmas: turmas,
      necessidades: necessidades,
      regras: {
        deslocamentoMin: 15,
        maxAulasSeguidas: 4,
        evitarRepeticaoNoDia: true,
        evitarJanelas: true,
        preferirMesmaEscola: true,
        tentativas: 40
      }
    };
  }

  return {
    criar: criar,
    DIAS: DIAS,
    COMPONENTES: COMPONENTES
  };
});
