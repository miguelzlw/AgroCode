import { advancePerimeter, armBait, armFence, scanPerimeter, type Perimeter, type Signal } from '../defense/perimeter';
import { inspectSeed, isSeedCompromised, type SeedLab } from '../defense/seedLab';
import { fieldRoute, isDirection, moves, type FieldSize } from './field';
import type { ExecutionEvidence } from '../../progression/evidence';

export { fieldRoute } from './field';
export const maturity = 3;
export const crops = {
  trigo: { label: 'Trigo', value: 2, waits: 2, companionWaits: 2 },
  feijao: { label: 'Feijão', value: 4, waits: 5, companionWaits: 3 },
  girassol: { label: 'Girassol', value: 5, waits: 7, companionWaits: 7 },
} as const;
export type Crop = keyof typeof crops;
export type Plot = { crop: Crop; plantedAt: number; companion?: boolean; exposed?: boolean; compromised?: boolean };

export type Command = 'mover' | 'plantar' | 'colher' | 'ativar_cerca' | 'quarentenar_semente' | 'isolar_canteiro' | 'criar_isca';
export type Farm = {
  size: FieldSize; position: number; tick: number; plots: (Plot | null)[]; credits: number; harvested: number;
  perimeter?: Perimeter; seedLab?: SeedLab;
};
export type FarmAction = {
  command: Command;
  state: Farm;
  line: number;
  success: boolean;
  message: string;
  signal?: Signal;
  harvested?: Plot;
  evidence?: ExecutionEvidence;
};

export function newFarm(): Farm {
  const ready: Plot = { crop: 'trigo', plantedAt: -maturity };
  return { size: 2, position: 0, tick: 0, plots: [null, ready, ready, null], credits: 0, harvested: 0 };
}

export function growStage(plot: Plot | null, tick: number) {
  if (!plot) return 0;
  const crop = crops[plot.crop];
  const waits = plot.crop === 'girassol' && plot.exposed ? 4 : plot.companion ? crop.companionWaits : crop.waits;
  const age = tick - plot.plantedAt;
  if (age >= waits) return maturity;
  return age >= Math.ceil(waits / 2) ? 2 : 1;
}

export function isHarvestable(plot: Plot | null, tick: number) {
  return !plot?.compromised && growStage(plot, tick) === maturity;
}

export function expandFarm(farm: Farm): Farm {
  if (farm.size === 4) return farm;
  const plots: Farm['plots'] = Array.from({ length: 16 }, () => null);
  let position = 0;
  fieldRoute(2).forEach(([x, y], previous) => {
    const destination = fieldRoute(4).findIndex(([column, row]) => x === column && y === row);
    plots[destination] = farm.plots[previous];
    if (previous === farm.position) position = destination;
  });
  return { ...farm, size: 4, position, plots };
}

export function readFarm(farm: Farm, name: string, argument?: string) {
  const plot = farm.plots[farm.position];
  switch (name) {
    case 'tem_canteiros_vazios': return farm.plots.includes(null);
    case 'canteiro_vazio': return plot === null;
    case 'pode_colher': return isHarvestable(plot, farm.tick);
    case 'lado_terreno': return farm.size;
    case 'detectar_invasor': return Boolean(farm.perimeter?.intruder);
    case 'escanear_terreno': return scanPerimeter(farm);
    case 'canteiro_contaminado': return Boolean(plot?.compromised);
    case 'escanear_semente': {
      const crop = argument ?? 'trigo';
      if (!farm.seedLab || (crop !== 'trigo' && crop !== 'feijao' && crop !== 'girassol')) return null;
      return inspectSeed(farm.seedLab, crop);
    }
    default: throw new Error(`Consulta da fazenda desconhecida: ${name}`);
  }
}

export function applyCommand(farm: Farm, command: Command, line: number, argument?: string): FarmAction {
  const state = { ...farm, plots: [...farm.plots] };
  const plot = farm.plots[farm.position];
  const route = fieldRoute(farm.size);
  let success = true;
  let message: string;
  let harvested: Plot | undefined;

  switch (command) {
    case 'mover':
      if (isDirection(argument)) {
        const [x, y] = route[farm.position];
        const [dx, dy] = moves[argument];
        const destination = route.findIndex(([column, row]) => column === x + dx && row === y + dy);
        success = destination >= 0;
        if (success) state.position = destination;
      } else if (argument === undefined) {
        state.position = (farm.position + 1) % route.length;
      } else {
        success = false;
      }
      message = success ? `Drone no canteiro ${state.position + 1}.` : 'O drone não pode avançar nessa direção.';
      break;
    case 'plantar': {
      const crop = argument === undefined ? 'trigo' : argument;
      if (crop !== 'trigo' && (farm.size !== 4 || (crop !== 'feijao' && crop !== 'girassol'))) {
        return { command, state: farm, line, success: false, message: 'Esta semente ainda não está disponível.' };
      }
      success = plot === null;
      if (success) {
        const compromised = farm.seedLab ? isSeedCompromised(farm.seedLab) : false;
        const [x, y] = route[farm.position];
        const exposed = crop === 'girassol' && (x === 0 || y === 0 || x === farm.size - 1 || y === farm.size - 1);
        const planting: Plot = { crop, plantedAt: farm.tick + 1, ...(compromised ? { compromised: true } : {}), ...(exposed ? { exposed: true } : {}) };
        state.plots[farm.position] = planting;
        if (farm.seedLab) state.seedLab = { ...farm.seedLab, lot: farm.seedLab.lot + 1 };
        if (crop === 'feijao' && !compromised) {
          route.forEach(([column, row], index) => {
            const neighbor = state.plots[index];
            if (neighbor?.crop === crop && !neighbor.compromised && Math.abs(column - x) + Math.abs(row - y) === 1) {
              state.plots[index] = { ...neighbor, companion: true };
              planting.companion = true;
            }
          });
        }
      }
      message = success ? state.plots[farm.position]?.compromised ? 'O lote contaminou o canteiro. Use isolar_canteiro().' : `${crops[crop].label} plantado.` : 'Este canteiro já está ocupado.';
      break;
    }
    case 'colher':
      success = isHarvestable(plot, farm.tick);
      if (plot && success) {
        harvested = plot;
        const crop = crops[plot.crop];
        state.plots[farm.position] = null;
        state.credits += crop.value;
        state.harvested += 1;
        message = `${crop.label} colhido. +${crop.value} créditos.`;
      } else {
        message = plot?.compromised ? 'Isole o canteiro contaminado antes de replantar.' : plot ? 'O cultivo ainda está crescendo.' : 'O canteiro está vazio.';
      }
      break;
    case 'ativar_cerca': {
      const perimeter = armFence(farm.perimeter, argument, farm.tick);
      success = perimeter !== null;
      if (perimeter) state.perimeter = perimeter;
      message = success ? `Cerca ${argument} ligada.` : 'Escolha um setor válido com a cerca desbloqueada.';
      break;
    }
    case 'criar_isca': {
      const perimeter = armBait(farm.perimeter, argument, farm.tick);
      success = perimeter !== null;
      if (perimeter) state.perimeter = perimeter;
      message = success ? `Isca preparada no setor ${argument}.` : 'Escolha um setor válido com o canteiro-isca desbloqueado.';
      break;
    }
    case 'quarentenar_semente': {
      const lab = farm.seedLab;
      success = Boolean(lab && isSeedCompromised(lab));
      if (lab && success) state.seedLab = { ...lab, lot: lab.lot + 1, quarantined: lab.quarantined + 1 };
      message = success ? 'Lote de sementes em quarentena.' : 'O lote atual passou no teste de integridade.';
      break;
    }
    case 'isolar_canteiro': {
      const lab = farm.seedLab;
      success = Boolean(lab && plot?.compromised);
      if (lab && success) {
        state.plots[farm.position] = null;
        state.seedLab = { ...lab, isolated: lab.isolated + 1 };
      }
      message = success ? 'Canteiro isolado e liberado para um novo lote.' : 'Este canteiro não precisa de isolamento.';
      break;
    }
  }

  let signal: Signal | null = null;
  if (success) {
    state.tick += 1;
    signal = advancePerimeter(state, (current) => isHarvestable(current, state.tick));
  }
  return { command, state, line, success, message, ...(signal ? { signal } : {}), ...(harvested ? { harvested } : {}) };
}
