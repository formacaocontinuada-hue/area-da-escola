/*
  CONFERÊNCIA DE PRESENÇA — para os certificados que não saíram.
  A escola escolhe o evento, anexa a lista assinada (foto ou PDF) e marca quem participou.
  Vai para quem fez o evento (o mesmo caminho dos pedidos de correção), que confere e gera.
*/
(function (AF) {
  'use strict';
  const { D, esc, guia, painel, botao, link, acoes, campo } = AF;
  const hojeBR = () => { const d = new Date(); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear(); };
  const vazio = () => ({ evento: '', parte: '', partes: [], marcados: {}, outros: [], anexo: null, termo: '' });
  AF.estado.conf = vazio();

  AF.TELAS.conferencia = () => {
    const F = AF.estado.conf;
    const evs = D.eventosCert.pedido || D.eventosCert.gerados;
    const ev = evs.find((g) => g.nome === F.evento);
    const partes = ev && ev.formacao === 'rede' ? ((D.formacoes.find((f) => f.id === 'rede') || {}).partes || []) : [];
    const n = Object.keys(F.marcados).length + F.outros.length;
    return {
      titulo: 'Conferência de presença', lugar: 'conferencia', caminho: [['Pedidos de correção', '#/pedidos'], ['Conferência de presença']],
      html: guia('certificados-frequencia', 'Para quem <b>participou e o certificado não saiu</b>. <b>1.</b> Escolha o evento. <b>2.</b> Anexe a lista assinada. <b>3.</b> Marque quem participou. Quem fez o evento confere a lista e gera o certificado.') +
        AF.avisoExternos(true) +
        painel('1. Evento', 'Qual evento?',
          '<div class="af-form">' + campo('Evento', '<select id="cfEvento" data-muda="cfEvento"><option value="">Escolha…</option>' +
            evs.map((g) => '<option' + (g.nome === F.evento ? ' selected' : '') + '>' + esc(g.nome) + '</option>').join('') +
            '<option value="OUTRO"' + (F.evento === 'OUTRO' ? ' selected' : '') + '>Outro evento (não está na lista)</option></select>',
            'Não achou o evento? Veja antes os <a href="#/eventos">eventos com certificado</a>: muitos entram no certificado da Etapa I.') +
          (partes.length ? AF.varios('cfParte', 'Em qual evento (ou quais eventos) da Etapa I?', partes, F.partes || [], 'Sai um pedido para cada evento, para a ilha que fez o evento.') : '') +
          (F.evento === 'OUTRO' ? campo('Nome do evento e a data', '<input type="text" id="cfOutro" maxlength="150" value="' + esc(F.parte) + '" placeholder="Ex.: Palestra sobre inclusão, 12/09/2026">', 'Vai para a SEMEC, que descobre quem fez o evento.') : '') +
          '</div>') +
        painel('2. Lista assinada', 'Anexe a lista de presença',
          '<div class="af-form">' + campo('Foto ou PDF da lista', '<input type="file" id="cfAnexo" accept="image/*,application/pdf" data-muda="cfAnexo">', 'Até 8 MB. Fica guardada só para quem confere.') +
          (F.anexo ? '<p class="af-quando">✓ Anexado: <b>' + esc(F.anexo.nome) + '</b></p>' : '') + '</div>') +
        painel('3. Quem participou', 'Marque as pessoas',
          '<label class="af-busca"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/></svg><span class="sr-only">Procurar</span>' +
          '<input type="search" data-filtra="cfLista" placeholder="Procurar no quadro da escola" autocomplete="off"></label>' +
          '<div class="af-conf-lista" id="cfLista">' + D.pessoas.map((p) => '<label class="check" data-busca="' + esc(p.nome.toLowerCase()) + '"><input type="checkbox" data-muda="cfPessoa" data-p="' + esc(p.id) + '"' + (F.marcados[p.id] ? ' checked' : '') + '><span><b>' + esc(p.nome) + '</b> · ' + esc(p.cargo || '') + '</span></label>').join('') + '</div>' +
          (F.outros.length ? '<p class="af-rotulo">Fora do quadro da escola</p><ul class="af-construcao">' + F.outros.map((x, i) => '<li>' + esc(x) + ' <button class="af-link" type="button" data-acao="cfTirar" data-i="' + i + '">tirar</button></li>').join('') + '</ul>' : '') +
          '<div class="af-form">' + campo('Alguém que não está no quadro da escola?', '<input type="text" id="cfNome" maxlength="120" placeholder="Nome completo, com acentos">') +
          acoes(botao('cfMais', 'Pôr na lista', 'button-ghost')) + '</div>', n + (n === 1 ? ' pessoa' : ' pessoas')) +
        painel('4. Enviar', 'Pronto para enviar?',
          '<div class="af-form">' + campo('Explique (se precisar)', '<textarea id="cfDetalhe" rows="3" placeholder="Ex.: assinaram a lista do turno da tarde. Não escreva CPF."></textarea>') + '</div>' +
          acoes(botao('cfEnviar', 'Enviar para conferência (' + n + ')'), link('#/pedidos', 'Cancelar', 'button-ghost')) +
          '<p class="af-quando">Cada pessoa vira um pedido em <b>Pedidos de correção</b>, onde aparece a resposta. Por proteção de dados, o CPF não é pedido aqui.</p>')
    };
  };
  AF.MUDANCAS.cfEvento = (el) => { AF.estado.conf.evento = el.value; AF.estado.conf.parte = ''; AF.estado.conf.partes = []; AF.desenhar(true); };
  AF.MUDANCAS.cfParte = (el) => { AF.estado.conf.parte = el.value; };
  // Caixinhas de vários eventos: guarda o que foi marcado (a tela se redesenha ao marcar pessoas)
  AF.MUDANCAS.varios = (el) => {
    const caixa = el.closest('.af-conf-lista'); if (!caixa) return;
    const marcadas = AF.lerVarios(caixa.id);
    if (caixa.id === 'cfParte') AF.estado.conf.partes = marcadas;
  };
  AF.MUDANCAS.cfPessoa = (el) => { const M = AF.estado.conf.marcados; if (el.checked) M[el.dataset.p] = true; else delete M[el.dataset.p]; const n = Object.keys(M).length + AF.estado.conf.outros.length; const b = document.querySelector('[data-acao=cfEnviar]'); if (b) b.textContent = 'Enviar para conferência (' + n + ')'; };
  AF.MUDANCAS.cfAnexo = (el) => {
    const f = el.files && el.files[0]; if (!f) return;
    if (f.size > 8 * 1024 * 1024) { AF.aviso('O arquivo passa de 8 MB. Tire outra foto ou diminua o PDF.'); el.value = ''; return; }
    const r = new FileReader(); r.onload = () => { AF.estado.conf.anexo = { nome: f.name, dataUrl: r.result }; AF.desenhar(true); }; r.readAsDataURL(f);
  };
  AF.ACOES.cfMais = () => {
    const el = document.getElementById('cfNome'); const n = el.value.trim().replace(/\s+/g, ' ');
    if (n.split(' ').length < 2 || /\d/.test(n)) { AF.aviso('Escreva o nome completo (nome e sobrenome, sem números).'); return; }
    AF.estado.conf.outros.push(n); AF.desenhar(true);
  };
  AF.ACOES.cfTirar = (el) => { AF.estado.conf.outros.splice(Number(el.dataset.i), 1); AF.desenhar(true); };
  // Confere o formulário; devolve o pedido pronto (ou null)
  AF.conferenciaPronta = () => {
    const F = AF.estado.conf;
    const outro = document.getElementById('cfOutro'); if (outro) F.parte = outro.value.trim();
    if (!F.evento) { AF.aviso('Escolha o evento.'); return null; }
    if (F.evento === 'OUTRO' && F.parte.length < 5) { AF.aviso('Escreva o nome do evento e a data.'); return null; }
    const marcadas = AF.lerVarios('cfParte'); if (marcadas) F.partes = marcadas;
    if (marcadas && !marcadas.length) { AF.aviso('Marque em qual evento (ou quais) da Etapa I.'); return null; }
    if (!F.anexo) { AF.aviso('Anexe a lista de presença (foto ou PDF).'); return null; }
    const pessoas = Object.keys(F.marcados).map((p) => ({ p })).concat(F.outros.map((nome) => ({ nome })));
    if (!pessoas.length) { AF.aviso('Marque quem participou.'); return null; }
    return { evento: F.evento, eventoOutro: F.evento === 'OUTRO' ? F.parte : '', parte: F.evento === 'OUTRO' ? '' : ((F.partes || [])[0] || F.parte), partes: F.evento === 'OUTRO' ? [] : (F.partes || []), pessoas, anexo: F.anexo, detalhe: document.getElementById('cfDetalhe').value.trim() };
  };
  AF.ACOES.cfEnviar = () => {
    const P = AF.conferenciaPronta(); if (!P) return;
    const ev = (D.eventosCert.pedido || D.eventosCert.gerados).find((g) => g.nome === P.evento);
    const lote = 'CONF-' + Date.now().toString(36).toUpperCase();
    P.pessoas.forEach((x) => {
      const nome = x.p ? AF.pessoa(x.p).nome : x.nome;
      D.pedidos.unshift({ id: AF.novoId('m'), tipo: 'naoRecebi', pessoa: nome, certificado: (ev ? ev.nome : P.eventoOutro) + ((P.partes || []).length ? ' (' + P.partes.join('; ') + ')' : (P.parte ? ' (' + P.parte + ')' : '')), motivo: 'Conferência de presença (lista anexada)',
        para: ev ? ev.responsavel : 'Administrador do Portal', data: hojeBR(), situacao: 'Em andamento', resposta: '', lote, visto: true });
    });
    AF.registrar('pediu a conferência de presença de ' + P.pessoas.length + ' pessoa(s)');
    AF.estado.conf = vazio(); AF.estado.pedidosFiltro = 'andamento';
    AF.aviso('Conferência enviada: ' + P.pessoas.length + ' pedido(s). No teste nada é enviado de verdade.'); location.hash = '#/pedidos';
  };
})(window.AF);
