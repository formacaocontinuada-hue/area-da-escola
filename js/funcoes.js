/*
  FUNÇÕES ADICIONAIS — o mesmo arquivo na Área da Escola e na Área do Formador.
  Sisteminhas que ficam no repositório deles. Abrem nesta mesma aba e o botão Voltar
  deles traz de volta para cá (?de=area-escola ou ?de=area-formador).
*/
(function (AF) {
  'use strict';
  const { esc, guia } = AF;
  const SITE = 'https://formacaocontinuada-hue.github.io/';
  const FUNCOES = [
    { url: 'tangara-sorteia/', fig: 'sorteia-novo', nome: 'Tangará Sorteia', txt: 'Bingo e sorteios para os eventos e encontros.' },
    { url: 'calculadora-etapa1/', fig: 'calculadora', nome: 'Calculadora da Formação', txt: 'O professor vê quanto já tem de formação no ano.' }
  ];
  AF.TELAS.funcoes = () => {
    const de = AF.AREA ? 'area-' + AF.AREA : 'portal';
    return {
      titulo: 'Funções adicionais', lugar: 'funcoes', caminho: [['Funções adicionais']],
      html: guia('em-dados-02', 'Ferramentas extras do Portal SEMEC. Toque para abrir. Para voltar para cá, use o botão <b>Voltar</b> lá em cima.') +
        '<div class="tool-grid">' + FUNCOES.map((f) =>
          '<a class="tool-card" href="' + SITE + f.url + '?de=' + de + '"><img class="tool-card-icon" src="' + AF.mascote(f.fig) + '" alt="" width="88" height="88">' +
          '<strong>' + esc(f.nome) + '</strong><small>' + esc(f.txt) + '</small></a>').join('') + '</div>'
    };
  };
})(window.AF);
