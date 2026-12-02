/*
  PEDIDO MENSAL DE MATERIAL — a escola pede à Logística da SEMEC todo mês.
  O Tangará escreve o texto formal; a escola copia e envia pelo 1Doc (sem ligação com o 1Doc).
  Atalho: "Usar a lista do mês passado", porque o pedido costuma se repetir.
*/
(function (AF) {
  'use strict';
  const { D, esc, guia, painel, linha, lista, pill, botao, link, acoes, campo } = AF;
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const nomeMes = (am) => { const [a, m] = am.split('-'); return MESES[Number(m) - 1] + ' de ' + a; };
  const proximosMeses = () => { const d = new Date(); return [0, 1, 2].map((i) => { const x = new Date(d.getFullYear(), d.getMonth() + i, 1); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0'); }); };
  const daEscola = () => D.pedidosMaterial.filter((m) => m.escola === D.escola).sort((a, b) => b.mes.localeCompare(a.mes));
  const hojeBR = () => { const d = new Date(); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear(); };

  AF.estado.material = null;
  const novo = () => ({ mes: proximosMeses()[1], precisa: '', itens: [{ item: '', qtd: '' }], obs: '', texto: '' });
  function lerForm(M) {
    const g = (id) => (document.getElementById(id) || {}).value;
    if (g('mMes') != null) M.mes = g('mMes');
    if (g('mPrecisa') != null) M.precisa = g('mPrecisa');
    if (g('mObs') != null) M.obs = g('mObs').trim();
    M.itens = M.itens.map((it, i) => ({ item: (g('mItem' + i) ?? it.item).trim(), qtd: (g('mQtd' + i) ?? it.qtd).trim() }));
  }
  function textoFormal(M) {
    const u = AF.usuario;
    return 'À Logística da Secretaria Municipal de Educação\n\n' +
      'Assunto: Pedido mensal de material — ' + D.escola + ' — ' + nomeMes(M.mes) + '\n\n' +
      'Solicitamos, por gentileza, os materiais relacionados abaixo, para uso da ' + D.escola + ' no mês de ' + nomeMes(M.mes) +
      (M.precisa ? ', com entrega até ' + AF.dataBR(M.precisa) : '') + '.\n\n' +
      M.itens.filter((i) => i.item).map((i) => '• ' + (i.qtd ? i.qtd + ' — ' : '') + i.item).join('\n') + '\n\n' +
      (M.obs ? 'Observação: ' + M.obs + '\n\n' : '') +
      'Colocamo-nos à disposição para quaisquer esclarecimentos.\n\nAtenciosamente,\n\n' +
      u.nome + '\n' + u.funcao + ' — ' + D.escola + '\nSecretaria Municipal de Educação de Tangará da Serra-MT';
  }
  const linhaPedido = (m) => linha('', '', 'Pedido de ' + nomeMes(m.mes), esc(m.por) + ' · ' + esc(m.data) + ' · ' + m.itens.length + ' itens' + (m.numero ? ' · ' + esc(m.numero) : ''),
    pill(m.numero ? 'pill-ok' : 'pill-waiting', m.numero ? 'Enviado pelo 1Doc' : 'Falta enviar pelo 1Doc') +
    (m.numero ? '' : '<span class="af-add">' + campo('Já enviou? Anote o número', '<input type="text" id="num-' + m.id + '" placeholder="Ex.: Memorando 1234/2026">') + botao('anotarNumero', 'Anotar', 'button-ghost', ' data-id="' + m.id + '"') + '</span>'));

  AF.TELAS.material = () => {
    if (!AF.estado.material) AF.estado.material = novo();
    const M = AF.estado.material; const feitos = daEscola(); const ultimo = feitos[0];
    const caminho = [['Pedido de material']];
    if (M.texto) {
      return {
        titulo: 'Pedido de material', lugar: 'material', caminho,
        html: guia('concluido', 'Pronto, escrevi o pedido de <b>' + esc(nomeMes(M.mes)) + '</b>. Agora <b>copie o texto</b> e siga os passos para enviar pelo 1Doc.') +
          painel('Texto do pedido', 'Pedido formal', '<textarea class="af-texto" readonly rows="14" aria-label="Texto do pedido">' + esc(M.texto) + '</textarea>' +
            acoes(botao('copiarPedido', 'Copiar o texto'), botao('editarPedido', 'Mudar alguma coisa', 'button-ghost'))) +
          painel('Como enviar', 'Passo a passo no 1Doc', '<ol class="af-passo-a-passo">' +
            '<li>Abra o <b>1Doc</b> e entre com a sua conta.</li>' +
            '<li>Toque em <b>Novo documento</b> e escolha <b>Memorando</b>.</li>' +
            '<li>Em destinatário, escolha o setor de <b>Logística</b>.</li>' +
            '<li>No assunto, escreva: <b>Pedido mensal de material — ' + esc(nomeMes(M.mes)) + '</b>.</li>' +
            '<li>Cole o texto no corpo do documento e toque em <b>Enviar</b>.</li>' +
            '<li>Anote aqui embaixo o número que o 1Doc mostrar.</li></ol>' +
            campo('Número do 1Doc (depois de enviar)', '<input type="text" id="mNumero" placeholder="Ex.: Memorando 1234/2026">', 'Assim a equipe gestora sabe que o pedido já foi enviado.') +
            acoes(botao('guardarPedido', 'Guardar o pedido')))
      };
    }
    return {
      titulo: 'Pedido de material', lugar: 'material', caminho,
      html: guia('documentos', 'O <b>pedido mensal</b> para a Logística. Diga o mês e os itens: eu escrevo o pedido formal, do jeito que o 1Doc pede.') +
        (ultimo ? '<section class="panel af-repetir"><div><p class="kicker">Atalho</p><h2 class="af-h2">O pedido costuma se repetir?</h2>' +
            '<p class="af-quando">Traz os ' + ultimo.itens.length + ' itens do pedido de ' + esc(nomeMes(ultimo.mes)) + '. Depois é só ajustar as quantidades.</p></div>' +
            acoes(botao('repetirPedido', 'Usar a lista de ' + MESES[Number(ultimo.mes.split('-')[1]) - 1], 'button-ghost')) + '</section>' : '') +
        '<section class="panel af-form">' +
          '<div class="af-dois">' + campo('Mês do pedido', '<select id="mMes">' + proximosMeses().map((m) => '<option value="' + m + '"' + (m === M.mes ? ' selected' : '') + '>' + esc(nomeMes(m)) + '</option>').join('') + '</select>') +
            campo('Precisa receber até (se tiver data)', '<input type="date" id="mPrecisa" min="' + AF.hoje() + '" value="' + esc(M.precisa) + '">') + '</div>' +
          '<p class="af-rotulo">Itens</p>' +
          M.itens.map((it, i) => '<div class="af-item">' + campo('Item ' + (i + 1), '<input type="text" id="mItem' + i + '" value="' + esc(it.item) + '" placeholder="Ex.: Papel A4">') +
            campo('Quantidade', '<input type="text" id="mQtd' + i + '" value="' + esc(it.qtd) + '" placeholder="Ex.: 10 pacotes">') + '</div>').join('') +
          acoes(botao('maisItem', '+ Outro item', 'button-ghost')) +
          campo('Observação (se precisar)', '<textarea id="mObs" rows="2">' + esc(M.obs) + '</textarea>') +
          acoes(botao('escreverPedido', 'Escrever o pedido')) + '</section>' +
        painel('Logística', 'Pedidos da escola', lista(feitos.map(linhaPedido), '<p class="af-quando">Nenhum pedido ainda.</p>'), feitos.length ? String(feitos.length) : '')
    };
  };

  AF.ACOES.anotarNumero = (el) => {
    const m = D.pedidosMaterial.find((x) => x.id === el.dataset.id); const v = document.getElementById('num-' + m.id).value.trim();
    if (!v) { AF.aviso('Escreva o número do 1Doc.'); return; }
    m.numero = v; AF.registrar('anotou o número do pedido de ' + nomeMes(m.mes)); AF.aviso('Número anotado.'); AF.desenhar(true);
  };
  AF.ACOES.repetirPedido = () => {
    const M = AF.estado.material; lerForm(M); const u = daEscola()[0];
    M.itens = u.itens.map((x) => ({ item: x.item, qtd: x.qtd })); AF.aviso('Trouxe a lista de ' + nomeMes(u.mes) + '. Confira as quantidades.'); AF.desenhar(true);
  };
  AF.ACOES.maisItem = () => { const M = AF.estado.material; lerForm(M); M.itens.push({ item: '', qtd: '' }); AF.desenhar(true); const n = document.getElementById('mItem' + (M.itens.length - 1)); if (n) n.focus(); };
  AF.ACOES.escreverPedido = () => {
    const M = AF.estado.material; lerForm(M);
    if (!M.itens.some((i) => i.item)) { AF.aviso('Escreva pelo menos um item.'); return; }
    if (daEscola().some((p) => p.mes === M.mes) && !M.confirmouRepetido) { M.confirmouRepetido = true; AF.aviso('Já tem pedido de ' + nomeMes(M.mes) + '. Se for um pedido a mais, toque de novo em Escrever o pedido.'); return; }
    M.texto = textoFormal(M); window.scrollTo(0, 0); AF.desenhar(true);
  };
  AF.ACOES.editarPedido = () => { AF.estado.material.texto = ''; AF.desenhar(true); };
  AF.ACOES.copiarPedido = () => AF.copiar(AF.estado.material.texto, 'Texto copiado. Agora é só colar no 1Doc.');
  AF.ACOES.guardarPedido = () => {
    const M = AF.estado.material; const num = document.getElementById('mNumero').value.trim();
    D.pedidosMaterial.unshift({ id: AF.novoId('pm'), escola: D.escola, mes: M.mes, por: AF.usuario.nome, data: hojeBR(), numero: num, itens: M.itens.filter((i) => i.item) });
    AF.registrar('guardou o pedido de material de ' + nomeMes(M.mes)); AF.estado.material = null;
    AF.aviso(num ? 'Pedido guardado.' : 'Pedido guardado. Quando enviar pelo 1Doc, anote o número.');
    AF.desenhar();
  };
})(window.AF);
