import { readFarm, type Farm, type FarmAction } from '../game/simulation/farm';
import { isSeedCompromised } from '../game/defense/seedLab';

export type ExecutionEvidence = {
  while: boolean;
  for: boolean;
  if: boolean;
  function: boolean;
  collection: boolean;
  checkedHarvest?: boolean;
  guidedBlock?: boolean;
  guidedCapture?: boolean;
  verifiedLot?: boolean;
};

export function trackExecution() {
  let readiness: string | undefined;
  let inspectedLot: number | undefined;
  let lastSighting: string | undefined;
  let plannedFence: string | undefined;
  let plannedBait: string | undefined;
  const tile = (farm: Farm) => `${farm.size}:${farm.position}:${farm.tick}`;
  const threat = (farm: Farm) => {
    const intruder = farm.perimeter?.intruder;
    return intruder ? `${intruder.side}:${intruder.arrivesAt}` : undefined;
  };
  return {
    query(farm: Farm, name: string, argument?: string) {
      const value = readFarm(farm, name, argument);
      if (name === 'pode_colher' && value === true) readiness = tile(farm);
      if (name === 'escanear_terreno') lastSighting = threat(farm);
      if (name === 'escanear_semente' && value && farm.seedLab && isSeedCompromised(farm.seedLab)) inspectedLot = farm.seedLab.lot;
      return value;
    },
    annotate(farm: Farm, action: FarmAction, context: string, argument?: string): FarmAction {
      const activeThreat = threat(farm);
      const aligns = activeThreat && activeThreat === lastSighting && argument === farm.perimeter?.intruder?.side;
      if (action.success && action.command === 'ativar_cerca') plannedFence = aligns ? activeThreat : undefined;
      if (action.success && action.command === 'criar_isca') plannedBait = aligns ? activeThreat : undefined;
      const flags = new Set(context.split(','));
      return { ...action, evidence: {
        while: flags.has('while'), for: flags.has('for'), if: flags.has('if'), function: flags.has('function'), collection: flags.has('collection'),
        checkedHarvest: readiness === tile(farm),
        verifiedLot: inspectedLot !== undefined && inspectedLot === farm.seedLab?.lot,
        guidedBlock: activeThreat !== undefined && plannedFence === activeThreat,
        guidedCapture: activeThreat !== undefined && plannedBait === activeThreat,
      } };
    },
  };
}
