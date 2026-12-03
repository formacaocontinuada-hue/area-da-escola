/* Registrar presença: QR do crachá, registro manual com documento, sem internet */
(function (AF) {
  'use strict';
  const { D, esc, iniciais, guia, painel, linha, lista, pill, botao, link, acoes } = AF;
  AF.estado.fila = [];          // presenças guardadas no aparelho, esperando internet
  AF.estado.semInternet = false; // só para testar
  AF.estado.leitura = null;      // { alvo, p, como }
  AF.estado.manual = null;       // id do alvo com a busca manual aberta
  AF.estado.ultimo = null;       // última presença confirmada

  const offline = () => AF.estado.semInternet || !navigator.onLine;

  // Um "alvo" é um encontro ou um evento
  function alvo(id) {
    const e = AF.encontro(id);
    if (e) return { id, tipo: 'Encontro', titulo: e.titulo, sub: AF.dataBR(e.data, true) + ' · ' + e.inicio + ' às ' + e.fim + ' · ' + e.local, presentes: e.presentes, pessoas: D.pessoas, voltar: '#/encontro/' + id };
    const v = AF.evento(id);
    if (v) return { id, tipo: 'Evento', titulo: v.nome, sub: AF.dataBR(v.data, true) + ' · ' + v.local, presentes: v.presentes, pessoas: D.pessoas, voltar: '#/evento/' + id };
    return null;
  }
  const naFila = (a, pid) => AF.estado.fila.some((f) => f.alvo === a.id && f.p === pid);
  const presente = (a, pid) => a.presentes.find((x) => x.p === pid) || AF.estado.fila.find((f) => f.alvo === a.id && f.p === pid);

  function situacaoInternet() {
    const n = AF.estado.fila.length;
    return offline()
      ? '<div class="af-pedido af-offline">' + guia('sem-conexao', '<b>Sem internet.</b> Pode continuar registrando: ' + (n ? '<b>' + n + (n > 1 ? ' presenças estão guardadas' : ' presença está guardada') + '</b> neste aparelho e vão' : 'as presenças ficam guardadas neste aparelho e vão') + ' sozinhas quando a internet voltar.') +
        acoes(botao('internet', 'Teste: voltar a internet', 'button-ghost af-teste')) + '</div>'
      : '<p class="af-online">' + pill('pill-ok', 'Com internet') + ' As presenças vão direto para o sistema. ' +
        '<button class="af-link af-teste" type="button" data-acao="internet">Testar sem internet</button></p>';
  }

  AF.TELAS.presenca = (partes) => {
    if (partes[1]) return telaLeitor(partes[1]);
    const futuros = D.encontros.slice().sort((a, b) => b.data.localeCompare(a.data));
    return {
      titulo: 'Registrar presença', lugar: 'escola', caminho: [[D.regras.formacaoEscola.nome, '#/escola'], ['Registrar presença']],
      html: guia('qr-code', 'Para qual <b>encontro</b> ou <b>evento</b> você vai registrar a presença? Toque nele.') +
        situacaoInternet() +
        painel('Encontros', 'Encontros da escola', lista(futuros.map((e) => linha('#/presenca/' + e.id, '', e.titulo,
          esc(AF.dataBR(e.data, true)),
          e.presentes.length ? pill('pill-ok', e.presentes.length + ' presentes') : '')))) +
''
    };
  };

  function telaLeitor(id) {
    const a = alvo(id);
    if (!a) return { titulo: 'Registrar presença', lugar: 'escola', caminho: [['Registrar presença', '#/presenca'], ['Não encontrado']], html: guia('404', 'Não achei esse encontro. <a href="#/presenca">Escolha de novo</a>.') };
    const L = AF.estado.leitura && AF.estado.leitura.alvo === id ? AF.estado.leitura : null;
    const total = a.pessoas.length;
    const qtd = a.presentes.length + AF.estado.fila.filter((f) => f.alvo === id).length;
    let corpo;

    if (L) {
      const p = AF.pessoa(L.p);
      const ja = presente(a, p.id);
      corpo = ja
        ? guia('presenca-duplicada', '<b>' + esc(p.nome) + '</b> já está com presença registrada às ' + esc(ja.hora) + '. Não precisa registrar de novo.') + acoes(botao('cancelarLeitura', 'Entendi'))
        : '<section class="panel af-confirma">' +
            '<p class="kicker">' + (L.como === 'QR' ? 'Li o QR do crachá' : 'Registro manual') + '</p>' +
            '<div class="af-foto-grande" aria-hidden="true">' + esc(iniciais(p.nome)) + '<small>foto</small></div>' +
            '<h2>' + esc(p.nome) + '</h2><p>' + esc(p.cargo) + ' · ' + esc(p.escola) + '</p>' +
            '<p class="af-pergunta">É esta pessoa que está na sua frente?</p>' +
            (L.como === 'QR' ? '' :
              '<div class="af-doc">' + AF.campo('Documento que você viu', '<select id="docTipo"><option value="">Escolha…</option><option>RG</option><option>CNH</option><option>Carteira funcional</option><option>Outro documento com foto</option></select>') +
              '<label class="check"><input type="checkbox" id="docVisto"><span>Conferi o documento com foto e é a mesma pessoa.<small>Sem documento, o registro manual não pode ser feito.</small></span></label></div>') +
            acoes(botao('confirmarPresenca', 'Sim, confirmar presença'), botao('cancelarLeitura', 'Não é essa pessoa', 'button-ghost')) +
          '</section>';
    } else if (AF.estado.lote && AF.estado.lote.alvo === id) {
      const T = AF.estado.lote.tipo; const faltam = a.pessoas.filter((p) => !presente(a, p.id));
      corpo = guia(T === 'lista' ? 'documentos' : 'area-formador-02', T === 'lista'
          ? 'Tire uma <b>foto da lista assinada</b> e marque quem assinou.'
          : 'Marque quem participou e diga <b>por que</b> a escola está lançando a presença.') +
        '<section class="panel af-form">' +
        (T === 'lista' ? AF.campo('Foto da lista assinada', '<input type="file" accept="image/*" id="loteFoto">', 'Fica guardada com acesso restrito.')
          : AF.campo('Motivo', '<input type="text" id="loteMotivo" placeholder="Ex.: o QR não funcionou neste dia">')) +
        '<p class="af-rotulo">Quem participou</p><div class="af-lista af-marcar">' + faltam.map((p) => '<label class="af-linha"><input type="checkbox" data-lote="' + p.id + '"><span class="af-ini">' + esc(iniciais(p.nome)) + '</span><span><span class="af-nome">' + esc(p.nome) + '</span><span class="af-sub">' + esc(p.cargo) + '</span></span></label>').join('') + '</div>' +
        (faltam.length ? '' : guia('concluido', 'Todo mundo já está com presença.')) +
        acoes(botao('confirmarLote', 'Registrar estas presenças'), botao('fecharLote', 'Cancelar', 'button-ghost')) + '</section>';
    } else if (AF.estado.manual === id) {
      const faltam = a.pessoas.filter((p) => !presente(a, p.id));
      corpo = guia('documentos', 'Esqueceu o crachá? Peça um <b>documento com foto</b> e procure o nome da pessoa.') +
        '<section class="panel"><label class="af-busca"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/></svg>' +
        '<span class="sr-only">Procurar pelo nome</span><input type="search" data-filtra="listaManual" placeholder="Procurar pelo nome" autocomplete="off"></label>' +
        '<div id="listaManual" class="af-lista" style="margin-top:10px">' + faltam.map((p) =>
          '<button type="button" class="af-linha af-linha-botao" data-acao="escolherManual" data-p="' + p.id + '" data-busca="' + esc(p.nome.toLowerCase() + ' ' + p.escola.toLowerCase()) + '">' +
          '<span class="af-ini">' + esc(iniciais(p.nome)) + '</span><span><span class="af-nome">' + esc(p.nome) + '</span><span class="af-sub">' + esc(p.cargo) + ' · ' + esc(p.escola) + '</span></span><span class="af-seta" aria-hidden="true">›</span></button>').join('') +
        '</div>' + (faltam.length ? '' : guia('concluido', 'Todo mundo já está com presença.')) +
        acoes(botao('fecharManual', 'Voltar para o QR', 'button-ghost')) + '</section>';
    } else {
      corpo = (AF.estado.ultimo && AF.estado.ultimo.alvo === id ? guia('presenca-confirmada', 'Pronto! Presença de <b>' + esc(AF.estado.ultimo.nome) + '</b> registrada às ' + esc(AF.estado.ultimo.hora) + (AF.estado.ultimo.guardada ? ' e guardada no aparelho.' : '.') + ' Pode ler o próximo.') : guia('camera', 'Toque em <b>Ler o QR do crachá</b> e aponte a câmera para o QR. Vai aparecer a foto, o nome e o cargo para você conferir.<br><small class="af-teste">No teste, o botão faz de conta que leu um crachá.</small>')) +
        '<div class="af-leitor">' + botao('lerQR', 'Ler o QR do crachá', 'button-primary af-botao-grande') +
        '<button class="af-link" type="button" data-acao="abrirManual">Esqueceu o crachá? Registro manual com documento</button>' +
        '<button class="af-link" type="button" data-acao="abrirLote" data-t="lista">Usou lista em papel? Anexar a lista assinada</button>' +
        '<button class="af-link" type="button" data-acao="abrirLote" data-t="escola">Lançar a presença pela escola</button></div>';
    }

    const registros = a.presentes.map((x) => ({ ...x, guardada: false })).concat(AF.estado.fila.filter((f) => f.alvo === id).map((f) => ({ ...f, guardada: true })));
    return {
      titulo: 'Registrar presença', lugar: 'escola', caminho: [[D.regras.formacaoEscola.nome, '#/escola'], [a.titulo, a.voltar], ['Registrar presença']],
      html: '<section class="panel"><p class="kicker">' + esc(a.tipo) + '</p><h2 class="af-h2">' + esc(a.titulo) + '</h2><p class="af-quando">' + esc(a.sub) + '</p>' +
        '<p class="af-contagem"><b>' + qtd + '</b> de ' + total + ' presentes ' + AF.barra(qtd, total) + '</p></section>' +
        situacaoInternet() + corpo +
        painel('Quem já está', 'Presenças registradas', lista(registros.slice().reverse().map((x) => {
          const p = AF.pessoa(x.p);
          return linha('', iniciais(p.nome), p.nome, esc(x.hora) + ' · ' + esc(x.como === 'QR' ? 'QR do crachá' : x.como), x.guardada ? pill('pill-waiting', 'Guardada: envia quando a internet voltar') : '');
        }), '<p class="af-quando">Ninguém registrado ainda.</p>'), String(qtd)) +
        acoes(link(a.voltar, 'Ver o ' + a.tipo.toLowerCase(), 'button-ghost'))
    };
  }

  /* ações */
  AF.ACOES.lerQR = () => {
    const id = location.hash.split('/')[2]; const a = alvo(id);
    // TESTE: faz de conta que leu o próximo crachá (se todos já estão, mostra o aviso de repetido)
    const prox = a.pessoas.find((p) => !presente(a, p.id)) || a.pessoas[0];
    AF.estado.leitura = { alvo: id, p: prox.id, como: 'QR' }; AF.estado.ultimo = null; AF.desenhar(true);
  };
  AF.ACOES.abrirManual = () => { AF.estado.manual = location.hash.split('/')[2]; AF.estado.ultimo = null; AF.desenhar(true); };
  AF.ACOES.fecharManual = () => { AF.estado.manual = null; AF.desenhar(true); };
  AF.ACOES.escolherManual = (el) => { AF.estado.leitura = { alvo: AF.estado.manual, p: el.dataset.p, como: 'Manual (documento)' }; AF.estado.manual = null; AF.desenhar(true); };
  AF.estado.lote = null;
  AF.ACOES.abrirLote = (el) => { AF.estado.lote = { alvo: location.hash.split('/')[2], tipo: el.dataset.t }; AF.estado.ultimo = null; AF.desenhar(true); };
  AF.ACOES.fecharLote = () => { AF.estado.lote = null; AF.desenhar(true); };
  AF.ACOES.confirmarLote = () => {
    const L = AF.estado.lote; const a = alvo(L.alvo);
    const marcados = Array.from(document.querySelectorAll('[data-lote]')).filter((c) => c.checked).map((c) => c.dataset.lote);
    if (!marcados.length) { AF.aviso('Marque pelo menos uma pessoa.'); return; }
    if (L.tipo === 'lista' && !(document.getElementById('loteFoto').files || []).length) { AF.aviso('Ponha a foto da lista assinada.'); return; }
    if (L.tipo === 'escola' && !document.getElementById('loteMotivo').value.trim()) { AF.aviso('Escreva o motivo.'); return; }
    const como = L.tipo === 'lista' ? 'Lista assinada' : 'Lançada pela escola'; const hora = AF.agora();
    marcados.forEach((pid) => { const reg = { p: pid, hora, como }; if (offline()) AF.estado.fila.push({ alvo: a.id, ...reg }); else a.presentes.push(reg); });
    AF.registrar('registrou ' + marcados.length + ' presença(s) (' + como.toLowerCase() + ') em ' + a.titulo);
    AF.estado.lote = null; AF.aviso(marcados.length + (marcados.length > 1 ? ' presenças registradas.' : ' presença registrada.')); AF.desenhar(true);
  };
  AF.ACOES.cancelarLeitura = () => { AF.estado.leitura = null; AF.desenhar(true); };
  AF.ACOES.confirmarPresenca = () => {
    const L = AF.estado.leitura; const a = alvo(L.alvo);
    if (L.como !== 'QR') {
      const tipo = document.getElementById('docTipo').value; const visto = document.getElementById('docVisto').checked;
      if (!tipo || !visto) { AF.aviso('Escolha o documento e marque que conferiu a foto.'); return; }
      L.como = 'Manual (' + tipo + ')';
    }
    const reg = { p: L.p, hora: AF.agora(), como: L.como };
    const guardada = offline();
    if (guardada) AF.estado.fila.push({ alvo: a.id, ...reg }); else a.presentes.push(reg);
    AF.estado.ultimo = { alvo: a.id, nome: AF.pessoa(L.p).nome, hora: reg.hora, guardada };
    AF.estado.leitura = null;
    AF.desenhar(true);
  };
  AF.sincronizar = () => {
    if (offline() || !AF.estado.fila.length) return;
    const n = AF.estado.fila.length;
    AF.estado.fila.forEach((f) => { const a = alvo(f.alvo); if (a) a.presentes.push({ p: f.p, hora: f.hora, como: f.como }); });
    AF.estado.fila = [];
    AF.registrar('enviou ' + n + (n > 1 ? ' presenças guardadas' : ' presença guardada') + ' quando a internet voltou');
    AF.aviso('A internet voltou: ' + n + (n > 1 ? ' presenças foram enviadas.' : ' presença foi enviada.'));
  };
  AF.ACOES.internet = () => { AF.estado.semInternet = !AF.estado.semInternet; AF.sincronizar(); AF.desenhar(true); };
  window.addEventListener('online', () => { AF.sincronizar(); AF.desenhar(true); });
  window.addEventListener('offline', () => AF.desenhar(true));
})(window.AF);
