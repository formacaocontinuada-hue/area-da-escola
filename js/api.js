/*
  LIGAÇÃO COM O APPS SCRIPT — Área da Escola
  - Se js/config.js tiver o endereço do Apps Script (API), as telas usam os dados de verdade.
  - Se estiver vazio, tudo funciona com os dados de exemplo (modo teste).
  As telas são as mesmas: aqui só muda de onde vêm os dados e o que acontece ao salvar.
  A entrada (escola → código → quem está usando) é a mesma do Quadro de servidores: quem entrou lá já está dentro aqui.
*/
(function (AF) {
  'use strict';
  const URL_API = ((window.AE_CONFIG || {}).API || '').trim();
  if (!URL_API) return; // modo teste

  const { D } = AF;
  AF.modoTeste = false;
  document.documentElement.classList.add('qs-api');
  const $ = (id) => document.getElementById(id);

  /* ---------- carregando ---------- */
  let nCarregando = 0;
  function carregando(on, texto) {
    nCarregando = Math.max(0, nCarregando + (on ? 1 : -1));
    let el = $('carregando');
    if (!el) { el = document.createElement('div'); el.id = 'carregando'; el.className = 'qs-carregando'; el.setAttribute('role', 'status'); el.innerHTML = '<div><img src="' + AF.mascote('sincronizando') + '" alt=""><p></p></div>'; document.body.appendChild(el); }
    el.querySelector('p').textContent = texto || 'Carregando…';
    el.hidden = nCarregando === 0;
  }

  /* ---------- chamada ---------- */
  AF.api = function (acao, dados, texto) {
    if (texto) carregando(true, texto);
    const corpo = Object.assign({ acao, token: (AF.acesso && AF.acesso.token) || '', idGestor: AF.usuario ? AF.usuario.id : '' }, dados || {});
    return fetch(URL_API, { method: 'POST', body: JSON.stringify(corpo) })
      .then((r) => r.json())
      .catch(() => { throw new Error('Sem conexão com o Portal agora. Confira a internet e tente de novo.'); })
      .then((r) => {
        if (r.ok) return r.dados;
        if (r.sair) { sairLocal(); AF.desenhar(); }
        throw new Error(r.erro || 'Não deu certo. Tente de novo.');
      })
      .finally(() => { if (texto) carregando(false); });
  };
  const falhou = (e) => AF.aviso(e.message);
  function sairLocal() {
    AF.gravar('ae-acesso', null); AF.gravar('ae-usuario', null);
    AF.acesso = null; AF.usuario = null; AF.estado.entrada = { passo: 'escola', escola: '' };
  }

  /* ---------- guardar o que a escola cria (encontros, presenças, relatórios, pedidos de material) ---------- */
  const COLECOES = ['encontros', 'turmas', 'eventos', 'pedidosMaterial'];
  let foto = {}; // { colecao: { id: json } } — como estava da última vez que foi guardado
  function fotografar() { foto = {}; COLECOES.forEach((c) => { foto[c] = {}; (D[c] || []).forEach((x) => { if (x && x.id) foto[c][x.id] = JSON.stringify(x); }); }); }
  // Foto do grupo no relatório: diminui antes de guardar (a planilha não aceita imagem grande)
  function diminuir(dataUrl) {
    // vai diminuindo até caber (a planilha guarda até uns 45 mil caracteres por item)
    return new Promise((ok) => {
      const img = new Image();
      img.onload = () => {
        const passos = [[480, 0.5], [400, 0.45], [320, 0.4], [260, 0.35], [200, 0.3]];
        let r = '';
        for (const [lado, q] of passos) {
          const k = Math.min(1, lado / Math.max(img.width, img.height)); const c = document.createElement('canvas');
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          r = c.toDataURL('image/jpeg', q); if (r.length < 28000) break;
        }
        ok(r.length < 36000 ? r : '');
      };
      img.onerror = () => ok('');
      img.src = dataUrl;
    });
  }

  async function prepararItem(x) {
    if (x.relatorio && x.relatorio.foto && x.relatorio.foto.length > 28000) x.relatorio.foto = await diminuir(x.relatorio.foto);
    return x;
  }
  let guardando = false, deNovo = false;
  async function guardar() {
    if (!AF.acesso || !AF.usuario) return;
    if (guardando) { deNovo = true; return; }
    guardando = true;
    try {
      for (const c of COLECOES) {
        const agora = {};
        for (const x of (D[c] || [])) {
          if (!x || !x.id || x.somenteLeitura) continue;
          const j = JSON.stringify(x); agora[x.id] = 1;
          if (foto[c][x.id] === j) continue;
          await prepararItem(x);
          await AF.api('dados.salvar', { colecao: c, item: x });
          foto[c][x.id] = JSON.stringify(x);
        }
        for (const id of Object.keys(foto[c])) {
          if (agora[id]) continue;
          const antes = JSON.parse(foto[c][id]);
          if (antes.somenteLeitura) { delete foto[c][id]; continue; }
          await AF.api('dados.apagar', { colecao: c, id });
          delete foto[c][id];
        }
      }
    } catch (e) {
      AF.aviso('Não consegui guardar agora: ' + e.message + ' Vou tentar de novo na próxima mudança.');
    } finally {
      guardando = false;
      if (deNovo) { deNovo = false; setTimeout(guardar, 200); }
    }
  }
  // Depois de cada tela desenhada, guarda o que mudou (o app.js cria o AF.desenhar; por isso a ligação é feita no preparar)
  let timer = null;
  function ligarGuardar() {
    if (AF.desenhar._guarda) return;
    const desenharOriginal = AF.desenhar;
    AF.desenhar = function () { const r = desenharOriginal.apply(this, arguments); clearTimeout(timer); timer = setTimeout(guardar, 400); return r; };
    AF.desenhar._guarda = true;
  }

  // O registro da equipe vai para a planilha (com o nome de quem está usando)
  const registrarOriginal = AF.registrar;
  AF.registrar = (oque) => { registrarOriginal(oque); AF.api('dados.registrar', { oque }).catch(() => {}); };

  /* ---------- dados → telas ---------- */
  function aplicar(r) {
    ['ano', 'escola', 'equipe', 'pessoas', 'rede', 'formacoes', 'certificados', 'eventosCert', 'emailsSalvos', 'pedidos', 'pedidosMaterial',
      'presencasRede', 'regras', 'turmas', 'encontros', 'eventos', 'calendario', 'registro', 'partes', 'externos', 'externosPessoas'].forEach((k) => { if (r[k] !== undefined) D[k] = r[k]; });
    D.registro = (D.registro || []).map((x) => ({ quando: x.quando, quem: x.quem, oque: x.oque }));
    fotografar();
    if (AF.estado.cert) AF.estado.cert.ano = [...new Set(D.certificados.map((c) => c.ano))].sort().reverse()[0] || D.ano;
  }

  /* ---------- antes da primeira tela ---------- */
  AF.preparar = function () {
    ligarGuardar();
    if (AF.acesso && !AF.acesso.token) { sairLocal(); }
    if (AF.acesso) {
      return AF.api('escola.inicio', null, 'Abrindo a Área da Escola…').then((r) => {
        aplicar(r);
        if (AF.usuario && !D.equipe.some((g) => g.id === AF.usuario.id)) { AF.usuario = null; AF.gravar('ae-usuario', null); }
      });
    }
    return AF.api('entrada.escolas', null, 'Abrindo…').then((r) => { D.escolas = r.escolas.map((e) => Object.assign(e, { detalhe: e.detalhe.length > 5 ? e.detalhe : '' })); });
  };
  const recarregar = () => AF.preparar().then(() => AF.desenhar(), falhou);

  /* ---------- entrada ---------- */
  AF.ACOES.escolherEscola = (el) => {
    const id = el.dataset.id;
    AF.api('entrada.codigoEscola', { idEscola: id }, 'Mandando o código…').then((r) => {
      const u = D.escolas.find((x) => x.id === id); if (r.email) u.email = r.email;
      AF.estado.entrada = { passo: 'codigo', escola: id }; AF.desenhar();
      setTimeout(() => { const c = $('eCodigo'); if (c) c.focus(); }, 50);
    }, falhou);
  };
  AF.ACOES.reenviarCodigo = () => AF.api('entrada.codigoEscola', { idEscola: AF.estado.entrada.escola }, 'Mandando de novo…')
    .then(() => AF.aviso('Mandei um código novo. Olhe também a caixa de spam.'), falhou);
  AF.ACOES.conferirCodigo = () => {
    const codigo = $('eCodigo').value.replace(/\D/g, '');
    if (codigo.length !== 6) { AF.aviso('O código tem 6 números.'); return; }
    const E = AF.estado.entrada;
    AF.api('entrada.conferir', { tipo: 'escola', idEscola: E.escola, codigo }, 'Conferindo…').then((r) => {
      AF.acesso = { escola: r.escola.id, nome: r.escola.nome, ate: r.ate, token: r.token }; AF.gravar('ae-acesso', AF.acesso);
      D.escola = r.escola.nome; D.equipe = r.equipe; AF.estado.entrada = { passo: 'escola', escola: '' }; location.hash = '#/inicio';
      return recarregar();
    }, falhou);
  };
  const sairOriginal = AF.ACOES.sairAparelho;
  AF.ACOES.sairAparelho = (el, ev) => { const tk = AF.acesso && AF.acesso.token; if (tk) AF.api('entrada.sair').catch(() => {}); sairOriginal(el, ev); recarregar(); };

  /* ---------- certificados: ver, baixar, enviar, pesquisar ---------- */
  AF.abrirPdf = (id, baixar) => {
    const jan = baixar ? null : window.open('', '_blank');
    AF.api('cert.pdf', { id }, baixar ? 'Baixando o certificado…' : 'Abrindo o certificado…').then((r) => {
      const bin = atob(r.pdf); const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const nome = r.nome || 'Certificado.pdf';
      return AF.pdfComTitulo(bytes, r.titulo || nome.replace(/\.pdf$/i, '')).then((pronto) => {
        const arq = new Blob([pronto], { type: 'application/pdf' });
        // Ver: o nome do arquivo vai junto (quem salvar pelo visualizador já recebe o nome certo).
        const url = URL.createObjectURL(typeof File === 'function' ? new File([arq], nome, { type: 'application/pdf' }) : arq);
        if (baixar) { const a = document.createElement('a'); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove(); }
        else if (jan) { try { jan.document.title = nome; } catch (e) {} jan.location.href = url; } else window.open(url, '_blank');
        setTimeout(() => URL.revokeObjectURL(url), 120000);
      });
    }).catch((e) => { if (jan) jan.close(); falhou(e); });
  };
  /* O PDF sai do Drive com um título interno de rascunho (TEMP_CERT_…). Troca pelo nome do certificado; se não der, abre como veio. */
  let pdfLibTitulo = null;
  AF.pdfComTitulo = (bytes, titulo) => {
    if (!pdfLibTitulo) pdfLibTitulo = window.PDFLib ? Promise.resolve(window.PDFLib) : new Promise((ok, falha) => {
      const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js';
      s.onload = () => ok(window.PDFLib); s.onerror = () => { pdfLibTitulo = null; falha(new Error('sem pdf-lib')); }; document.head.appendChild(s);
    });
    return pdfLibTitulo.then((L) => L.PDFDocument.load(bytes, { updateMetadata: false })).then((doc) => {
      doc.setTitle(titulo, { showInWindowTitleBar: true }); doc.setProducer('Portal SEMEC'); doc.setCreator('Portal SEMEC');
      return doc.save();
    }).catch(() => bytes);
  };
  const testeOriginal = AF.ACOES.teste;
  AF.ACOES.teste = (el, ev) => {
    const t = el.dataset.t;
    if ((t === 'abrir' || t === 'baixar') && el.dataset.id) return AF.abrirPdf(el.dataset.id, t === 'baixar');
    if (t === 'pdf') return window.print();
    return testeOriginal(el, ev);
  };

  AF.ACOES.enviarEmail = (el) => {
    const E = AF.estado.envio;
    const ids = el.dataset.modo === 'todos' ? D.certificados.filter((c) => c.p === E.p && c.situacao === 'Ativo').map((c) => c.id) : E.sel;
    if (!ids.length) { AF.aviso('Marque pelo menos um certificado.'); return; }
    const campoEm = $('eEmail'); const usarSalvo = !campoEm;
    const email = campoEm ? campoEm.value.trim() : '';
    if (!usarSalvo && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { AF.aviso('Confira o e-mail: parece incompleto.'); campoEm.focus(); return; }
    if (!$('eConfirmo').checked) { AF.aviso('Marque a confirmação de que o e-mail é do servidor.'); return; }
    const guardar = !!($('eGuardar') && $('eGuardar').checked);
    AF.api('escola.enviar', { p: E.p, ids, email, usarSalvo, guardar }, 'Enviando o e-mail…').then((r) => {
      if (r.emailSalvo) D.emailsSalvos[E.p] = r.emailSalvo;
      ids.forEach((id) => { delete AF.estado.marcados[id]; });
      D.registro.unshift({ quando: 'agora', quem: AF.usuario.nome, oque: 'enviou ' + r.enviados + ' certificado(s) por e-mail' });
      AF.estado.envio = null; AF.aviso(r.enviados + (r.enviados === 1 ? ' certificado enviado' : ' certificados enviados') + ' para ' + r.para + '.');
      location.hash = '#/servidor/' + E.p;
    }, falhou);
  };

  // Pesquisa na rede: com nome e sobrenome, busca no registro (como a Central)
  let tBusca = null; const jaBuscados = {};
  document.addEventListener('input', (ev) => {
    if (!ev.target.hasAttribute('data-busca-cert')) return;
    clearTimeout(tBusca);
    const termo = ev.target.value.trim();
    if (termo.split(/\s+/).filter((p) => p.length >= 2).length < 2 || jaBuscados[termo.toLowerCase()]) return;
    tBusca = setTimeout(() => {
      AF.api('escola.buscar', { termo }).then((r) => {
        jaBuscados[termo.toLowerCase()] = 1;
        r.rede.forEach((p) => { if (!D.rede.some((x) => x.id === p.id) && !D.pessoas.some((x) => x.id === p.id)) D.rede.push(p); });
        r.certificados.forEach((c) => { if (!D.certificados.some((x) => x.id === c.id)) D.certificados.push(c); });
        const b = $('busca'); if (!b || b.value.trim() !== termo) return;
        AF.desenhar(true); const n = $('busca'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); }
      }, () => {});
    }, 600);
  });

  /* ---------- pedidos de correção ---------- */
  AF.ACOES.enviarCorrigir = () => {
    const c = D.certificados.find((x) => x.id === location.hash.split('/')[2]); const C = AF.estado.corrigir;
    const v = (id) => ($(id) || { value: '' }).value.trim();
    if (C.motivo === 'Nome errado' && !v('cNome')) { AF.aviso('Escreva o nome correto.'); return; }
    if (C.motivo === 'Horas erradas' && !v('cHoras')) { AF.aviso('Escreva a carga horária certa.'); return; }
    if (C.motivo === 'Outro motivo' && !v('cDetalhe')) { AF.aviso('Explique o que está errado.'); return; }
    const partes = (AF.lerVarios('cParte') || []).flatMap((x) => $('cParte') && $('cParte').tagName === 'INPUT' ? x.split(';').map((y) => y.trim()).filter(Boolean) : [x]);
    if (C.motivo === 'Falta um encontro ou evento' && !partes.length) { AF.aviso('Diga qual encontro ou evento está faltando.'); return; }
    if (C.motivo === 'Horas erradas' && c.partes === 'etapa1' && !partes.length) { AF.aviso('Escolha em qual evento foi.'); return; }
    AF.api('escola.pedido', { tipo: 'corrigir', idCertificado: c.id, motivo: C.motivo, parte: partes[0] || '', partes, nomeCorreto: v('cNome'), horas: v('cHoras'), detalhe: v('cDetalhe') }, 'Enviando o pedido…')
      .then((r) => { D.pedidos = r.pedidos; AF.estado.corrigir = null; AF.aviso('Pedido ' + r.protocolo + ' enviado para ' + r.para + '.'); location.hash = '#/pedidos'; }, falhou);
  };
  AF.ACOES.enviarNaoRecebi = () => {
    const v = (id) => ($(id) || { value: '' }).value.trim();
    if (!v('pForm') || !v('pEvento')) { AF.aviso('Escolha a formação e o certificado.'); return; }
    if (v('pNome').split(/\s+/).length < 2) { AF.aviso('Escreva o nome completo da pessoa.'); return; }
    const partesN = AF.lerVarios('pParte');
    if (partesN && !partesN.length) { AF.aviso('Marque em qual evento (ou quais) a pessoa esteve.'); return; }
    const cpf = v('pCpf'); $('pCpf').value = ''; // o CPF vai só para a planilha restrita de pedidos
    AF.api('escola.pedido', { tipo: 'naoRecebi', evento: v('pEvento'), parte: (partesN || [])[0] || '', partes: partesN || [], nomeCompleto: v('pNome'), cpf, horas: v('pHoras'), detalhe: v('pDetalhe') }, 'Enviando o pedido…')
      .then((r) => { D.pedidos = r.pedidos; AF.estado.novoPedido = { formacao: '', evento: '' }; AF.estado.pedidosFiltro = 'andamento'; AF.aviso('Pedido ' + r.protocolo + ' enviado para ' + r.para + '.'); location.hash = '#/pedidos'; }, falhou);
  };

  /* ---------- conferência de presença (lista anexada) ---------- */
  AF.ACOES.cfEnviar = () => {
    const P = AF.conferenciaPronta(); if (!P) return;
    AF.api('escola.conferencia', P, 'Enviando a lista…').then((r) => {
      D.pedidos = r.pedidos; AF.estado.conf = { evento: '', parte: '', marcados: {}, outros: [], anexo: null, termo: '' }; AF.estado.pedidosFiltro = 'andamento';
      AF.aviso('Conferência ' + r.lote + ' enviada para ' + r.para + ': ' + r.criados + ' pedido(s).' + (r.pulados.length ? ' Já tinham pedido aberto: ' + r.pulados.join(', ') + '.' : ''));
      location.hash = '#/pedidos';
    }, falhou);
  };

  /* ---------- presença pelo QR da carteira (câmera) ---------- */
  AF.lerQrCamera = function (aoLer) {
    const caixa = document.createElement('div'); caixa.className = 'af-qr-camera'; caixa.setAttribute('role', 'dialog'); caixa.setAttribute('aria-label', 'Ler o QR da carteira');
    caixa.innerHTML = '<div><p><b>Aponte a câmera para o QR da carteira</b></p><video playsinline muted></video>' +
      '<label class="field"><span>Ou digite o código da carteira</span><input id="qrDigitado" autocomplete="off" style="text-transform:uppercase"></label>' +
      '<div class="af-acoes-linha"><button class="button button-primary" type="button" data-qr="ok">Usar o código digitado</button><button class="button button-ghost" type="button" data-qr="fechar">Fechar</button></div></div>';
    document.body.appendChild(caixa);
    const video = caixa.querySelector('video'); let fluxo = null; let parar = false;
    const fechar = () => { parar = true; if (fluxo) fluxo.getTracks().forEach((t) => t.stop()); caixa.remove(); };
    const achou = (txt) => { if (parar) return; fechar(); aoLer(String(txt || '').trim()); };
    caixa.addEventListener('click', (ev) => { const b = ev.target.closest('[data-qr]'); if (!b) return; if (b.dataset.qr === 'fechar') fechar(); else { const v = $('qrDigitado').value.trim(); if (v) achou(v); } });
    const usarJsQR = () => new Promise((ok, falha) => { if (window.jsQR) return ok(window.jsQR); const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js'; s.onload = () => ok(window.jsQR); s.onerror = falha; document.head.appendChild(s); });
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { video.remove(); return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(async (s) => {
      fluxo = s; video.srcObject = s; await video.play();
      const detector = 'BarcodeDetector' in window ? new window.BarcodeDetector({ formats: ['qr_code'] }) : null;
      const jsqr = detector ? null : await usarJsQR().catch(() => null);
      const tela = document.createElement('canvas'); const ctx = tela.getContext('2d', { willReadFrequently: true });
      const olhar = async () => {
        if (parar) return;
        try {
          if (detector) { const r = await detector.detect(video); if (r[0]) return achou(r[0].rawValue); }
          else if (jsqr && video.videoWidth) { tela.width = video.videoWidth; tela.height = video.videoHeight; ctx.drawImage(video, 0, 0); const r = jsqr(ctx.getImageData(0, 0, tela.width, tela.height).data, tela.width, tela.height); if (r) return achou(r.data); }
        } catch (_) { /* tenta no próximo quadro */ }
        setTimeout(olhar, 250);
      };
      olhar();
    }, () => { video.replaceWith(Object.assign(document.createElement('p'), { textContent: 'Não consegui abrir a câmera. Digite o código da carteira ou registre pelo nome.' })); });
  };
  AF.ACOES.lerQR = () => {
    const alvo = location.hash.split('/')[2];
    AF.lerQrCamera((codigo) => AF.api('presenca.qr', { codigo }, 'Conferindo a carteira…').then((p) => {
      if (!D.pessoas.some((x) => x.id === p.id)) D.pessoas.push({ id: p.id, nome: p.nome, cargo: p.cargo, turmas: [], vinculo: 'atuacao' });
      AF.estado.leitura = { alvo, p: p.id, como: 'QR' }; AF.estado.ultimo = null; AF.desenhar(true);
    }, falhou));
  };
})(window.AF);
