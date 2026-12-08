export type UpgradeId = 'repeticao' | 'variaveis' | 'decisoes' | 'percurso' | 'expansao';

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
];

export const totalStages = Math.max(...upgrades.map(({ stage }) => stage));

export function progressionStage(unlocked: UpgradeId[]) {
  return upgrades.reduce((stage, upgrade) => unlocked.includes(upgrade.id) ? Math.max(stage, upgrade.stage) : stage, 1);
}
