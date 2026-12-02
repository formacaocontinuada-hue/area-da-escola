/*
  FUNÇÕES ADICIONAIS — o mesmo arquivo na Área da Escola e na Área do Formador.
  Sisteminhas que ficam no repositório deles e abrem em outra aba.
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
    const de = AF.AREA || 'portal';
    return {
      titulo: 'Funções adicionais', lugar: 'funcoes', caminho: [['Funções adicionais']],
      html: guia('em-dados-02', 'Ferramentas extras do Portal SEMEC. Cada uma <b>abre em outra aba</b>: para voltar, é só fechar a aba.') +
        '<div class="tool-grid">' + FUNCOES.map((f) =>
          '<a class="tool-card" href="' + SITE + f.url + '?de=' + de + '" target="_blank" rel="noopener"><img class="tool-card-icon" src="' + AF.mascote(f.fig) + '" alt="" width="88" height="88">' +
          '<strong>' + esc(f.nome) + '</strong><small>' + esc(f.txt) + '</small></a>').join('') + '</div>'
    };
  };
})(window.AF);
