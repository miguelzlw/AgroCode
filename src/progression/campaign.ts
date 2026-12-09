import { bonusTitles, missions, type BonusId, type Metric } from '../content/campaign/missions';
import { progressionStage, type UpgradeId } from '../content/upgrades/tree';
import type { FarmAction } from '../game/simulation/farm';

type Counts = Partial<Record<Metric, number>>;
export type Campaign = { completed: number; counts: Counts; uniqueTiles: number[]; bonuses: BonusId[] };

export const newCampaign = (): Campaign => ({ completed: 0, counts: {}, uniqueTiles: [], bonuses: [] });

export function restoreCampaign(raw: unknown): Campaign {
  if (!raw || typeof raw !== 'object') return newCampaign();
  const source = raw as Partial<Campaign>;
  const completed = typeof source.completed === 'number' && Number.isInteger(source.completed)
    ? Math.min(missions.length, Math.max(0, source.completed)) : 0;
  const counts: Counts = {};
  for (const { metric, target } of missions[completed]?.criteria ?? []) {
    const count = source.counts?.[metric];
    if (typeof count === 'number' && Number.isInteger(count) && count > 0) counts[metric] = Math.min(count, target);
  }
  const uniqueTiles = Array.isArray(source.uniqueTiles)
    ? [...new Set(source.uniqueTiles.filter((index) => Number.isInteger(index) && index >= 0 && index < 16))] : [];
  const bonuses = Array.isArray(source.bonuses)
    ? (Object.keys(bonusTitles) as BonusId[]).filter((id) => source.bonuses?.includes(id)) : [];
  return { completed, counts, uniqueTiles, bonuses };
}

export function advanceCampaign(campaign: Campaign, action: FarmAction, unlocked: UpgradeId[]): Campaign {
  const mission = missions[campaign.completed];
  if (!mission || !action.success || progressionStage(unlocked) <= campaign.completed) return campaign;
  const { command, harvested, evidence, signal, state } = action;
  const stage = campaign.completed + 1;
  const counts = { ...campaign.counts };
  let uniqueTiles = campaign.uniqueTiles;
  const healthyPlant = command === 'plantar' && !state.plots[state.position]?.compromised;
  function count(metric: Metric) {
    const target = mission.criteria.find((criterion) => criterion.metric === metric)?.target ?? 0;
    const before = counts[metric] ?? 0;
    if (before < target) counts[metric] = before + 1;
  }
  function plantDistinct(metric: Metric) {
    if (uniqueTiles.includes(state.position)) return;
    uniqueTiles = [...uniqueTiles, state.position];
    count(metric);
  }

  switch (stage) {
    case 1: if (harvested?.crop === 'trigo' && harvested.plantedAt >= 0) count('propriaColheita'); break;
    case 2: if (healthyPlant && evidence?.while) plantDistinct('plantioWhile'); break;
    case 3:
      if (harvested && evidence?.if && evidence.checkedHarvest) count('colheitaIf');
      if (healthyPlant && evidence?.if) count('plantioIf');
      break;
    case 4:
      if (healthyPlant && state.plots[state.position]?.crop === 'feijao' && evidence?.for) plantDistinct('feijaoFor');
      if (harvested?.crop === 'feijao' && harvested.companion) count('feijaoVizinho');
      break;
    case 5:
      if (healthyPlant && evidence?.function && evidence.collection) plantDistinct('plantioFuncao');
      if (harvested) count(harvested.crop);
      break;
    case 6: if (signal?.kind === 'bloqueio' && evidence?.guidedBlock) count('bloqueioGuiado'); break;
    case 7:
      if (command === 'quarentenar_semente' && evidence?.verifiedLot) count('loteVerificado');
      if (signal?.kind === 'captura' && evidence?.guidedCapture) count('capturaGuiada');
      break;
  }

  if (mission.criteria.every(({ metric, target }) => (counts[metric] ?? 0) >= target)) {
    return { ...campaign, completed: stage, counts: {}, uniqueTiles: [] };
  }
  if (mission.criteria.every(({ metric }) => counts[metric] === campaign.counts[metric])) return campaign;
  return { ...campaign, counts, uniqueTiles };
}

export type BonusRun = { size: number; start: number; position: number; moves: Set<number>; steps: number; cleanMoves: boolean; protections: number; breaches: number };

export function recordBonusAction(run: BonusRun, action: FarmAction) {
  run.position = action.state.position;
  if (action.command === 'mover') {
    if (!action.success || !action.evidence?.for) run.cleanMoves = false;
    if (action.success) {
      run.moves.add(run.position);
      run.steps += 1;
    }
  }
  if (action.signal?.kind === 'bloqueio' || action.signal?.kind === 'captura') run.protections += 1;
  if (action.signal?.kind === 'perda' || action.signal?.kind === 'contaminacao') run.breaches += 1;
}

export function awardBonuses(campaign: Campaign, run: BonusRun): Campaign {
  const bonuses = new Set(campaign.bonuses);
  if (run.size === 4 && run.cleanMoves && run.steps === 16 && run.moves.size === 16 && run.start === run.position) bonuses.add('volta');
  if (run.protections >= 3 && run.breaches === 0) bonuses.add('protecao');
  return bonuses.size === campaign.bonuses.length ? campaign : { ...campaign, bonuses: [...bonuses] };
}
