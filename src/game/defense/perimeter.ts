import { fieldRoute, isDirection, moves, type Direction } from '../simulation/field';
import type { Farm, Plot } from '../simulation/farm';

const sectors: Direction[] = ['leste', 'norte', 'oeste', 'sul'];
const approachTime = 3;
const fenceTime = 5;

type Fence = { side: Direction; until: number };
type Intruder = { side: Direction; arrivesAt: number };
export type Signal = { kind: 'alerta' | 'bloqueio' | 'perda'; side: Direction; tick: number; message: string };

export type Perimeter = {
  fence: Fence | null;
  intruder: Intruder | null;
  nextWave: number | null;
  waves: number;
  blocked: number;
  lost: number;
  signal: Signal | null;
};

export function introducePerimeter(farm: Farm, startWaves: boolean): Farm {
  const previous = farm.perimeter;
  if (previous) {
    return startWaves && previous.nextWave === null
      ? { ...farm, perimeter: { ...previous, nextWave: farm.tick + 2 } }
      : farm;
  }
  return { ...farm, perimeter: {
    fence: null, intruder: null, nextWave: startWaves ? farm.tick + 2 : null, waves: 0, blocked: 0, lost: 0, signal: null,
  } };
}

export function armFence(perimeter: Perimeter | undefined, side: unknown, tick: number): Perimeter | null {
  if (!perimeter || perimeter.nextWave === null || !isDirection(side)) return null;
  return { ...perimeter, fence: { side, until: tick + fenceTime } };
}

export function scanPerimeter(farm: Farm) {
  const perimeter = farm.perimeter;
  const intruder = perimeter?.intruder;
  return {
    detectado: Boolean(intruder), setor: intruder?.side ?? '', especie: intruder ? 'raposa' : '',
    passos: intruder ? intruder.arrivesAt - farm.tick : 0,
    bloqueios: perimeter?.blocked ?? 0, perdas: perimeter?.lost ?? 0,
  };
}

export function advancePerimeter(farm: Farm, canHarvest: (plot: Plot | null) => boolean): Signal | null {
  if (!farm.perimeter) return null;
  const state = { ...farm.perimeter };
  farm.perimeter = state;
  if (state.fence && state.fence.until <= farm.tick) state.fence = null;
  const intruder = state.intruder;
  let signal: Signal | null = null;

  if (intruder && intruder.arrivesAt <= farm.tick) {
    const { side } = intruder;
    if (state.fence?.side === side) {
      state.blocked += 1;
      signal = { kind: 'bloqueio', side, tick: farm.tick, message: `A cerca ${side} bloqueou a raposa.` };
    } else {
      const [dx, dy] = moves[side];
      const route = fieldRoute(farm.size);
      let chosen = -1;
      let bestScore = -Infinity;
      route.forEach(([x, y], index) => {
        const score = x * dx + y * dy;
        if (score > bestScore && canHarvest(farm.plots[index])) {
          chosen = index;
          bestScore = score;
        }
      });
      if (chosen >= 0) {
        farm.plots[chosen] = null;
        state.lost += 1;
      }
      signal = { kind: 'perda', side, tick: farm.tick,
        message: chosen >= 0 ? `A raposa levou o cultivo do canteiro ${chosen + 1}.` : 'A raposa atravessou o perímetro sem encontrar cultivos maduros.' };
    }
    state.intruder = null;
    state.nextWave = farm.tick + 6;
  } else if (!intruder && state.nextWave !== null && state.nextWave <= farm.tick) {
    const side = sectors[state.waves % sectors.length];
    state.intruder = { side, arrivesAt: farm.tick + approachTime };
    state.waves += 1;
    signal = { kind: 'alerta', side, tick: farm.tick, message: `Sensor: raposa no setor ${side}.` };
  }

  if (signal) state.signal = signal;
  return signal;
}

export function restorePerimeter(raw: unknown, tick: number): Perimeter | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const value = raw as Partial<Perimeter>;
  const count = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;
  if (!count(value.waves) || !count(value.blocked) || !count(value.lost)) return undefined;
  const fence = value.fence && isDirection(value.fence.side) && count(value.fence.until) && value.fence.until > tick ? value.fence : null;
  const intruder = value.intruder && isDirection(value.intruder.side) && count(value.intruder.arrivesAt) && value.intruder.arrivesAt > tick ? value.intruder : null;
  return { fence, intruder, nextWave: count(value.nextWave) ? value.nextWave : null,
    waves: value.waves, blocked: value.blocked, lost: value.lost, signal: null };
}
