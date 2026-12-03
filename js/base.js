/*
  ÁREA DO FORMADOR — peças comuns a todas as telas.
  Cada lugar do menu fica num arquivo (telas-*.js) e se registra em AF.TELAS.
  Botões usam data-acao="nome" e chamam AF.ACOES[nome].
*/
window.AF = (function () {
  'use strict';

  const PORTAL = window.PORTAL || 'portal/';
  const D = window.EXEMPLO;

  // Imagens do Tangará que ficam nesta área (as demais vêm do Portal).
  const PROPRIAS = ['area-formador-01', 'area-formador-02', 'area-formador-03', 'area-formador-04', 'area-formador-05', 'area-formador-06',
    'bom-dia', 'boa-tarde', 'boa-noite', 'qr-code', 'presenca', 'presenca-confirmada', 'presenca-duplicada', 'documentos',
    'sem-resultados', 'sem-conexao', 'sincronizando', 'cursos', 'perfil', 'editar-perfil', 'trocar-foto', 'historico',
    'certificados-emitido', 'atencao', 'camera', 'inscricao', 'relatorios', 'comunicado', 'concluido', 'pensando', 'prazo',
    'seguranca', 'parabens'];

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const iniciais = (n) => String(n).split(/\s+/).filter((w) => w.length > 2).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  // Artes novas do Tangará (mais caprichadas): o nome antigo passa a usar a arte nova
  const NOVAS = {
    calendario: 'calendario-escolar-01', prazo: 'calendario-escolar-04', 'calendario-planner': 'calendario-escolar-03',
    certificados: 'central-certificados-01', 'certificados-emitido': 'central-certificados-02', 'certificados-gerados': 'gerador-certificados-01',
    relatorios: 'em-dados-04', historico: 'em-dados-01', comunicado: 'comunicados', documentos: 'arquivo-certificados',
    presenca: 'certificados-frequencia', 'sem-resultados': 'quadro-servidores-05', quadro: 'quadro-servidores-01', inscricao: 'quadro-servidores-02'
  };
  const NOVAS_ARQ = Object.values(NOVAS).concat(['gerador-certificados-02', 'gerador-certificados-03', 'gerador-certificados-04', 'gerador-certificados-05',
    'central-certificados-03', 'central-certificados-04', 'central-certificados-05', 'central-certificados-06', 'calendario-escolar-02', 'calendario-escolar-05',
    'calendario-escolar-06', 'calendario-escolar-07', 'quadro-servidores-03', 'quadro-servidores-04', 'quadro-servidores-06', 'em-dados-02', 'em-dados-03']);
  const mascote = (fig) => { const f = NOVAS[fig] || fig; return (PROPRIAS.includes(f) || NOVAS_ARQ.includes(f) ? 'assets/mascote/' : PORTAL + 'assets/mascote/') + 'tangara-' + f + '.webp'; };
  const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  function dataBR(iso, comDia) {
    if (!iso) return '';
    const [a, m, d] = iso.split('-').map(Number);
    const dt = new Date(a, m - 1, d);
    return (comDia ? DIAS[dt.getDay()] + ', ' : '') + String(d).padStart(2, '0') + '/' + String(m).padStart(2, '0') + '/' + a;
  }
  const hoje = () => { const t = new Date(); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
  const agora = () => { const t = new Date(); return String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0'); };
  let seq = 100;
  // Identificação única (não repete depois de recarregar a página: o que é criado fica guardado no Apps Script)
  const novoId = (p) => p + Date.now().toString(36) + (++seq);

  /* Peças das telas (usam os componentes do Portal) */
  function guia(fig, html) {
    return '<div class="af-guia"><img src="' + mascote(fig) + '" alt=""><div class="af-balao">' + html + '</div></div>';
  }
  function cartao(href, fig, titulo, sub, destaque) {
    return '<a class="tool-card' + (destaque ? ' af-destaque' : '') + '" href="' + href + '">' +
      '<img class="tool-card-icon" src="' + mascote(fig) + '" alt="" width="88" height="88">' +
      '<strong>' + esc(titulo) + '</strong><small>' + esc(sub) + '</small></a>';
  }
  function painel(kicker, titulo, corpo, lado) {
    return '<section class="panel"><div class="panel-heading"><div><p class="kicker">' + esc(kicker) + '</p><h2>' + esc(titulo) + '</h2></div>' +
      (lado ? '<span>' + esc(lado) + '</span>' : '') + '</div>' + corpo + '</section>';
  }
  function linha(href, ini, nome, sub, extra) {
    const tag = href ? 'a' : 'div';
    return '<' + tag + ' class="af-linha"' + (href ? ' href="' + href + '"' : '') + '>' + (ini ? '<span class="af-ini">' + esc(ini) + '</span>' : '') +
      '<span><span class="af-nome">' + esc(nome) + '</span>' + (sub ? '<span class="af-sub">' + sub + '</span>' : '') + (extra || '') + '</span>' +
      (href ? '<span class="af-seta" aria-hidden="true">›</span>' : '') + '</' + tag + '>';
  }
  const lista = (itens, vazio) => itens.length ? '<div class="af-lista">' + itens.join('') + '</div>' : (vazio || '');
  const pill = (cls, t) => '<span class="pill ' + cls + '">' + esc(t) + '</span>';
  const botao = (acao, texto, cls, attrs) => '<button class="button ' + (cls || 'button-primary') + '" type="button" data-acao="' + acao + '"' + (attrs || '') + '>' + esc(texto) + '</button>';
  const link = (href, texto, cls) => '<a class="button ' + (cls || 'button-primary') + '" href="' + href + '">' + esc(texto) + '</a>';
  const acoes = (...b) => '<div class="af-acoes-linha">' + b.join('') + '</div>';
  const campo = (rotulo, input, ajuda) => '<label class="field"><span>' + esc(rotulo) + '</span>' + input + (ajuda ? '<small class="af-dica">' + ajuda + '</small>' : '') + '</label>';
  const barra = (feito, total) => '<span class="af-barra" role="img" aria-label="' + feito + ' de ' + total + '"><span style="width:' + (total ? Math.min(100, Math.round(100 * feito / total)) : 0) + '%"></span></span>';

  /* Certificados no mesmo formato da Central de Certificados:
     - certLinha: uma linha por certificado (caixinha, nome do evento, detalhes curtos e ações compactas)
     - pessoaCert: cartão azul da pessoa, que abre e fecha a lista dela */
  function certLinha(o) {
    const b = (x) => x.href ? '<a class="af-cl-btn" href="' + x.href + '">' + esc(x.txt) + '</a>'
      : '<button class="af-cl-btn" type="button" data-acao="' + x.acao + '"' + (x.extra || '') + (x.desligado ? ' disabled' : '') + '>' + esc(x.txt) + '</button>';
    return '<article class="af-cl' + (o.escolher || o.caixa ? '' : ' sem-caixa') + '">' +
      (o.escolher ? '<div class="af-cl-pick"><input type="checkbox" data-escolher-cert="' + esc(o.escolher) + '"' + (o.marcado ? ' checked' : '') + ' aria-label="Selecionar para envio por e-mail: ' + esc(o.titulo) + '"></div>' : (o.caixa ? '<div class="af-cl-pick"></div>' : '')) +
      '<div class="af-cl-info"><h4>' + esc(o.titulo) + (o.selo ? ' <span class="af-cl-selo">' + esc(o.selo) + '</span>' : '') + '</h4>' +
      (o.meta ? '<p class="af-cl-meta">' + esc(o.meta) + '</p>' : '') + '</div>' +
      '<div class="af-cl-acoes">' + (o.botoes || []).map(b).join('') + '</div></article>';
  }
  function pessoaCert(o) {
    return '<article class="af-pc' + (o.aberto ? ' aberto' : '') + '"><div class="af-pc-topo">' +
      '<button class="af-pc-toggle" type="button" data-acao="abrirPessoaCert" data-id="' + esc(o.id) + '" aria-expanded="' + !!o.aberto + '">' +
        '<span class="af-pc-seta" aria-hidden="true"></span><span class="af-pc-textos"><span class="af-pc-nome">' + esc(o.nome) + '</span><span class="af-pc-resumo">' + esc(o.resumo) + '</span></span></button>' +
      (o.acoes ? '<div class="af-pc-acoes">' + o.acoes + '</div>' : '') + '</div>' +
      '<div class="af-pc-lista"' + (o.aberto ? '' : ' hidden') + '>' + o.linhas + '</div></article>';
  }

  /* Aviso rápido */
  let avisoT;
  function aviso(t) {
    const a = document.getElementById('aviso'); if (!a) return;
    a.textContent = t; a.hidden = false; clearTimeout(avisoT); avisoT = setTimeout(() => { a.hidden = true; }, 3800);
  }

  /* Copiar texto (com plano B para aparelhos antigos) */
  function copiar(texto, msg) {
    const ok1 = msg || 'Copiado.';
    const plano = () => {
      const t = document.createElement('textarea'); t.value = texto; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      t.remove(); aviso(ok ? ok1 : 'Não consegui copiar. Segure o dedo no texto e escolha Copiar.');
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(texto).then(() => aviso(ok1), plano);
    else plano();
  }

  /* Guardar só neste aparelho (pode falhar: então segue sem lembrar) */
  function ler(chave) { try { return JSON.parse(localStorage.getItem(chave) || 'null'); } catch (e) { return null; } }
  function gravar(chave, v) { try { if (v == null) localStorage.removeItem(chave); else localStorage.setItem(chave, JSON.stringify(v)); } catch (e) { /* nada */ } }

  // Quem saiu do quadro continua nas presenças antigas: aparece com o nome, sem quebrar a tela
  const pessoa = (id) => D.pessoas.find((p) => p.id === id) || (D.rede || []).find((p) => p.id === id) || (id ? { id, nome: 'Pessoa fora da lista', cargo: '', turmas: [], certificados: [], presencas: [] } : undefined);
  const turma = (id) => D.turmas.find((t) => t.id === id);
  const encontro = (id) => D.encontros.find((e) => e.id === id);
  const evento = (id) => D.eventos.find((e) => e.id === id);
  const formadorPorId = (id) => D.equipe.find((f) => f.id === id);
  // Uma pessoa pode estar em mais de uma turma: quem decide é a formadora.
  const estaNa = (p, tid) => (p.turmas || []).includes(tid);
  const turmasDe = (p) => (p.turmas || []).map(turma).filter(Boolean);

  /* Vários eventos marcáveis (03/12/2026): caixinhas com busca quando a lista é grande. */
  function varios(id, rotulo, lista, marcados, ajuda) {
    const m = marcados || [];
    const busca = lista.length > 8 ? '<input type="search" data-filtra="' + id + '" placeholder="Procurar o evento" autocomplete="off" style="margin-bottom:8px">' : '';
    return '<div class="field"><span>' + esc(rotulo) + '</span>' + busca +
      '<div class="af-conf-lista" id="' + id + '" style="max-height:260px;overflow:auto">' +
      lista.map((x) => '<label class="check" data-busca="' + esc(String(x).toLowerCase()) + '"><input type="checkbox" data-muda="varios" value="' + esc(x) + '"' + (m.indexOf(x) >= 0 ? ' checked' : '') + '><span>' + esc(x) + '</span></label>').join('') +
      '</div>' + '<small class="af-dica">' + (ajuda ? ajuda + ' ' : '') + 'Pode marcar <b>mais de um</b>.</small></div>';
  }
  function lerVarios(id) {
    const el = document.getElementById(id);
    if (!el) return null;
    if (el.tagName === 'INPUT' || el.tagName === 'SELECT') return el.value.trim() ? [el.value.trim()] : [];
    return [...el.querySelectorAll('input[type=checkbox]:checked')].map((x) => x.value);
  }

  function registrar(oque) {
    D.registro.unshift({ quando: 'agora', quem: AF.usuario ? AF.usuario.nome : '', oque });
  }

  return {
    PORTAL, D, esc, iniciais, mascote, dataBR, hoje, agora, novoId, guia, cartao, painel, linha, lista, pill, botao, link, acoes, campo, barra,
    certLinha, pessoaCert, varios, lerVarios, aviso, copiar, ler, gravar, pessoa, turma, encontro, evento, formadorPorId, registrar, estaNa, turmasDe,
    TELAS: {}, ACOES: {}, MUDANCAS: {}, estado: {}, usuario: null, desenhar: () => {}
  };
})();
