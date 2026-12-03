/*
  ÁREA DO FORMADOR — o "motor": rotas, menu ☰, cliques.
  As telas ficam em telas-*.js. Mesmo padrão visual do Portal.
  Toda tela tem o caminho "Início › ..." e o botão Voltar (ida e volta).
*/
(function (AF) {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const { esc, iniciais, D } = AF;
  // Acesso do aparelho (código do e-mail, vale 30 dias) e quem está usando
  AF.acesso = AF.ler('ae-acesso');
  if (AF.acesso && !(AF.acesso.ate > Date.now())) { AF.acesso = null; AF.gravar('ae-acesso', null); }
  if (AF.acesso) D.escola = AF.acesso.nome;
  AF.usuario = AF.acesso ? AF.ler('ae-usuario') : null;
  if (AF.usuario && AF.modoTeste !== false && !D.equipe.some((f) => f.id === AF.usuario.id)) AF.usuario = null; // com o Apps Script, a conferência é no api.js

  // Privacidade e Acessibilidade ficam só no rodapé (não no menu)
  const CENTRAL = 'https://formacaocontinuada-hue.github.io/central-certificados-semec/';
  const LINKS_RODAPE = '<nav aria-label="Rodapé"><a href="' + CENTRAL + 'politica-privacidade.html">Política de Privacidade</a><a href="' + CENTRAL + 'acessibilidade.html">Acessibilidade</a></nav>';
  const RODAPE = '<footer class="site-footer"><strong>Portal SEMEC</strong><span>Secretaria Municipal de Educação de Tangará da Serra</span>' + LINKS_RODAPE + '</footer>';
  const RODAPE_ENTRADA = '<footer class="site-footer af-rodape-entrada"><span>Portal SEMEC — Secretaria Municipal de Educação de Tangará da Serra</span>' + LINKS_RODAPE + '</footer>';

  function rota() {
    const partes = (location.hash || '#/inicio').replace(/^#\/?/, '').split('/').filter(Boolean);
    if (!AF.acesso || !AF.usuario) return { tela: 'entrada', partes: [] };
    const nome = partes[0] || 'inicio';
    return AF.TELAS[nome] ? { tela: nome, partes } : { tela: 'inicio', partes: ['inicio'] };
  }

  AF.desenhar = function (manterLugar) {
    const r = rota();
    let t;
    try { t = AF.TELAS[r.tela](r.partes); } catch (e) {
      console.error(e);
      t = { titulo: 'Ops', caminho: [['Ops']], html: AF.guia('erro', 'Algo deu errado nesta tela. <a href="#/inicio">Voltar para o Início</a>.') };
    }
    const entrada = !!t.entrada;
    document.body.classList.toggle('auth-page', entrada);
    $('topo').hidden = entrada;
    $('conteudo').className = entrada ? 'auth-main' : 'main';
    if (entrada) {
      $('tela').className = ''; $('tela').innerHTML = t.html + RODAPE_ENTRADA;
    } else {
      $('tela').className = 'content';
      const caminho = '<nav class="af-caminho" aria-label="Você está em">' +
        (r.tela !== 'inicio' ? '<a class="af-voltar" href="#" data-acao="voltar">‹ Voltar</a>' : '') +
        '<a href="#/inicio">Início</a>' + (t.caminho || []).map((c) => ' › ' + (c[1] ? '<a href="' + c[1] + '">' + esc(c[0]) + '</a>' : '<span>' + esc(c[0]) + '</span>')).join('') + '</nav>';
      $('tela').innerHTML = caminho + t.html + RODAPE;
      $('tituloTela').textContent = t.titulo;
      const salvo = AF.ler('ae-perfil-' + AF.usuario.id) || {};
      $('quemIni').textContent = salvo.foto ? '' : iniciais(AF.usuario.nome);
      $('quemIni').style.backgroundImage = salvo.foto ? 'url("' + salvo.foto + '")' : '';
      $('quemNome').textContent = AF.usuario.nome;
      $('quemIlha').textContent = D.escola;
      document.querySelectorAll('#menu-lateral [data-lugar]').forEach((a) => {
        if (a.dataset.lugar === (t.lugar || r.tela)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
    }
    document.title = t.titulo + ' | Área da Escola';
    if (t.depois) t.depois();
    if (!manterLugar) { window.scrollTo(0, 0); $('conteudo').focus({ preventScroll: true }); }
  };

  /* Menu ☰ (mesmo comportamento do Portal) */
  const menu = $('menu-lateral');
  const botaoMenu = document.querySelector('.menu-toggle');
  const fundo = document.querySelector('.backdrop');
  function abrirMenu() {
    menu.classList.add('is-open'); menu.removeAttribute('inert'); fundo.hidden = false;
    document.body.classList.add('menu-open'); botaoMenu.setAttribute('aria-expanded', 'true');
    const primeiro = menu.querySelector('a, button'); if (primeiro) primeiro.focus();
  }
  function fecharMenu(devolverFoco) {
    if (!menu.classList.contains('is-open')) return;
    menu.classList.remove('is-open'); menu.setAttribute('inert', ''); fundo.hidden = true;
    document.body.classList.remove('menu-open'); botaoMenu.setAttribute('aria-expanded', 'false');
    if (devolverFoco) botaoMenu.focus();
  }
  botaoMenu.addEventListener('click', abrirMenu);
  document.querySelectorAll('[data-menu-close]').forEach((b) => b.addEventListener('click', () => fecharMenu(true)));
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') fecharMenu(true); });
  menu.addEventListener('click', (ev) => { if (ev.target.closest('a')) fecharMenu(false); });
  $('marcaMenu').src = AF.PORTAL + 'assets/marca/emblema-portal-semec.webp';
  $('linkPortal').href = AF.PORTAL + 'index.html';

  /* Ações gerais */
  AF.ACOES.voltar = () => { if (history.length > 1) history.back(); else location.hash = '#/inicio'; };
  AF.ACOES.trocar = () => { AF.gravar('ae-usuario', null); AF.usuario = null; fecharMenu(false); location.hash = '#/inicio'; AF.desenhar(); };
  $('btnTrocarMenu').setAttribute('data-acao', 'trocar');

  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-acao]');
    if (!el) return;
    const fn = AF.ACOES[el.dataset.acao];
    if (!fn) return;
    ev.preventDefault();
    fn(el, ev);
  });
  document.addEventListener('input', (ev) => {
    const el = ev.target;
    if (el.hasAttribute('data-busca-cert')) {
      AF.estado.cert.termo = el.value; const pos = el.selectionStart; AF.desenhar(true);
      const b = $('busca'); b.focus(); try { b.setSelectionRange(pos, pos); } catch (e) { /* nada */ }
      return;
    }
    if (el.dataset.filtra) {
      const termo = el.value.trim().toLowerCase();
      document.querySelectorAll('#' + el.dataset.filtra + ' [data-busca]').forEach((x) => { x.hidden = termo && !x.dataset.busca.includes(termo); });
      return;
    }
    if (el.dataset.mascara && AF.MASCARAS && AF.MASCARAS[el.dataset.mascara]) el.value = AF.MASCARAS[el.dataset.mascara](el.value);
  });
  document.addEventListener('change', (ev) => {
    if (ev.target.dataset && ev.target.dataset.escolherCert && AF.MUDANCAS.escolherCert) { AF.MUDANCAS.escolherCert(ev.target); return; }
    const fn = ev.target.dataset && AF.MUDANCAS[ev.target.dataset.muda];
    if (fn) fn(ev.target);
  });
  window.addEventListener('hashchange', () => AF.desenhar());

  // Com o Apps Script ligado, os dados chegam antes da primeira tela (no teste, já estão no exemplo)
  (AF.preparar ? AF.preparar() : Promise.resolve()).then(() => AF.desenhar(), (e) => { console.error(e); AF.desenhar(); AF.aviso((e && e.message) || 'Não consegui carregar agora. Tente de novo.'); });
})(window.AF);
