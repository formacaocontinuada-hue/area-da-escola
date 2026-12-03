/*
  MANUTENÇÃO DO PORTAL
  Para LIGAR o aviso:     EM_MANUTENCAO = true
  Para DESLIGAR o aviso:  EM_MANUTENCAO = false
  Quem precisa continuar trabalhando abre uma vez: manutencao.html?liberar
  (o aparelho fica liberado até abrir manutencao.html?bloquear).
*/
(function () {
  var EM_MANUTENCAO = false;
  var livre = false;
  try { livre = localStorage.getItem('portal-semec-liberado') === '1'; } catch (e) { livre = false; }
  if (EM_MANUTENCAO && !livre && !/manutencao\.html$/.test(location.pathname)) {
    location.replace('manutencao.html');
  }
})();
