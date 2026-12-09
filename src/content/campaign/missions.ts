export const metrics = [
  'propriaColheita', 'plantioWhile', 'colheitaIf', 'plantioIf', 'feijaoFor', 'feijaoVizinho',
  'plantioFuncao', 'trigo', 'feijao', 'girassol', 'bloqueioGuiado', 'loteVerificado', 'capturaGuiada',
] as const;

export type Metric = typeof metrics[number];
export type Criterion = { metric: Metric; target: number; label: string };
type Mission = { title: string; objective: string; hints: string[]; criteria: Criterion[] };

export const missions: Mission[] = [
  {
    title: 'Primeira colheita', objective: 'Plante trigo, deixe-o amadurecer e volte para colher o que você plantou.',
    criteria: [{ metric: 'propriaColheita', target: 1, label: 'Trigo plantado por você e colhido' }],
    hints: ['Veja no mapa qual canteiro está sob o drone antes de executar o código.', 'O trigo amadurece depois de duas ações bem-sucedidas. O drone percorre os canteiros em uma rota circular.'],
  },
  {
    title: 'Volta automática', objective: 'Use um while para plantar em dois canteiros diferentes.',
    criteria: [{ metric: 'plantioWhile', target: 2, label: 'Canteiros distintos plantados dentro de while' }],
    hints: ['Se o terreno estiver cheio, colha alguns canteiros maduros para abrir espaço.', 'Uma condição pode consultar se ainda existe algum espaço vazio. Leve o drone a um novo canteiro entre as iterações.'],
  },
  {
    title: 'Colher na hora certa', objective: 'Consulte cada canteiro e use decisões para colher e replantar.',
    criteria: [
      { metric: 'colheitaIf', target: 2, label: 'Colheitas checadas com pode_colher() e feitas dentro de if' },
      { metric: 'plantioIf', target: 1, label: 'Plantio bem-sucedido dentro de uma decisão' },
    ],
    hints: ['O estado do canteiro pode mudar quando o drone se move. Consulte novamente após chegar.', 'Guarde o resultado da consulta em uma variável se precisar usá-lo na condição. Depois de colher, o espaço fica livre.'],
  },
  {
    title: 'Talhões maiores', objective: 'Expanda o terreno, use for para semear feijão e colha feijoeiros plantados lado a lado.',
    criteria: [
      { metric: 'feijaoFor', target: 2, label: 'Canteiros distintos de feijão plantados dentro de for' },
      { metric: 'feijaoVizinho', target: 2, label: 'Feijoeiros com vizinho colhidos' },
    ],
    hints: ['A melhoria Expansão fica na mesma etapa que Percurso contado.', 'Um vizinho fica ao norte, sul, leste ou oeste do canteiro. A diagonal deixa os dois separados.'],
  },
  {
    title: 'Rotinas reutilizáveis', objective: 'Combine uma lista ou um dicionário com uma função de plantio. Entregue três cultivos diferentes.',
    criteria: [
      { metric: 'plantioFuncao', target: 3, label: 'Canteiros distintos plantados em função com uso de coleção' },
      { metric: 'trigo', target: 2, label: 'Trigos colhidos' },
      { metric: 'feijao', target: 2, label: 'Feijões colhidos' },
      { metric: 'girassol', target: 2, label: 'Girassóis colhidos' },
    ],
    hints: ['Adquira Funções e Sementes de girassol nesta etapa. A lista ou o dicionário pode guardar nomes de sementes.', 'Uma função com parâmetro pode cuidar de cultivos diferentes. Plante girassóis na borda para que amadureçam mais rápido.'],
  },
  {
    title: 'Primeira defesa', objective: 'Identifique a aproximação e ative a cerca no setor indicado pelo radar.',
    criteria: [{ metric: 'bloqueioGuiado', target: 1, label: 'Bloqueio no setor consultado na mesma execução' }],
    hints: ['A primeira aproximação começa depois de instalar Cerca de pulso e executar duas ações bem-sucedidas.', 'O alerta do radar contém um setor. Depois de ativar a cerca nesse setor, a passagem do tempo permite observar o bloqueio.'],
  },
  {
    title: 'Defesa avançada', objective: 'Confira a integridade de um lote e use o radar para posicionar uma isca.',
    criteria: [
      { metric: 'loteVerificado', target: 1, label: 'Lote alterado inspecionado e posto em quarentena na mesma execução' },
      { metric: 'capturaGuiada', target: 1, label: 'Captura no setor consultado na mesma execução' },
    ],
    hints: ['Compare os dois hashes do mesmo lote para decidir se ele precisa de quarentena.', 'Uma isca funciona no setor que você indicar. Corvos passam sobre a cerca, então vale observar a espécie no alerta.'],
  },
];

export const bonusTitles = {
  volta: 'Volta completa', protecao: 'Perímetro seguro',
} as const;
export type BonusId = keyof typeof bonusTitles;
