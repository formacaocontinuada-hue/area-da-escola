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

  // Servidores da escola (vêm do Quadro de servidores).
  // vinculo: por que a pessoa é desta escola —
  //   'lotacao' = lotada aqui no cadastro · 'atuacao' = tem atuação aqui no cadastro (lotada em outra) · 'marcado' = a escola marcou como servidor do local
  pessoas: [
    { id: 'p1', nome: 'Maria Aparecida Souza', cargo: 'Professora', turmas: [], vinculo: 'lotacao' },
    { id: 'p2', nome: 'Joana Lima', cargo: 'Professora', turmas: [], vinculo: 'lotacao' },
    { id: 'p3', nome: 'Paulo Rocha', cargo: 'Monitor', turmas: [], vinculo: 'lotacao' },
    { id: 'p4', nome: 'Rosa Silva', cargo: 'Professora', turmas: [], vinculo: 'lotacao' },
    { id: 'p5', nome: 'Teresa Andrade', cargo: 'Professora', turmas: [], vinculo: 'lotacao' },
    { id: 'p6', nome: 'Luciana Prado', cargo: 'Coordenadora pedagógica', turmas: [], vinculo: 'lotacao' },
    { id: 'p7', nome: 'Daniel Costa', cargo: 'Apoio administrativo', turmas: [], vinculo: 'lotacao' },
    { id: 'p8', nome: 'Fernanda Lopes', cargo: 'Professora de Educação Física', turmas: [], vinculo: 'atuacao', lotadaEm: 'EM Vale Verde' },
    { id: 'p9', nome: 'Renato Alves', cargo: 'Professor substituto', turmas: [], vinculo: 'marcado' }
  ],

  // Outros servidores da rede (a escola pode consultar certificados de qualquer servidor)
  rede: [
    { id: 'r1', nome: 'Ana Beatriz Moura', cargo: 'Professora', escola: 'EM Vale Verde' },
    { id: 'r2', nome: 'Carlos Henrique Dias', cargo: 'Professor', escola: 'EM Rio Claro' }
  ],

  // Tipos de formação (vêm das regras do ano; os nomes mudam de um ano para outro)
  formacoes: [
    // partes = o que aparece no verso do certificado (cada participação com data e carga).
    // Na correção, a escola escolhe a parte certa para o verso fazer sentido.
    { id: 'rede', nome: 'Formação em Rede', partes: ['1º encontro (março)', '2º encontro (maio)', '3º encontro (agosto)', '4º encontro (outubro)',
      'Semana Pedagógica (janeiro)', 'Capacitação PAE (19/02)', 'Sistematização Curricular (11/03)', 'Mais Infância — Berçário e Maternal (21/10)', 'Encontro de diretores (29/10)'] },
    { id: 'centro', nome: 'Formação na Escola' },
    { id: 'programa', nome: 'Programas (Alfabetiza MT, ProLEEI)' },
    { id: 'palestra', nome: 'Palestras e Seminários' }
  ],

  // Certificados. responsavel = quem recebe o pedido de correção
  certificados: [
    { id: 'c1', p: 'p1', ano: 2026, formacao: 'rede', evento: 'Formação em Rede — Etapa 1', horas: 52, data: '01/12/2026', situacao: 'Ativo', responsavel: 'Grupo Educação Infantil I' },
    { id: 'c2', p: 'p1', ano: 2026, formacao: 'palestra', evento: 'VIII Seminário de Educação Infantil', horas: 8, data: '25/11/2026', situacao: 'Ativo', responsavel: 'Grupo Educação Infantil I' },
    { id: 'c3', p: 'p1', ano: 2026, formacao: 'centro', evento: 'Etapa 2 — Formação no Centro de Ensino', horas: 8, data: '28/11/2026', situacao: 'Ativo', responsavel: 'Administrador do Portal' },
    { id: 'c4', p: 'p2', ano: 2026, formacao: 'rede', evento: 'Formação em Rede — Etapa 1', horas: 48, data: '01/12/2026', situacao: 'Ativo', responsavel: 'Grupo Educação Infantil I' },
    { id: 'c5', p: 'p4', ano: 2026, formacao: 'rede', evento: 'Formação em Rede — Etapa 1', horas: 36, data: '01/12/2026', situacao: 'Ativo', responsavel: 'Grupo Educação Infantil I' },
    { id: 'c6', p: 'p5', ano: 2026, formacao: 'centro', evento: 'Etapa 2 — Formação no Centro de Ensino', horas: 4, data: '20/11/2026', situacao: 'Substituído', responsavel: 'Administrador do Portal' },
    { id: 'c6b', p: 'p5', ano: 2026, formacao: 'centro', evento: 'Etapa 2 — Formação no Centro de Ensino', horas: 8, data: '28/11/2026', situacao: 'Ativo', responsavel: 'Administrador do Portal' },
    { id: 'c11', p: 'p8', ano: 2026, formacao: 'centro', evento: 'Etapa 2 — Formação no Centro de Ensino', horas: 4, data: '28/11/2026', situacao: 'Ativo', responsavel: 'Administrador do Portal' },
    { id: 'c9', p: 'p4', ano: 2026, formacao: 'programa', evento: 'ProLEEI — Leitura e Escrita na Educação Infantil', horas: 126, data: '30/11/2026', situacao: 'Ativo', responsavel: 'Grupo Educação Infantil I' },
    { id: 'c10', p: 'p1', ano: 2025, formacao: 'rede', evento: 'Formação em Rede — Etapa 1', horas: 40, data: '05/12/2025', situacao: 'Ativo', responsavel: 'Grupo Educação Infantil I' },
    { id: 'c7', p: 'r1', ano: 2026, formacao: 'palestra', evento: 'Semana Pedagógica 2026', horas: 20, data: '10/02/2026', situacao: 'Ativo', responsavel: 'Grupo Anos Iniciais I' },
    { id: 'c8', p: 'r2', ano: 2026, formacao: 'rede', evento: 'Formação em Rede — Etapa 1', horas: 44, data: '01/12/2026', situacao: 'Ativo', responsavel: 'Grupo Anos Finais' }
  ],

  // Eventos com certificado (página "Participei e não recebi")
  eventosCert: {
    atualizado: '19/11/2026',
    gerados: [
      { formacao: 'rede', nome: 'Formação em Rede — Etapa 1', info: '2026 · os 4 encontros e os eventos que entram neles. A carga é a soma do que a pessoa participou.', responsavel: 'Ilha de cada etapa' },
      { formacao: 'centro', nome: 'Etapa 2 — Formação no Centro de Ensino', info: '2026 · 10 h · feita na própria escola.', responsavel: 'Administrador do Portal' },
      { formacao: 'programa', nome: 'Alfabetiza MT — 1º e 2º ano', info: '2026 · 100 h', responsavel: 'Grupo Anos Iniciais I' },
      { formacao: 'programa', nome: 'ProLEEI — Leitura e Escrita na Educação Infantil', info: '2026 · 126 h', responsavel: 'Grupo Educação Infantil I' },
      { formacao: 'palestra', nome: 'SITAVE — 3ª edição', info: '27/10/2026 · 3 h', responsavel: 'Avaliação' },
      { formacao: 'palestra', nome: 'Palestra Agosto Lilás', info: '20/08/2026', responsavel: 'Educação Especial' }
    ],
    semProprio: ['Semana Pedagógica (janeiro)', 'Capacitação PAE (19/02)', 'Sistematização Curricular (11/03)', 'Mais Infância — Berçário e Maternal (21/10)', 'Encontro de diretores (29/10)'],
    andamento: [{ nome: 'Palestra Setembro Amarelo', quando: '11/09' }, { nome: 'Seminário de Educação Infantil 2026', quando: 'agosto' }]
  },

  // Certificados que a SEMEC não emite (aviso em vermelho). No Portal, vem da aba CERTIFICADOS_EXTERNOS.
  externos: [
    { evento: 'Seminário da Educação Especial (30/04/2026, manhã)', quem: 'SEBRAE', como: 'O certificado foi gerado por quem promoveu o seminário.' },
    { evento: 'Cursos da plataforma AVAMEC', quem: 'MEC', como: 'O certificado sai na própria plataforma.' }
  ],

  // Quem da escola esteve num evento de outra instituição (check-in do SEBRAE). E-mail já escondido. Exemplo inventado.
  externosPessoas: [
    { p: 'p1', evento: 'Seminário da Educação Especial — 30/04/2026, manhã', quem: 'SEBRAE', email: 'ma•••••@exemplo.com' },
    { p: 'p2', evento: 'Seminário da Educação Especial — 30/04/2026, manhã', quem: 'SEBRAE', email: 'jo•••••@exemplo.com' }
  ],

  // E-mails de contato que a escola deixou guardados para mandar certificados (ficam no cadastro do servidor, no Apps Script).
  // Na tela aparecem escondidos. Exemplo inventado.
  emailsSalvos: { p1: 'mariaaparecida.souza@exemplo.com' },

  // Pedidos mensais de material para a Logística (o texto vai pelo 1Doc; aqui fica só o registro)
  pedidosMaterial: [
    { id: 'pm1', escola: 'CME Jardim das Flores', mes: '2026-11', por: 'Helena Martins', data: '28/10/2026', numero: 'Memorando 1187/2026',
      itens: [{ item: 'Papel A4', qtd: '10 pacotes' }, { item: 'Detergente', qtd: '24 frascos' }, { item: 'Papel higiênico', qtd: '8 fardos' }, { item: 'Sabonete líquido', qtd: '6 galões' }, { item: 'Cola branca', qtd: '20 frascos' }] }
  ],

  pedidos: [
    { id: 'm1', tipo: 'corrigir', pessoa: 'Teresa Andrade', certificado: 'Etapa 2 — Formação no Centro de Ensino', motivo: 'Horas erradas', para: 'Administrador do Portal', data: '20/11/2026', situacao: 'Respondido', resposta: 'Certificado refeito com 8 horas.' },
    { id: 'm2', tipo: 'naoRecebi', pessoa: 'Daniel Costa', certificado: 'Palestra Agosto Lilás', motivo: 'Estava no evento e o certificado não saiu', para: 'Educação Especial', data: '28/11/2026', situacao: 'Em andamento', resposta: '' }
  ],

  // Presenças dos servidores desta escola nos eventos formativos da rede (para acompanhar e justificar o ponto)
  presencasRede: [
    { p: 'p1', evento: 'Encontro de outubro — Berçário', data: '2026-10-21', periodo: 'Tarde', horas: 4, quem: 'Grupo Educação Infantil I' },
    { p: 'p2', evento: 'Encontro de outubro — Maternal I', data: '2026-10-22', periodo: 'Manhã', horas: 4, quem: 'Grupo Educação Infantil I' },
    { p: 'p4', evento: 'Mais Infância — brincadeiras de quintal', data: '2026-11-18', periodo: 'Manhã', horas: 4, quem: 'Grupo Educação Infantil I' },
    { p: 'p5', evento: 'Encontro de outubro — Berçário', data: '2026-10-21', periodo: 'Tarde', horas: 4, quem: 'Grupo Educação Infantil I' },
    { p: 'p1', evento: 'VIII Seminário de Educação Infantil', data: '2026-11-25', periodo: 'Dia todo', horas: 8, quem: 'Grupo Educação Infantil I' },
    { p: 'p5', evento: 'VIII Seminário de Educação Infantil', data: '2026-11-25', periodo: 'Dia todo', horas: 8, quem: 'Grupo Educação Infantil I' },
    { p: 'p8', evento: 'Encontro de outubro — Educação Física', data: '2026-10-23', periodo: 'Manhã', horas: 4, quem: 'Grupo Anos Iniciais I' }
  ],

  // Regras do ano (vêm da Área do Administrador): o nome e a carga mudam a cada ano
  regras: { formacaoEscola: { nome: 'Formação na Escola', carga: 40, encontrosPrevistos: 10 } },

  // Formação na escola: encontros organizados pela própria escola
  turmas: [{ id: 'ts', nome: 'Formação na escola', programa: 'Formação na Escola', formador: 'g2' }],
  encontros: [
    { id: 'e0', turma: 'ts', titulo: 'Planejamento do 2º semestre', data: '2026-08-05', inicio: '07:00', fim: '11:00', modo: 'Presencial', local: 'Sala dos professores',
      presentes: [{ p: 'p1', hora: '07:02', como: 'QR' }, { p: 'p2', hora: '07:05', como: 'QR' }, { p: 'p4', hora: '07:10', como: 'Lista assinada' }, { p: 'p5', hora: '07:00', como: 'Lançada pela escola' }, { p: 'p8', hora: '07:03', como: 'QR' }, { p: 'p9', hora: '07:08', como: 'QR' }],
      relatorio: { feito: true } },
    { id: 'e3', turma: 'ts', titulo: 'Avaliação na Educação Infantil', data: '2026-11-19', inicio: '13:00', fim: '17:00', modo: 'Presencial', local: 'Sala dos professores',
      presentes: [{ p: 'p1', hora: '13:04', como: 'QR' }, { p: 'p5', hora: '13:06', como: 'QR' }], relatorio: null },
    { id: 'e1', turma: 'ts', titulo: 'Fechamento do ano letivo', data: '2026-12-11', inicio: '13:00', fim: '17:00', modo: 'Presencial', local: 'Sala dos professores', presentes: [], relatorio: null }
  ],
  eventos: [],

  calendario: [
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
