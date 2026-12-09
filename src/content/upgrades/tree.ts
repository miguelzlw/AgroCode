export type UpgradeId = 'repeticao' | 'variaveis' | 'decisoes' | 'percurso' | 'expansao'
  | 'listas' | 'dicionarios' | 'funcoes' | 'sementes' | 'motor' | 'sensor' | 'cerca' | 'quarentena' | 'iscas';

export type Upgrade = {
  id: UpgradeId;
  name: string;
  description: string;
  price: number;
  requires?: UpgradeId;
  stage: number;
};

export const upgrades: Upgrade[] = [
  { id: 'repeticao', name: 'Repetição', description: 'Automatize com while', price: 2, stage: 2 },
  { id: 'variaveis', name: 'Variáveis', description: 'Guarde o resultado de consultas', price: 2, requires: 'repeticao', stage: 3 },
  { id: 'decisoes', name: 'Decisões', description: 'Escolha ações com if e else', price: 2, requires: 'variaveis', stage: 3 },
  { id: 'percurso', name: 'Percurso contado', description: 'Use for, range e direções', price: 4, requires: 'decisoes', stage: 4 },
  { id: 'expansao', name: 'Expansão', description: 'Cultive feijão no terreno 4 × 4', price: 4, requires: 'percurso', stage: 4 },
  { id: 'listas', name: 'Listas', description: 'Guarde e percorra uma sequência', price: 4, requires: 'expansao', stage: 5 },
  { id: 'dicionarios', name: 'Dicionários', description: 'Organize dados por chave', price: 4, requires: 'listas', stage: 5 },
  { id: 'funcoes', name: 'Funções', description: 'Reaproveite rotinas de cultivo', price: 6, requires: 'dicionarios', stage: 5 },
  { id: 'sementes', name: 'Sementes de girassol', description: 'Cultive girassóis que crescem mais rápido na borda', price: 4, requires: 'listas', stage: 5 },
  { id: 'motor', name: 'Motor ágil', description: 'Melhoria opcional de deslocamento', price: 4, requires: 'expansao', stage: 5 },
  { id: 'sensor', name: 'Sensor de perímetro', description: 'Detecte aproximações e consulte o setor', price: 6, requires: 'funcoes', stage: 6 },
  { id: 'cerca', name: 'Cerca de pulso', description: 'Programe barreiras e proteja a colheita', price: 6, requires: 'sensor', stage: 6 },
  { id: 'quarentena', name: 'Quarentena', description: 'Verifique a assinatura dos lotes de sementes', price: 8, requires: 'cerca', stage: 7 },
  { id: 'iscas', name: 'Canteiro-isca', description: 'Proteja o terreno de corvos e pragas', price: 8, requires: 'quarentena', stage: 7 },
];

export const stageTitles = [
  'Primeira colheita', 'Volta automática', 'Colher na hora certa', 'Talhões maiores',
  'Rotinas reutilizáveis', 'Primeira defesa', 'Defesa avançada',
] as const;
export const totalStages = stageTitles.length;

export function progressionStage(unlocked: UpgradeId[]) {
  return upgrades.reduce((stage, upgrade) => upgrade.id !== 'motor' && unlocked.includes(upgrade.id) ? Math.max(stage, upgrade.stage) : stage, 1);
}
