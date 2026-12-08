/*
  Portal SEMEC — Gerador de Horário Escolar
  Motor de geração e conferência.

  O que este arquivo faz:
    - transforma os dados da escola em aulas semanais;
    - monta a grade respeitando turma, professor, espaço e horário de sino;
    - confere conflitos entre escolas (professor em dois lugares ao mesmo tempo);
    - calcula a qualidade da grade e o que ficou faltando.

  Regras duras (nunca podem ser quebradas):
    1. uma turma não tem duas aulas no mesmo horário;
    2. um professor não está em duas escolas no mesmo horário;
    3. um espaço (sala, quadra, informática, biblioteca, projetos) não recebe
       duas turmas no mesmo horário;
    4. o professor só dá aula na escola, turno e dia em que está disponível;
    5. o professor respeita o máximo de aulas por semana;
    6. ao mudar de escola, o professor precisa do tempo de deslocamento.

  Regras de qualidade (podem ser quebradas, mas baixam a nota):
    - espalhar o mesmo componente nos dias da semana;
    - evitar aulas seguidas do mesmo componente;
    - evitar janelas livres no meio do turno do professor;
    - preferir o mesmo prédio no dia;
    - não passar do máximo de aulas seguidas.

  Este módulo não fala com a internet e não guarda dados. A tela decide
  o que mostrar e onde guardar. Em produção, o Apps Script confere tudo
  de novo antes de publicar.
*/

(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.HorarioMotor = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var REGRAS_PADRAO = {
    deslocamentoMin: 15,
    maxAulasSeguidas: 4,
    evitarRepeticaoNoDia: true,
    evitarJanelas: true,
    preferirMesmaEscola: true,
    tentativas: 40
  };

  var TIPOS_ESPACO = {
    sala: "Sala comum",
    arte: "Sala de Arte",
    quadra: "Quadra de Esportes",
    informatica: "Sala de Informática",
    biblioteca: "Biblioteca",
    projeto: "Sala de Projetos"
  };

  /* Utilidades ----------------------------------------------------------- */

  function horaMin(texto) {
    var partes = String(texto || "00:00").split(":");
    return Number(partes[0]) * 60 + Number(partes[1] || 0);
  }

  function minHora(total) {
    var h = Math.floor(total / 60);
    var m = total % 60;
    return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m;
  }

  function chave() {
    return Array.prototype.join.call(arguments, "|");
  }

  function clonar(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function indexar(dados) {
    var idx = {
      escolas: Object.create(null),
      professores: Object.create(null),
      turmas: Object.create(null),
      componentes: Object.create(null),
      espacos: Object.create(null),
      necessidades: Object.create(null),
      turmasPorEscola: Object.create(null),
      necessidadesPorTurma: Object.create(null),
      necessidadesPorProfessor: Object.create(null),
      espacosPorEscolaTipo: Object.create(null),
      dias: Object.create(null),
      slots: Object.create(null)
    };

    (dados.escolas || []).forEach(function (e) {
      idx.escolas[e.id] = e;
      idx.turmasPorEscola[e.id] = [];
      idx.espacosPorEscolaTipo[e.id] = Object.create(null);
      (e.espacos || []).forEach(function (esp) {
        idx.espacos[esp.id] = esp;
        if (!idx.espacosPorEscolaTipo[e.id][esp.tipo]) idx.espacosPorEscolaTipo[e.id][esp.tipo] = [];
        idx.espacosPorEscolaTipo[e.id][esp.tipo].push(esp);
      });
    });

    (dados.dias || []).forEach(function (d) { idx.dias[d.id] = d; });
    (dados.componentes || []).forEach(function (c) { idx.componentes[c.id] = c; });
    (dados.professores || []).forEach(function (p) { idx.professores[p.id] = p; });

    (dados.turmas || []).forEach(function (t) {
      idx.turmas[t.id] = t;
      if (!idx.turmasPorEscola[t.escolaId]) idx.turmasPorEscola[t.escolaId] = [];
      idx.turmasPorEscola[t.escolaId].push(t);
      idx.necessidadesPorTurma[t.id] = [];
    });

    (dados.necessidades || []).forEach(function (n) {
      idx.necessidades[n.id] = n;
      var turma = idx.turmas[n.turmaId];
      if (turma) {
        idx.necessidadesPorTurma[n.turmaId].push(n);
        if (!idx.necessidadesPorProfessor[n.professorId]) idx.necessidadesPorProfessor[n.professorId] = [];
        idx.necessidadesPorProfessor[n.professorId].push(n);
      }
    });

    (dados.escolas || []).forEach(function (e) {
      Object.keys(e.turnos || {}).forEach(function (turnoId) {
        idx.slots[e.id + "|" + turnoId] = slotsTurno(e.turnos[turnoId]);
      });
    });

    return idx;
  }

  function slotsTurno(turno) {
    var slots = [];
    var base = horaMin(turno.inicio);
    var p;
    for (p = 1; p <= turno.aulas; p += 1) {
      var acrescimo = 0;
      if (turno.intervaloApos && p > turno.intervaloApos) acrescimo = turno.intervaloMin || 0;
      var inicio = base + (p - 1) * turno.duracao + acrescimo;
      slots.push({
        periodo: p,
        inicioMin: inicio,
        fimMin: inicio + turno.duracao,
        inicio: minHora(inicio),
        fim: minHora(inicio + turno.duracao)
      });
    }
    return slots;
  }

  function slotsDaTurma(idx, turma) {
    var escola = idx.escolas[turma && turma.escolaId];
    if (!escola) return [];
    var slots = idx.slots[turma.escolaId + "|" + turma.turno] || [];
    var lista = [];
    (idx.dias ? Object.keys(idx.dias) : []).forEach(function (diaId) {
      slots.forEach(function (s) {
        lista.push({
          dia: diaId,
          periodo: s.periodo,
          inicioMin: s.inicioMin,
          fimMin: s.fimMin,
          inicio: s.inicio,
          fim: s.fim,
          turno: turma.turno,
          escolaId: turma.escolaId
        });
      });
    });
    return lista;
  }

  function intervaloDaAula(idx, aula) {
    var turma = idx.turmas[aula.turmaId];
    if (!turma) return null;
    var slots = idx.slots[turma.escolaId + "|" + turma.turno] || [];
    var slot = null;
    slots.forEach(function (s) { if (s.periodo === Number(aula.periodo)) slot = s; });
    if (!slot) return null;
    return {
      dia: aula.dia,
      inicioMin: slot.inicioMin,
      fimMin: slot.fimMin,
      inicio: slot.inicio,
      fim: slot.fim,
      escolaId: turma.escolaId,
      turno: turma.turno,
      periodo: slot.periodo
    };
  }

  function professorDisponivel(professor, escolaId, turno, dia) {
    return (professor.disponibilidade || []).some(function (j) {
      return j.escolaId === escolaId && j.turno === turno && (j.dias || []).indexOf(dia) !== -1;
    });
  }

  function disponibilidadeSlots(idx, professor, escolaId, turno) {
    var total = 0;
    (professor.disponibilidade || []).forEach(function (j) {
      if (j.escolaId === escolaId && j.turno === turno) total += (j.dias || []).length;
    });
    var slots = (idx.slots[escolaId + "|" + turno] || []).length;
    return total * slots;
  }

  function conflitoIntervalo(a, b, deslocamentoMin) {
    if (a.dia !== b.dia) return false;
    var folga = a.escolaId !== b.escolaId ? Math.max(0, Number(deslocamentoMin) || 0) : 0;
    return a.inicioMin < b.fimMin + folga && b.inicioMin < a.fimMin + folga;
  }

  function maxSequencia(intervalos) {
    var lista = intervalos.slice().sort(function (a, b) { return a.inicioMin - b.inicioMin; });
    var maior = 0;
    var atual = 0;
    var anterior = null;
    lista.forEach(function (it) {
      if (anterior && it.dia === anterior.dia && it.inicioMin <= anterior.fimMin + 5) {
        atual += 1;
      } else {
        atual = 1;
      }
      anterior = it;
      if (atual > maior) maior = atual;
    });
    return maior;
  }

  function gapsDoGrupo(intervalos) {
    if (intervalos.length < 2) return 0;
    var ordenado = intervalos.slice().sort(function (a, b) { return a.periodo - b.periodo; });
    var min = ordenado[0].periodo;
    var max = ordenado[ordenado.length - 1].periodo;
    return Math.max(0, max - min + 1 - ordenado.length);
  }

  function gruposProfessor(intervalos) {
    var grupos = Object.create(null);
    intervalos.forEach(function (it) {
      var k = chave(it.dia, it.escolaId, it.turno);
      if (!grupos[k]) grupos[k] = [];
      grupos[k].push(it);
    });
    return grupos;
  }

  function normalizarRegras(regras) {
    var r = {};
    Object.keys(REGRAS_PADRAO).forEach(function (k) { r[k] = REGRAS_PADRAO[k]; });
    Object.keys(regras || {}).forEach(function (k) { if (regras[k] !== undefined) r[k] = regras[k]; });
    r.deslocamentoMin = Math.max(0, Number(r.deslocamentoMin) || 0);
    r.maxAulasSeguidas = Math.max(1, Number(r.maxAulasSeguidas) || 1);
    r.tentativas = Math.min(200, Math.max(1, Number(r.tentativas) || 40));
    return r;
  }

  /* Semente aleatória reproduzível --------------------------------------- */

  function rngDe(seed) {
    var s = (Number(seed) || 1) >>> 0;
    return function () {
      s += 0x6D2B79F5;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Diagnóstico antes de gerar ------------------------------------------- */

  function diagnosticar(dados) {
    var idx = indexar(dados);
    var erros = [];
    var avisos = [];
    var cargaTurma = Object.create(null);
    var cargaProfessor = Object.create(null);

    (dados.turmas || []).forEach(function (t) {
      var escola = idx.escolas[t.escolaId];
      var turno = escola && escola.turnos && escola.turnos[t.turno];
      if (!escola) {
        erros.push({ titulo: "Turma sem escola", detalhe: t.nome + " não encontrou a escola " + t.escolaId + "." });
        return;
      }
      if (!turno) {
        erros.push({ titulo: "Turma sem turno", detalhe: t.nome + " está em um turno que a escola não oferece." });
        return;
      }
      cargaTurma[t.id] = 0;
    });

    (dados.necessidades || []).forEach(function (n) {
      var turma = idx.turmas[n.turmaId];
      var professor = idx.professores[n.professorId];
      var componente = idx.componentes[n.componenteId];
      if (!turma) {
        erros.push({ titulo: "Necessidade sem turma", detalhe: n.id + " aponta para uma turma que não existe." });
        return;
      }
      if (!professor) {
        erros.push({ titulo: "Necessidade sem professor", detalhe: n.id + " aponta para um professor que não existe." });
        return;
      }
      if (!componente) {
        erros.push({ titulo: "Necessidade sem componente", detalhe: n.id + " aponta para um componente que não existe." });
        return;
      }
      cargaTurma[turma.id] += Number(n.aulas) || 0;
      cargaProfessor[professor.id] = (cargaProfessor[professor.id] || 0) + (Number(n.aulas) || 0);

      if (!professorDisponivel(professor, turma.escolaId, turma.turno, "seg")) {
        var temAlgumDia = (professor.disponibilidade || []).some(function (j) {
          return j.escolaId === turma.escolaId && j.turno === turma.turno && (j.dias || []).length;
        });
        if (!temAlgumDia) {
          erros.push({
            titulo: "Professor fora da escola",
            detalhe: professor.nome + " não tem disponibilidade em " + (idx.escolas[turma.escolaId] || {}).nome + " no turno da " + turma.nome + "."
          });
        }
      }

      if (n.espacoTipo && n.espacoTipo !== "sala" && !(idx.espacosPorEscolaTipo[turma.escolaId][n.espacoTipo] || []).length) {
        erros.push({
          titulo: "Espaço não cadastrado",
          detalhe: (idx.escolas[turma.escolaId] || {}).nome + " não tem " + (TIPOS_ESPACO[n.espacoTipo] || n.espacoTipo) + "."
        });
      }
    });

    (dados.turmas || []).forEach(function (t) {
      var escola = idx.escolas[t.escolaId];
      var turno = escola && escola.turnos && escola.turnos[t.turno];
      if (!turno) return;
      var capacidade = turno.aulas * (dados.dias || []).length;
      var carga = cargaTurma[t.id] || 0;
      if (carga > capacidade) {
        erros.push({
          titulo: "Carga maior que a semana",
          detalhe: t.nome + " tem " + carga + " aulas previstas para " + capacidade + " horários."
        });
      } else if (carga < capacidade) {
        avisos.push({
          titulo: "Horários livres",
          detalhe: t.nome + " tem " + (capacidade - carga) + " horário(s) sem componente previsto."
        });
      }
    });

    (dados.professores || []).forEach(function (p) {
      var carga = cargaProfessor[p.id] || 0;
      if (carga > p.maxSemana) {
        erros.push({
          titulo: "Professor acima do máximo",
          detalhe: p.nome + " tem " + carga + " aulas previstas e o máximo é " + p.maxSemana + "."
        });
      }
      var disponiveis = 0;
      (p.disponibilidade || []).forEach(function (j) {
        disponiveis += disponibilidadeSlots(idx, p, j.escolaId, j.turno);
      });
      if (carga > disponiveis) {
        erros.push({
          titulo: "Agenda do professor não cabe",
          detalhe: p.nome + " precisa de " + carga + " aulas, mas só tem " + disponiveis + " horário(s) de disponibilidade."
        });
      }
    });

    (dados.escolas || []).forEach(function (e) {
      Object.keys(e.turnos || {}).forEach(function (turnoId) {
        var turno = e.turnos[turnoId];
        var capacidadeEspaco = turno.aulas * (dados.dias || []).length;
        (e.espacos || []).forEach(function (esp) {
          if (esp.tipo === "sala") return;
          var demanda = 0;
          (dados.turmas || []).forEach(function (t) {
            if (t.escolaId !== e.id || t.turno !== turnoId) return;
            (idx.necessidadesPorTurma[t.id] || []).forEach(function (n) {
              if (n.espacoTipo === esp.tipo) demanda += Number(n.aulas) || 0;
            });
          });
          if (demanda > capacidadeEspaco) {
            erros.push({
              titulo: "Espaço sobrecarregado",
              detalhe: esp.nome + " em " + e.nome + " precisa de " + demanda + " aulas e só tem " + capacidadeEspaco + " horários."
            });
          }
        });
      });
    });

    return { erros: erros, avisos: avisos, cargaTurma: cargaTurma, cargaProfessor: cargaProfessor };
  }

  /* Geração --------------------------------------------------------------- */

  function gerar(dados, opcoes) {
    opcoes = opcoes || {};
    var idx = indexar(dados);
    var regras = normalizarRegras(opcoes.regras || dados.regras);
    var fixas = Array.isArray(opcoes.fixas) ? clonar(opcoes.fixas) : [];
    var tentativas = opcoes.tentativas || regras.tentativas;
    var seedBase = Number(opcoes.seed) || 2027;
    var melhor = null;
    var i;

    for (i = 0; i < tentativas; i += 1) {
      var modo = opcoes.modoOrdem || (i % 2 === 0 ? "espacos" : "regentes");
      var tentativa = tentarUmaVez(idx, dados, regras, fixas, rngDe(seedBase + i * 7919), modo);
      tentativa.tentativa = i + 1;
      if (!melhor || comparar(tentativa, melhor) < 0) melhor = tentativa;
      if (melhor.faltandoTotal === 0 && melhor.conflitosTotal === 0 && melhor.qualidade >= 96) break;
    }

    melhor.seed = seedBase;
    melhor.tentativas = i;
    melhor.regras = regras;
    melhor.geradoEm = new Date().toISOString();
    return melhor;
  }

  function comparar(a, b) {
    if (a.faltandoTotal !== b.faltandoTotal) return a.faltandoTotal - b.faltandoTotal;
    if (a.conflitosTotal !== b.conflitosTotal) return a.conflitosTotal - b.conflitosTotal;
    return b.qualidade - a.qualidade;
  }

  function tentarUmaVez(idx, dados, regras, fixas, rng, modoOrdem) {
    var ctx = novoContexto(idx, dados, regras);
    var ignoradas = [];

    fixas.forEach(function (f) {
      var aula = normalizarAula(idx, f);
      if (!aula) {
        ignoradas.push({ aula: f, motivo: "A aula fixa está incompleta ou aponta para um registro que não existe." });
        return;
      }
      var erro = motivoParaNaoColocar(ctx, aula, true);
      if (erro) {
        ignoradas.push({ aula: f, motivo: erro });
        return;
      }
      aula.fixa = true;
      colocar(ctx, aula);
    });

    var unidades = [];
    (dados.necessidades || []).forEach(function (n) {
      var jaFixas = ctx.contagemNecessidade[n.id] || 0;
      var restantes = Math.max(0, (Number(n.aulas) || 0) - jaFixas);
      var u;
      for (u = 0; u < restantes; u += 1) {
        unidades.push({ necessidade: n, indice: u });
      }
    });

    /* O peso e o sorteio são calculados uma única vez por unidade. Assim a
       mesma semente produz a mesma grade em qualquer navegador, sem depender
       de quantas comparações o algoritmo de ordenação faz. */
    unidades.forEach(function (unidade) {
      unidade.peso = pesoOrdem(ctx, unidade.necessidade, modoOrdem) + (rng() - 0.5) * 6;
    });
    unidades.sort(function (a, b) {
      if (b.peso !== a.peso) return b.peso - a.peso;
      if (a.necessidade.id !== b.necessidade.id) return a.necessidade.id < b.necessidade.id ? -1 : 1;
      return a.indice - b.indice;
    });

    unidades.forEach(function (unidade) {
      var n = unidade.necessidade;
      var turma = idx.turmas[n.turmaId];
      var professor = idx.professores[n.professorId];
      if (!turma || !professor) return;
      var slots = slotsDaTurma(idx, turma);
      var melhorSlot = null;
      var melhorPontos = -Infinity;

      slots.forEach(function (slot) {
        if (ctx.ocupacaoTurma[chave(turma.id, slot.dia, slot.periodo)]) return;
        if (!professorDisponivel(professor, turma.escolaId, turma.turno, slot.dia)) return;
        if ((ctx.cargaProfessor[professor.id] || 0) >= professor.maxSemana) return;

        var intervalo = {
          dia: slot.dia,
          inicioMin: slot.inicioMin,
          fimMin: slot.fimMin,
          inicio: slot.inicio,
          fim: slot.fim,
          escolaId: turma.escolaId,
          turno: turma.turno,
          periodo: slot.periodo
        };
        if (conflitaComAgenda(ctx, professor.id, intervalo, regras.deslocamentoMin)) return;
        if (regras.maxAulasSeguidas) {
          var agenda = (ctx.agendaProfessor[professor.id] || []).concat([intervalo]);
          if (maxSequencia(agenda) > regras.maxAulasSeguidas) return;
        }

        var espacos = escolherEspacos(ctx, n, turma, slot);
        espacos.forEach(function (espaco) {
          var pontos = pontuar(ctx, n, turma, professor, slot, espaco, regras, rng);
          if (pontos > melhorPontos) {
            melhorPontos = pontos;
            melhorSlot = { slot: slot, espaco: espaco };
          }
        });
      });

      if (!melhorSlot) {
        ctx.naoColocadas.push(n);
        return;
      }

      colocar(ctx, {
        id: "h-" + (++ctx.sequencia),
        turmaId: turma.id,
        dia: melhorSlot.slot.dia,
        periodo: melhorSlot.slot.periodo,
        turno: turma.turno,
        componenteId: n.componenteId,
        professorId: n.professorId,
        espacoId: melhorSlot.espaco.id,
        necessidadeId: n.id,
        fixa: false
      });
    });

    return finalizar(ctx, idx, dados, regras, ignoradas);
  }

  function novoContexto(idx, dados, regras) {
    var ctx = {
      idx: idx,
      aulas: [],
      ocupacaoTurma: Object.create(null),
      ocupacaoEspaco: Object.create(null),
      agendaProfessor: Object.create(null),
      cargaProfessor: Object.create(null),
      contagemNecessidade: Object.create(null),
      contagemProfessorDia: Object.create(null),
      escolasProfessorDia: Object.create(null),
      componenteTurmaDia: Object.create(null),
      usoEspaco: Object.create(null),
      naoColocadas: [],
      sequencia: 0,
      regras: regras,
      diasCount: (dados.dias || []).length || 5
    };
    (dados.necessidades || []).forEach(function (n) {
      ctx.contagemNecessidade[n.id] = 0;
    });
    return ctx;
  }

  function normalizarAula(idx, aula) {
    if (!aula || !aula.turmaId || !aula.dia || !aula.periodo || !aula.componenteId || !aula.professorId) return null;
    var turma = idx.turmas[aula.turmaId];
    if (!turma) return null;
    var slots = idx.slots[turma.escolaId + "|" + turma.turno] || [];
    var valido = false;
    slots.forEach(function (s) { if (s.periodo === Number(aula.periodo)) valido = true; });
    if (!valido) return null;
    return {
      id: aula.id || "fixa",
      turmaId: aula.turmaId,
      dia: aula.dia,
      periodo: Number(aula.periodo),
      turno: turma.turno,
      componenteId: aula.componenteId,
      professorId: aula.professorId,
      espacoId: aula.espacoId,
      necessidadeId: aula.necessidadeId || "",
      fixa: Boolean(aula.fixa)
    };
  }

  function motivoParaNaoColocar(ctx, aula, permitirMesma) {
    var turma = ctx.idx.turmas[aula.turmaId];
    var professor = ctx.idx.professores[aula.professorId];
    if (!turma) return "Turma não encontrada.";
    if (!professor) return "Professor não encontrado.";
    if (!professorDisponivel(professor, turma.escolaId, turma.turno, aula.dia)) return "O professor não está disponível nesse dia e turno.";
    if ((ctx.cargaProfessor[professor.id] || 0) >= professor.maxSemana) return "O professor já atingiu o máximo de aulas da semana.";
    var intervalo = intervaloDaAula(ctx.idx, aula);
    if (!intervalo) return "Horário inválido para a turma.";
    var ocupada = ctx.ocupacaoTurma[chave(aula.turmaId, aula.dia, aula.periodo)];
    if (ocupada && !(permitirMesma && ocupada.id === aula.id)) return "A turma já tem aula nesse horário.";
    if (conflitaComAgenda(ctx, professor.id, intervalo, ctx.regras.deslocamentoMin, permitirMesma ? aula.id : null)) {
      return "O professor já está em outra aula nesse horário ou sem tempo de deslocamento.";
    }
    var espaco = ctx.idx.espacos[aula.espacoId];
    if (!espaco) return "Espaço não encontrado.";
    var ocupacaoEspaco = ctx.ocupacaoEspaco[chave(espaco.id, aula.dia, aula.periodo)];
    if (ocupacaoEspaco && !(permitirMesma && ocupacaoEspaco === aula.id)) return "O espaço já está ocupado nesse horário.";
    if (ctx.regras.maxAulasSeguidas) {
      var agenda = (ctx.agendaProfessor[professor.id] || []).concat([intervalo]);
      if (maxSequencia(agenda) > ctx.regras.maxAulasSeguidas) return "Passaria do máximo de aulas seguidas do professor.";
    }
    return "";
  }

  function conflitaComAgenda(ctx, professorId, intervalo, deslocamentoMin, ignorarId) {
    var agenda = ctx.agendaProfessor[professorId] || [];
    var i;
    for (i = 0; i < agenda.length; i += 1) {
      if (ignorarId && agenda[i].aulaId === ignorarId) continue;
      if (conflitoIntervalo(agenda[i], intervalo, deslocamentoMin)) return true;
    }
    return false;
  }

  function pesoOrdem(ctx, n, modoOrdem) {
    var turma = ctx.idx.turmas[n.turmaId];
    var professor = ctx.idx.professores[n.professorId];
    var peso = 0;
    var especialista = n.espacoTipo && n.espacoTipo !== "sala";
    if (especialista) peso += modoOrdem === "regentes" ? 20 : 80;
    else peso += modoOrdem === "regentes" ? 80 : 20;
    if (turma && professor) {
      var disponiveis = disponibilidadeSlots(ctx.idx, professor, turma.escolaId, turma.turno);
      var carga = (ctx.idx.necessidadesPorProfessor[professor.id] || []).reduce(function (soma, item) {
        return soma + (Number(item.aulas) || 0);
      }, 0);
      if (disponiveis > 0) peso += (carga / disponiveis) * 40;
    }
    peso += (Number(n.aulas) || 0) * 2;
    return peso;
  }

  function escolherEspacos(ctx, n, turma, slot) {
    if (!n.espacoTipo || n.espacoTipo === "sala") {
      var sala = ctx.idx.espacos[turma.salaId];
      if (!sala) return [];
      if (ctx.ocupacaoEspaco[chave(sala.id, slot.dia, slot.periodo)]) return [];
      return [sala];
    }
    var lista = (ctx.idx.espacosPorEscolaTipo[turma.escolaId] || {})[n.espacoTipo] || [];
    return lista.filter(function (esp) {
      return !ctx.ocupacaoEspaco[chave(esp.id, slot.dia, slot.periodo)];
    });
  }

  function pontuar(ctx, n, turma, professor, slot, espaco, regras, rng) {
    var pontos = 0;
    var mesmoDia = ctx.componenteTurmaDia[chave(turma.id, slot.dia, n.componenteId)] || 0;
    var tetoDia = Math.max(1, Math.ceil((Number(n.aulas) || 1) / ctx.diasCount));
    if (regras.evitarRepeticaoNoDia) {
      if (mesmoDia >= tetoDia) pontos -= (mesmoDia - tetoDia + 1) * 36;
      else if (mesmoDia > 0) pontos -= 1;
    } else {
      pontos -= mesmoDia * 8;
    }

    var antes = ctx.ocupacaoTurma[chave(turma.id, slot.dia, slot.periodo - 1)];
    var depois = ctx.ocupacaoTurma[chave(turma.id, slot.dia, slot.periodo + 1)];
    if ((antes && antes.componenteId === n.componenteId) || (depois && depois.componenteId === n.componenteId)) {
      pontos -= 14;
    }

    pontos -= (ctx.contagemProfessorDia[chave(professor.id, slot.dia)] || 0) * 0.5;

    var escolas = ctx.escolasProfessorDia[chave(professor.id, slot.dia)] || [];
    if (regras.preferirMesmaEscola) {
      if (escolas.indexOf(turma.escolaId) !== -1) pontos += 8;
      else if (escolas.length) pontos -= 8;
    }

    pontos += ganhoDeJanela(ctx, professor.id, turma.escolaId, turma.turno, slot) * 4;
    pontos += Math.max(0, 6 - (ctx.usoEspaco[espaco.id] || 0)) * 0.4;
    pontos += rng() * 2.5;
    return pontos;
  }

  function ganhoDeJanela(ctx, professorId, escolaId, turnoId, slot) {
    var grupo = (ctx.agendaProfessor[professorId] || []).filter(function (it) {
      return it.dia === slot.dia && it.escolaId === escolaId && it.turno === turnoId;
    });
    if (!grupo.length) return 0;
    var antes = gapsDoGrupo(grupo);
    var depois = gapsDoGrupo(grupo.concat([{
      dia: slot.dia,
      escolaId: escolaId,
      turno: turnoId,
      periodo: slot.periodo
    }]));
    return antes - depois;
  }

  function colocar(ctx, aula) {
    var intervalo = intervaloDaAula(ctx.idx, aula);
    aula.id = aula.id || ("h-" + (++ctx.sequencia));
    ctx.aulas.push(aula);
    ctx.ocupacaoTurma[chave(aula.turmaId, aula.dia, aula.periodo)] = aula;
    ctx.ocupacaoEspaco[chave(aula.espacoId, aula.dia, aula.periodo)] = aula.id;
    if (!ctx.agendaProfessor[aula.professorId]) ctx.agendaProfessor[aula.professorId] = [];
    ctx.agendaProfessor[aula.professorId].push({
      aulaId: aula.id,
      dia: aula.dia,
      inicioMin: intervalo.inicioMin,
      fimMin: intervalo.fimMin,
      inicio: intervalo.inicio,
      fim: intervalo.fim,
      escolaId: intervalo.escolaId,
      turno: intervalo.turno,
      periodo: intervalo.periodo
    });
    ctx.cargaProfessor[aula.professorId] = (ctx.cargaProfessor[aula.professorId] || 0) + 1;
    ctx.contagemNecessidade[aula.necessidadeId] = (ctx.contagemNecessidade[aula.necessidadeId] || 0) + 1;
    ctx.contagemProfessorDia[chave(aula.professorId, aula.dia)] = (ctx.contagemProfessorDia[chave(aula.professorId, aula.dia)] || 0) + 1;
    var chaveEscola = chave(aula.professorId, aula.dia);
    if (!ctx.escolasProfessorDia[chaveEscola]) ctx.escolasProfessorDia[chaveEscola] = [];
    if (ctx.escolasProfessorDia[chaveEscola].indexOf(intervalo.escolaId) === -1) {
      ctx.escolasProfessorDia[chaveEscola].push(intervalo.escolaId);
    }
    ctx.componenteTurmaDia[chave(aula.turmaId, aula.dia, aula.componenteId)] =
      (ctx.componenteTurmaDia[chave(aula.turmaId, aula.dia, aula.componenteId)] || 0) + 1;
    ctx.usoEspaco[aula.espacoId] = (ctx.usoEspaco[aula.espacoId] || 0) + 1;
  }

  function finalizar(ctx, idx, dados, regras, ignoradas) {
    var conferencia = validar(dados, ctx.aulas, { regras: regras, ignorarEstrutura: true });
    var faltando = conferencia.faltando;
    var aulas = ctx.aulas.slice().sort(ordenarAulas);
    return {
      aulas: aulas,
      faltando: faltando,
      faltandoTotal: faltando.reduce(function (soma, f) { return soma + f.quantidade; }, 0),
      conflitos: conferencia.conflitos,
      conflitosTotal: conferencia.conflitos.length,
      resumo: conferencia.resumo,
      qualidade: conferencia.qualidade,
      metricas: conferencia.metricas,
      ignoradas: ignoradas,
      naoColocadas: ctx.naoColocadas.map(function (n) {
        return { necessidadeId: n.id, turmaId: n.turmaId, componenteId: n.componenteId, professorId: n.professorId };
      })
    };
  }

  function ordenarAulas(a, b) {
    var ordemDia = { seg: 1, ter: 2, qua: 3, qui: 4, sex: 5 };
    if (a.dia !== b.dia) return (ordemDia[a.dia] || 0) - (ordemDia[b.dia] || 0);
    if (Number(a.periodo) !== Number(b.periodo)) return Number(a.periodo) - Number(b.periodo);
    return String(a.turmaId).localeCompare(String(b.turmaId));
  }

  /* Conferência ----------------------------------------------------------- */

  function validar(dados, aulas, opcoes) {
    opcoes = opcoes || {};
    var idx = indexar(dados);
    var regras = normalizarRegras(opcoes.regras || dados.regras);
    var conflitos = [];
    var faltando = [];
    var ocupacaoTurma = Object.create(null);
    var ocupacaoEspaco = Object.create(null);
    var agendaProfessor = Object.create(null);
    var cargaProfessor = Object.create(null);
    var contagemNecessidade = Object.create(null);
    var turmaDiaComponente = Object.create(null);
    var professorDia = Object.create(null);
    var escolasProfessorDia = Object.create(null);
    var usoEspaco = Object.create(null);

    function conflito(tipo, gravidade, titulo, detalhe, extra) {
      var item = { tipo: tipo, gravidade: gravidade, titulo: titulo, detalhe: detalhe };
      Object.keys(extra || {}).forEach(function (k) { item[k] = extra[k]; });
      conflitos.push(item);
    }

    (aulas || []).forEach(function (aula) {
      var turma = idx.turmas[aula.turmaId];
      var componente = idx.componentes[aula.componenteId];
      var professor = idx.professores[aula.professorId];
      var espaco = idx.espacos[aula.espacoId];
      var dia = idx.dias[aula.dia];
      if (!turma) {
        conflito("estrutura", "alta", "Turma não encontrada", "Uma aula aponta para uma turma que não existe.", { aulaId: aula.id });
        return;
      }
      if (!componente) {
        conflito("estrutura", "alta", "Componente não encontrado", "Uma aula aponta para um componente que não existe.", { aulaId: aula.id, turmaId: turma.id });
        return;
      }
      if (!professor) {
        conflito("estrutura", "alta", "Professor não encontrado", "Uma aula aponta para um professor que não existe.", { aulaId: aula.id, turmaId: turma.id });
        return;
      }
      if (!espaco) {
        conflito("estrutura", "alta", "Espaço não encontrado", "Uma aula aponta para um espaço que não existe.", { aulaId: aula.id, turmaId: turma.id });
        return;
      }
      if (!dia) {
        conflito("estrutura", "alta", "Dia inválido", "Uma aula está em um dia que não existe na semana.", { aulaId: aula.id });
        return;
      }
      var intervalo = intervaloDaAula(idx, aula);
      if (!intervalo) {
        conflito("estrutura", "alta", "Horário inválido", "Uma aula está fora dos horários do turno da turma.", { aulaId: aula.id, turmaId: turma.id });
        return;
      }

      var kTurma = chave(aula.turmaId, aula.dia, aula.periodo);
      if (ocupacaoTurma[kTurma]) {
        conflito("turma", "alta", "Turma com duas aulas", turma.nome + " tem mais de uma aula no mesmo horário.", {
          dia: aula.dia, periodo: aula.periodo, turmaId: turma.id
        });
      } else {
        ocupacaoTurma[kTurma] = aula;
      }

      var kEspaco = chave(aula.espacoId, aula.dia, aula.periodo);
      if (ocupacaoEspaco[kEspaco]) {
        conflito("espaco", "alta", "Espaço ocupado duas vezes", espaco.nome + " recebeu duas turmas no mesmo horário.", {
          dia: aula.dia, periodo: aula.periodo, espacoId: espaco.id
        });
      } else {
        ocupacaoEspaco[kEspaco] = aula;
      }

      if (!professorDisponivel(professor, turma.escolaId, turma.turno, aula.dia)) {
        conflito("disponibilidade", "alta", "Professor fora da disponibilidade", professor.nome + " foi colocado em " + (idx.escolas[turma.escolaId] || {}).nome + " em um dia ou turno em que não está disponível.", {
          dia: aula.dia, periodo: aula.periodo, professorId: professor.id, escolaId: turma.escolaId
        });
      }

      var necessidade = aula.necessidadeId ? idx.necessidades[aula.necessidadeId] : null;
      if (necessidade && necessidade.espacoTipo && necessidade.espacoTipo !== "sala" && espaco.tipo !== necessidade.espacoTipo) {
        conflito("espaco", "media", "Espaço diferente do previsto", componente.nome + " de " + turma.nome + " está em " + espaco.nome + ", mas precisa de " + (TIPOS_ESPACO[necessidade.espacoTipo] || necessidade.espacoTipo) + ".", {
          dia: aula.dia, periodo: aula.periodo, espacoId: espaco.id
        });
      }

      if (!agendaProfessor[professor.id]) agendaProfessor[professor.id] = [];
      agendaProfessor[professor.id].push({
        aulaId: aula.id, dia: aula.dia, inicioMin: intervalo.inicioMin, fimMin: intervalo.fimMin,
        inicio: intervalo.inicio, fim: intervalo.fim, escolaId: turma.escolaId, turno: turma.turno, periodo: intervalo.periodo
      });
      cargaProfessor[professor.id] = (cargaProfessor[professor.id] || 0) + 1;
      contagemNecessidade[aula.necessidadeId] = (contagemNecessidade[aula.necessidadeId] || 0) + 1;
      var kComp = chave(aula.turmaId, aula.dia, aula.componenteId);
      turmaDiaComponente[kComp] = (turmaDiaComponente[kComp] || 0) + 1;
      var kProfDia = chave(professor.id, aula.dia);
      professorDia[kProfDia] = (professorDia[kProfDia] || 0) + 1;
      if (!escolasProfessorDia[kProfDia]) escolasProfessorDia[kProfDia] = [];
      if (escolasProfessorDia[kProfDia].indexOf(turma.escolaId) === -1) escolasProfessorDia[kProfDia].push(turma.escolaId);
      usoEspaco[espaco.id] = (usoEspaco[espaco.id] || 0) + 1;
    });

    /* Professor em dois lugares / sem deslocamento */
    Object.keys(agendaProfessor).forEach(function (professorId) {
      var agenda = agendaProfessor[professorId].sort(function (a, b) { return a.inicioMin - b.inicioMin; });
      var i;
      var j;
      for (i = 0; i < agenda.length; i += 1) {
        for (j = i + 1; j < agenda.length; j += 1) {
          if (agenda[j].dia !== agenda[i].dia) continue;
          if (agenda[j].inicioMin >= agenda[i].fimMin + regras.deslocamentoMin && agenda[i].escolaId !== agenda[j].escolaId) break;
          if (conflitoIntervalo(agenda[i], agenda[j], regras.deslocamentoMin)) {
            var professor = idx.professores[professorId];
            var detalhe = agenda[i].escolaId === agenda[j].escolaId
              ? professor.nome + " está em duas aulas no mesmo horário."
              : professor.nome + " está em escolas diferentes sem o tempo de deslocamento de " + regras.deslocamentoMin + " minutos.";
            conflito("professor", "alta", "Professor em dois lugares", detalhe, {
              dia: agenda[i].dia,
              periodo: agenda[i].periodo,
              professorId: professorId
            });
          }
        }
      }
    });

    /* Máximo semanal e aulas seguidas */
    Object.keys(agendaProfessor).forEach(function (professorId) {
      var professor = idx.professores[professorId];
      if (!professor) return;
      if ((cargaProfessor[professorId] || 0) > professor.maxSemana) {
        conflito("carga", "alta", "Professor acima do máximo", professor.nome + " tem " + cargaProfessor[professorId] + " aulas e o máximo é " + professor.maxSemana + ".", {
          professorId: professorId
        });
      }
      var maior = maxSequencia(agendaProfessor[professorId]);
      if (regras.maxAulasSeguidas && maior > regras.maxAulasSeguidas) {
        conflito("sequencia", "media", "Muitas aulas seguidas", professor.nome + " tem " + maior + " aulas seguidas (máximo " + regras.maxAulasSeguidas + ").", {
          professorId: professorId
        });
      }
    });

    /* Aulas faltando por necessidade */
    (dados.necessidades || []).forEach(function (n) {
      var feitas = contagemNecessidade[n.id] || 0;
      if (feitas < Number(n.aulas)) {
        var turma = idx.turmas[n.turmaId] || {};
        faltando.push({
          necessidadeId: n.id,
          turmaId: n.turmaId,
          escolaId: turma.escolaId,
          componenteId: n.componenteId,
          professorId: n.professorId,
          aulas: Number(n.aulas),
          quantidade: Number(n.aulas) - feitas
        });
      }
    });

    /* Estrutura: carga por turma maior que a semana */
    if (!opcoes.ignorarEstrutura) {
      (dados.turmas || []).forEach(function (t) {
        var escola = idx.escolas[t.escolaId];
        var turno = escola && escola.turnos && escola.turnos[t.turno];
        if (!turno) return;
        var capacidade = turno.aulas * (dados.dias || []).length;
        var carga = (idx.necessidadesPorTurma[t.id] || []).reduce(function (soma, n) { return soma + (Number(n.aulas) || 0); }, 0);
        if (carga > capacidade) {
          conflito("carga", "alta", "Carga maior que a semana", t.nome + " tem " + carga + " aulas previstas para " + capacidade + " horários.", {
            turmaId: t.id
          });
        }
      });
    }

    var metricas = calcularMetricas(idx, dados, aulas, {
      turmaDiaComponente: turmaDiaComponente,
      professorDia: professorDia,
      escolasProfessorDia: escolasProfessorDia,
      agendaProfessor: agendaProfessor,
      usoEspaco: usoEspaco,
      regras: regras
    });
    var qualidade = calcularQualidade(metricas, faltando, conflitos);
    var resumo = {
      aulas: (aulas || []).length,
      previstas: (dados.necessidades || []).reduce(function (soma, n) { return soma + (Number(n.aulas) || 0); }, 0),
      faltando: faltando.reduce(function (soma, f) { return soma + f.quantidade; }, 0),
      conflitos: conflitos.length,
      conflitosAltos: conflitos.filter(function (c) { return c.gravidade === "alta"; }).length,
      professores: Object.keys(cargaProfessor).length,
      turmas: Object.keys(ocupacaoTurma).length ? (dados.turmas || []).filter(function (t) {
        return (aulas || []).some(function (a) { return a.turmaId === t.id; });
      }).length : 0,
      espacos: Object.keys(usoEspaco).length,
      qualidade: qualidade
    };

    return {
      conflitos: conflitos,
      faltando: faltando,
      resumo: resumo,
      qualidade: qualidade,
      metricas: metricas
    };
  }

  function calcularMetricas(idx, dados, aulas, mapas) {
    var repetidas = 0;
    var adjacentes = 0;
    var janelas = 0;
    var trocasEscola = 0;
    var diasSeguidos = 0;
    var professorSobrecarregado = 0;

    Object.keys(mapas.turmaDiaComponente).forEach(function (k) {
      if (mapas.turmaDiaComponente[k] > 1) repetidas += mapas.turmaDiaComponente[k] - 1;
    });

    (aulas || []).forEach(function (aula) {
      var anterior = null;
      (aulas || []).forEach(function (outra) {
        if (outra.turmaId === aula.turmaId && outra.dia === aula.dia && Number(outra.periodo) === Number(aula.periodo) - 1) anterior = outra;
      });
      if (anterior && anterior.componenteId === aula.componenteId) adjacentes += 1;
    });

    Object.keys(mapas.agendaProfessor).forEach(function (professorId) {
      var grupos = gruposProfessor(mapas.agendaProfessor[professorId]);
      Object.keys(grupos).forEach(function (k) { janelas += gapsDoGrupo(grupos[k]); });
    });

    Object.keys(mapas.escolasProfessorDia).forEach(function (k) {
      var n = mapas.escolasProfessorDia[k].length;
      if (n > 1) trocasEscola += n - 1;
    });

    Object.keys(mapas.professorDia).forEach(function (k) {
      if (mapas.professorDia[k] > 6) professorSobrecarregado += 1;
      if (mapas.professorDia[k] > 4) diasSeguidos += 1;
    });

    return {
      repetidas: repetidas,
      adjacentes: adjacentes,
      janelas: janelas,
      trocasEscola: trocasEscola,
      diasSeguidos: diasSeguidos,
      professorSobrecarregado: professorSobrecarregado
    };
  }

  function calcularQualidade(metricas, faltando, conflitos) {
    var faltandoTotal = (faltando || []).reduce(function (soma, f) { return soma + f.quantidade; }, 0);
    var pontos = 0;
    pontos += faltandoTotal * 10;
    pontos += (metricas.repetidas || 0) * 1.5;
    pontos += (metricas.adjacentes || 0) * 2;
    pontos += (metricas.janelas || 0) * 0.2;
    pontos += (metricas.trocasEscola || 0) * 3;
    pontos += (metricas.professorSobrecarregado || 0) * 2;
    pontos += (conflitos || []).filter(function (c) { return c.gravidade === "alta"; }).length * 20;
    return Math.max(0, Math.min(100, Math.round(100 - pontos)));
  }

  /* Movimento manual ------------------------------------------------------ */

  function mover(dados, aulas, aulaId, dia, periodo, opcoes) {
    opcoes = opcoes || {};
    var idx = indexar(dados);
    var regras = normalizarRegras(opcoes.regras || dados.regras);
    var atual = null;
    (aulas || []).forEach(function (a) { if (a.id === aulaId) atual = a; });
    if (!atual) return { ok: false, erro: "A aula não foi encontrada." };
    var turma = idx.turmas[atual.turmaId];
    if (!turma) return { ok: false, erro: "A turma da aula não existe." };
    var slots = idx.slots[turma.escolaId + "|" + turma.turno] || [];
    var slot = null;
    slots.forEach(function (s) { if (s.periodo === Number(periodo)) slot = s; });
    if (!slot) return { ok: false, erro: "O horário escolhido não existe no turno da turma." };
    if (!idx.dias[dia]) return { ok: false, erro: "O dia escolhido não existe." };

    var candidata = clonar(atual);
    candidata.dia = dia;
    candidata.periodo = Number(periodo);

    var ocupada = null;
    (aulas || []).forEach(function (a) {
      if (a.id !== aulaId && a.turmaId === candidata.turmaId && a.dia === dia && Number(a.periodo) === Number(periodo)) ocupada = a;
    });
    if (ocupada) {
      if (opcoes.trocar === false) {
        return { ok: false, erro: "A turma já tem " + nomeComponente(idx, ocupada.componenteId) + " nesse horário." };
      }
      return trocarAulas(dados, aulas, atual, ocupada, idx, regras);
    }

    var professor = idx.professores[candidata.professorId];
    if (!professor) return { ok: false, erro: "O professor da aula não existe." };
    if (!professorDisponivel(professor, turma.escolaId, turma.turno, dia)) {
      return { ok: false, erro: "O professor não está disponível nesse dia e turno." };
    }

    var intervalo = intervaloDaAula(idx, candidata);
    var conflitoProfessor = false;
    (aulas || []).forEach(function (a) {
      if (a.id === aulaId) return;
      if (a.professorId !== candidata.professorId) return;
      var outro = intervaloDaAula(idx, a);
      if (outro && conflitoIntervalo(intervalo, outro, regras.deslocamentoMin)) conflitoProfessor = true;
    });
    if (conflitoProfessor) return { ok: false, erro: "O professor já está em outra aula nesse horário ou sem tempo de deslocamento." };

    if (regras.maxAulasSeguidas) {
      var agendaOutros = [];
      (aulas || []).forEach(function (a) {
        if (a.id === aulaId || a.professorId !== professor.id) return;
        var outro = intervaloDaAula(idx, a);
        if (outro) {
          agendaOutros.push({
            aulaId: a.id, dia: outro.dia, inicioMin: outro.inicioMin, fimMin: outro.fimMin,
            inicio: outro.inicio, fim: outro.fim, escolaId: outro.escolaId, turno: outro.turno, periodo: outro.periodo
          });
        }
      });
      agendaOutros.push({
        aulaId: aulaId, dia: intervalo.dia, inicioMin: intervalo.inicioMin, fimMin: intervalo.fimMin,
        escolaId: intervalo.escolaId, turno: intervalo.turno, periodo: intervalo.periodo
      });
      if (maxSequencia(agendaOutros) > regras.maxAulasSeguidas) {
        return { ok: false, erro: "O professor passaria do máximo de " + regras.maxAulasSeguidas + " aulas seguidas." };
      }
    }

    var conflitoEspaco = false;
    (aulas || []).forEach(function (a) {
      if (a.id === aulaId) return;
      if (a.espacoId !== candidata.espacoId) return;
      if (a.dia === dia && Number(a.periodo) === Number(periodo)) conflitoEspaco = true;
    });
    if (conflitoEspaco) return { ok: false, erro: "O espaço já está ocupado nesse horário." };

    var novas = (aulas || []).map(function (a) {
      if (a.id !== aulaId) return a;
      var nova = clonar(a);
      nova.dia = dia;
      nova.periodo = Number(periodo);
      nova.fixa = true;
      return nova;
    });
    return { ok: true, aulas: novas, aula: novas.filter(function (a) { return a.id === aulaId; })[0] };
  }

  function trocarAulas(dados, aulas, a, b, idx, regras) {
    var turmaA = idx.turmas[a.turmaId];
    var turmaB = idx.turmas[b.turmaId];
    if (!turmaA || !turmaB || turmaA.id !== turmaB.id) {
      return { ok: false, erro: "Só é possível trocar aulas da mesma turma." };
    }
    var turma = turmaA;
    var profA = idx.professores[a.professorId];
    var profB = idx.professores[b.professorId];
    if (!profA || !profB) return { ok: false, erro: "O professor de uma das aulas não existe." };

    var diaA = a.dia;
    var diaB = b.dia;
    var perA = Number(a.periodo);
    var perB = Number(b.periodo);

    if (!professorDisponivel(profA, turma.escolaId, turma.turno, diaB)) {
      return { ok: false, erro: profA.nome + " não está disponível em " + nomeDia(idx, diaB) + " para trocar de horário." };
    }
    if (!professorDisponivel(profB, turma.escolaId, turma.turno, diaA)) {
      return { ok: false, erro: profB.nome + " não está disponível em " + nomeDia(idx, diaA) + " para trocar de horário." };
    }

    var ocupacaoEspaco = Object.create(null);
    var agenda = Object.create(null);
    (aulas || []).forEach(function (x) {
      if (!x || x.id === a.id || x.id === b.id) return;
      var outro = intervaloDaAula(idx, x);
      if (!outro) return;
      ocupacaoEspaco[chave(x.espacoId, x.dia, x.periodo)] = true;
      if (!agenda[x.professorId]) agenda[x.professorId] = [];
      agenda[x.professorId].push({
        aulaId: x.id, dia: outro.dia, inicioMin: outro.inicioMin, fimMin: outro.fimMin,
        inicio: outro.inicio, fim: outro.fim, escolaId: outro.escolaId, turno: outro.turno, periodo: outro.periodo
      });
    });

    var ia = intervaloEmSlot(idx, turma, diaB, perB);
    var ib = intervaloEmSlot(idx, turma, diaA, perA);
    if (!ia || !ib) return { ok: false, erro: "Um dos horários da troca não existe no turno da turma." };

    if (ocupacaoEspaco[chave(a.espacoId, diaB, perB)]) {
      return { ok: false, erro: nomeEspacoNoMotor(idx, a.espacoId) + " já está ocupado no horário de destino." };
    }
    if (ocupacaoEspaco[chave(b.espacoId, diaA, perA)]) {
      return { ok: false, erro: nomeEspacoNoMotor(idx, b.espacoId) + " já está ocupado no horário de destino." };
    }

    function cabeNaAgenda(professor, intervalo) {
      var lista = agenda[professor.id] || [];
      var i;
      for (i = 0; i < lista.length; i += 1) {
        if (conflitoIntervalo(lista[i], intervalo, regras.deslocamentoMin)) return false;
      }
      return true;
    }

    if (!cabeNaAgenda(profA, ia)) {
      return { ok: false, erro: profA.nome + " já está em outra aula no horário de destino ou sem tempo de deslocamento." };
    }
    if (!cabeNaAgenda(profB, ib)) {
      return { ok: false, erro: profB.nome + " já está em outra aula no horário de destino ou sem tempo de deslocamento." };
    }
    if (profA.id === profB.id && conflitoIntervalo(ia, ib, 0)) {
      return { ok: false, erro: "O professor ficaria em duas aulas no mesmo horário." };
    }

    if (regras.maxAulasSeguidas) {
      function sequenciaOk(professor, intervalos) {
        var lista = (agenda[professor.id] || []).slice();
        intervalos.forEach(function (intervalo) {
          lista.push({
            aulaId: "troca", dia: intervalo.dia, inicioMin: intervalo.inicioMin, fimMin: intervalo.fimMin,
            escolaId: intervalo.escolaId, turno: intervalo.turno, periodo: intervalo.periodo
          });
        });
        return maxSequencia(lista) <= regras.maxAulasSeguidas;
      }
      if (profA.id === profB.id) {
        if (!sequenciaOk(profA, [ia, ib])) {
          return { ok: false, erro: "A troca passaria do máximo de " + regras.maxAulasSeguidas + " aulas seguidas." };
        }
      } else {
        if (!sequenciaOk(profA, [ia]) || !sequenciaOk(profB, [ib])) {
          return { ok: false, erro: "A troca passaria do máximo de " + regras.maxAulasSeguidas + " aulas seguidas." };
        }
      }
    }

    var novas = (aulas || []).map(function (x) {
      if (x.id === a.id) {
        var copiaA = clonar(a);
        copiaA.dia = diaB;
        copiaA.periodo = perB;
        copiaA.fixa = true;
        return copiaA;
      }
      if (x.id === b.id) {
        var copiaB = clonar(b);
        copiaB.dia = diaA;
        copiaB.periodo = perA;
        copiaB.fixa = true;
        return copiaB;
      }
      return x;
    });
    return { ok: true, aulas: novas, trocada: true, aula: novas.filter(function (x) { return x.id === a.id; })[0] };
  }

  function intervaloEmSlot(idx, turma, dia, periodo) {
    var slots = idx.slots[turma.escolaId + "|" + turma.turno] || [];
    var slot = null;
    slots.forEach(function (s) { if (s.periodo === Number(periodo)) slot = s; });
    if (!slot) return null;
    return {
      dia: dia,
      inicioMin: slot.inicioMin,
      fimMin: slot.fimMin,
      inicio: slot.inicio,
      fim: slot.fim,
      escolaId: turma.escolaId,
      turno: turma.turno,
      periodo: slot.periodo
    };
  }

  function nomeDia(idx, id) {
    return (idx.dias[id] || {}).nome || id;
  }

  function nomeEspacoNoMotor(idx, id) {
    return (idx.espacos[id] || {}).nome || "O espaço";
  }

  function nomeComponente(idx, id) {
    return (idx.componentes[id] || {}).nome || "aula";
  }

  /* Resumos para a tela --------------------------------------------------- */

  function resumoProfessor(dados, aulas, professorId) {
    var idx = indexar(dados);
    var professor = idx.professores[professorId];
    var lista = (aulas || []).filter(function (a) { return a.professorId === professorId; });
    var porDia = Object.create(null);
    var escolas = [];
    lista.forEach(function (a) {
      var turma = idx.turmas[a.turmaId];
      if (!turma) return;
      if (!porDia[a.dia]) porDia[a.dia] = [];
      porDia[a.dia].push(a);
      if (escolas.indexOf(turma.escolaId) === -1) escolas.push(turma.escolaId);
    });
    return {
      professor: professor,
      total: lista.length,
      escolas: escolas,
      porDia: porDia
    };
  }

  function resumoEspaco(dados, aulas, espacoId) {
    var idx = indexar(dados);
    var espaco = idx.espacos[espacoId];
    var lista = (aulas || []).filter(function (a) { return a.espacoId === espacoId; });
    var turno = null;
    var turmas = [];
    lista.forEach(function (a) {
      var turma = idx.turmas[a.turmaId];
      if (turma) {
        if (!turno) turno = turma.turno;
        if (turmas.indexOf(turma.id) === -1) turmas.push(turma.id);
      }
    });
    return { espaco: espaco, total: lista.length, turno: turno, turmas: turmas, aulas: lista };
  }

  function resumoRede(dados, aulas) {
    var idx = indexar(dados);
    var professores = (dados.professores || []).filter(function (p) {
      var escolas = [];
      (p.disponibilidade || []).forEach(function (j) { if (escolas.indexOf(j.escolaId) === -1) escolas.push(j.escolaId); });
      return escolas.length > 1;
    });
    var compartilhados = professores.map(function (p) {
      var escolas = [];
      (p.disponibilidade || []).forEach(function (j) { if (escolas.indexOf(j.escolaId) === -1) escolas.push(j.escolaId); });
      return {
        professor: p,
        escolas: escolas,
        aulas: (aulas || []).filter(function (a) { return a.professorId === p.id; }).length
      };
    });
    return { compartilhados: compartilhados };
  }

  /* Exportação ----------------------------------------------------------- */

  function paraCSV(dados, aulas, escolaId) {
    var idx = indexar(dados);
    var linhas = [["Dia", "Aula", "Início", "Fim", "Turma", "Componente", "Professor", "Espaço"]];
    (aulas || []).forEach(function (a) {
      var turma = idx.turmas[a.turmaId];
      if (!turma || (escolaId && turma.escolaId !== escolaId)) return;
      var comp = idx.componentes[a.componenteId] || {};
      var prof = idx.professores[a.professorId] || {};
      var esp = idx.espacos[a.espacoId] || {};
      var intervalo = intervaloDaAula(idx, a) || {};
      var dia = idx.dias[a.dia] || {};
      linhas.push([
        dia.nome || a.dia,
        a.periodo + "ª",
        intervalo.inicio || "",
        intervalo.fim || "",
        turma.nome,
        comp.nome || "",
        prof.nome || "",
        esp.nome || ""
      ]);
    });
    return linhas.map(function (linha) {
      return linha.map(function (valor) {
        var texto = String(valor == null ? "" : valor);
        if (/[";\n]/.test(texto)) texto = '"' + texto.replace(/"/g, '""') + '"';
        return texto;
      }).join(";");
    }).join("\r\n");
  }

  return {
    REGRAS_PADRAO: REGRAS_PADRAO,
    TIPOS_ESPACO: TIPOS_ESPACO,
    indexar: indexar,
    slotsTurno: slotsTurno,
    slotsDaTurma: slotsDaTurma,
    intervaloDaAula: intervaloDaAula,
    professorDisponivel: professorDisponivel,
    disponibilidadeSlots: disponibilidadeSlots,
    diagnosticar: diagnosticar,
    gerar: gerar,
    validar: validar,
    mover: mover,
    resumoProfessor: resumoProfessor,
    resumoEspaco: resumoEspaco,
    resumoRede: resumoRede,
    paraCSV: paraCSV,
    horaMin: horaMin,
    minHora: minHora,
    normalizarRegras: normalizarRegras
  };
});
