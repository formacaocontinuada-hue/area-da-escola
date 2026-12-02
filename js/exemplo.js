/*
  DADOS DE EXEMPLO — só para testar as telas da Área da Escola.
  Nomes, escolas e e-mails inventados. Nenhum dado real, nenhum CPF.
  Na versão de verdade, estes dados vêm do Apps Script.
*/
window.EXEMPLO = {
  ano: 2026,
  escola: 'CME Jardim das Flores',

  // Escolas: quem entra escolhe a escola e recebe um código no e-mail institucional dela.
  // Aqui só o começo do e-mail, escondido. O e-mail completo fica no Apps Script, nunca no GitHub.
  escolas: [
    { id: 'u1', nome: 'CME Jardim das Flores', detalhe: 'Educação Infantil', email: 'cm•••••@edu.tangaradaserra.mt.gov.br' },
    { id: 'u2', nome: 'CME Primavera', detalhe: 'Educação Infantil', email: 'cm•••••@edu.tangaradaserra.mt.gov.br' },
    { id: 'u3', nome: 'CME Sol Nascente', detalhe: 'Educação Infantil', email: 'cm•••••@edu.tangaradaserra.mt.gov.br' },
    { id: 'u4', nome: 'EM Vale Verde', detalhe: 'Ensino Fundamental', email: 'em•••••@edu.tangaradaserra.mt.gov.br' },
    { id: 'u5', nome: 'EM Rio Claro', detalhe: 'Ensino Fundamental', email: 'em•••••@edu.tangaradaserra.mt.gov.br' }
  ],

  // Equipe gestora: só quem está nesta lista pode usar a Área da Escola
  equipe: [
    { id: 'g1', nome: 'Helena Martins', funcao: 'Diretora' },
    { id: 'g2', nome: 'Sílvia Ramos', funcao: 'Coordenadora pedagógica' },
    { id: 'g3', nome: 'Marcos Teixeira', funcao: 'Secretário escolar' }
  ],

  // Servidores da escola (vêm do Quadro de servidores)
  pessoas: [
    { id: 'p1', nome: 'Maria Aparecida Souza', cargo: 'Professora', turmas: [] },
    { id: 'p2', nome: 'Joana Lima', cargo: 'Professora', turmas: [] },
    { id: 'p3', nome: 'Paulo Rocha', cargo: 'Monitor', turmas: [] },
    { id: 'p4', nome: 'Rosa Silva', cargo: 'Professora', turmas: [] },
    { id: 'p5', nome: 'Teresa Andrade', cargo: 'Professora', turmas: [] },
    { id: 'p6', nome: 'Luciana Prado', cargo: 'Coordenadora pedagógica', turmas: [] },
    { id: 'p7', nome: 'Daniel Costa', cargo: 'Apoio administrativo', turmas: [] }
  ],

  // Outros servidores da rede (a escola pode consultar certificados de qualquer servidor)
  rede: [
    { id: 'r1', nome: 'Ana Beatriz Moura', cargo: 'Professora', escola: 'EM Vale Verde' },
    { id: 'r2', nome: 'Carlos Henrique Dias', cargo: 'Professor', escola: 'EM Rio Claro' }
  ],

  // Certificados (responsável = quem recebe o pedido de correção)
  certificados: {
    p1: [
      { id: 'c1', evento: 'Formação em Serviço — Etapa I', horas: '52 horas', data: '01/12/2026', responsavel: 'Grupo Educação Infantil I' },
      { id: 'c2', evento: 'VIII Seminário de Educação Infantil', horas: '8 horas', data: '25/11/2026', responsavel: 'Grupo Educação Infantil I' },
      { id: 'c3', evento: 'Formação na Escola', horas: '40 horas', data: '28/11/2026', responsavel: 'Administrador do Portal' }
    ],
    p2: [{ id: 'c4', evento: 'Formação em Serviço — Etapa I', horas: '48 horas', data: '01/12/2026', responsavel: 'Grupo Educação Infantil I' }],
    p4: [{ id: 'c5', evento: 'Formação em Serviço — Etapa I', horas: '36 horas', data: '01/12/2026', responsavel: 'Grupo Educação Infantil I' }],
    p5: [{ id: 'c6', evento: 'Formação na Escola', horas: '40 horas', data: '28/11/2026', responsavel: 'Administrador do Portal' }],
    r1: [{ id: 'c7', evento: 'Semana Pedagógica 2026', horas: '20 horas', data: '10/02/2026', responsavel: 'Grupo Anos Iniciais I' }],
    r2: [{ id: 'c8', evento: 'Formação em Serviço — Etapa I', horas: '44 horas', data: '01/12/2026', responsavel: 'Grupo Anos Finais' }]
  },

  pedidos: [
    { id: 'm1', pessoa: 'Teresa Andrade', certificado: 'Formação na Escola', motivo: 'Horas erradas', para: 'Administrador do Portal', data: '20/11/2026', situacao: 'Corrigido', resposta: 'Certificado refeito com 40 horas.' }
  ],

  // Presenças dos servidores desta escola nos eventos formativos da rede (para acompanhar e justificar o ponto)
  presencasRede: [
    { p: 'p1', evento: 'Encontro de outubro — Berçário', data: '2026-10-21', periodo: 'Tarde', horas: 4, quem: 'Grupo Educação Infantil I' },
    { p: 'p2', evento: 'Encontro de outubro — Maternal I', data: '2026-10-22', periodo: 'Manhã', horas: 4, quem: 'Grupo Educação Infantil I' },
    { p: 'p4', evento: 'Mais Infância — brincadeiras de quintal', data: '2026-11-18', periodo: 'Manhã', horas: 4, quem: 'Grupo Educação Infantil I' },
    { p: 'p5', evento: 'Encontro de outubro — Berçário', data: '2026-10-21', periodo: 'Tarde', horas: 4, quem: 'Grupo Educação Infantil I' },
    { p: 'p1', evento: 'VIII Seminário de Educação Infantil', data: '2026-11-25', periodo: 'Dia todo', horas: 8, quem: 'Grupo Educação Infantil I' },
    { p: 'p5', evento: 'VIII Seminário de Educação Infantil', data: '2026-11-25', periodo: 'Dia todo', horas: 8, quem: 'Grupo Educação Infantil I' }
  ],

  // Regras do ano (vêm da Área do Administrador): o nome e a carga mudam a cada ano
  regras: { formacaoEscola: { nome: 'Formação na Escola', carga: 40, encontrosPrevistos: 10 } },

  // Formação na escola: encontros organizados pela própria escola
  turmas: [{ id: 'ts', nome: 'Formação na escola', programa: 'Formação na Escola', formador: 'g2' }],
  encontros: [
    { id: 'e0', turma: 'ts', titulo: 'Planejamento do 2º semestre', data: '2026-08-05', inicio: '07:00', fim: '11:00', modo: 'Presencial', local: 'Sala dos professores',
      presentes: [{ p: 'p1', hora: '07:02', como: 'QR' }, { p: 'p2', hora: '07:05', como: 'QR' }, { p: 'p4', hora: '07:10', como: 'Lista assinada' }, { p: 'p5', hora: '07:00', como: 'Lançada pela escola' }],
      relatorio: { feito: true } },
    { id: 'e3', turma: 'ts', titulo: 'Avaliação na Educação Infantil', data: '2026-11-19', inicio: '13:00', fim: '17:00', modo: 'Presencial', local: 'Sala dos professores',
      presentes: [{ p: 'p1', hora: '13:04', como: 'QR' }, { p: 'p5', hora: '13:06', como: 'QR' }], relatorio: null },
    { id: 'e1', turma: 'ts', titulo: 'Fechamento do ano letivo', data: '2026-12-11', inicio: '13:00', fim: '17:00', modo: 'Presencial', local: 'Sala dos professores', presentes: [], relatorio: null }
  ],
  eventos: [],

  calendario: [
    { data: '2026-12-11', o: 'Formação na escola: fechamento do ano', tipo: 'Formação' },
    { data: '2026-12-18', o: 'Último dia letivo', tipo: 'Letivo' },
    { data: '2026-12-21', o: 'Início do recesso escolar', tipo: 'Recesso' },
    { data: '2027-02-02', o: 'Semana pedagógica', tipo: 'Formação' },
    { data: '2027-02-09', o: 'Início do ano letivo de 2027', tipo: 'Letivo' }
  ],

  registro: [
    { quando: 'hoje, 08:15', quem: 'Sílvia Ramos', oque: 'marcou o encontro Fechamento do ano letivo' },
    { quando: '20/11, 10:02', quem: 'Marcos Teixeira', oque: 'pediu correção do certificado de Teresa Andrade' }
  ]
};
