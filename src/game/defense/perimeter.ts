import { fieldRoute, isDirection, moves, type Direction } from '../simulation/field';
import type { Farm, Plot } from '../simulation/farm';

const sectors: Direction[] = ['leste', 'norte', 'oeste', 'sul'];
const approachTime = 3;
const fenceTime = 5;
const baitTime = 7;

const species = ['raposa', 'corvo', 'praga'] as const;
export type IntruderKind = typeof species[number];
export const intruderNames: Record<IntruderKind, string> = { raposa: 'Raposa', corvo: 'Corvo', praga: 'Praga' };

type Fence = { side: Direction; until: number };
type Intruder = { kind: IntruderKind; side: Direction; arrivesAt: number };
export type Signal = { kind: 'alerta' | 'bloqueio' | 'perda' | 'captura' | 'contaminacao'; side: Direction; tick: number; message: string };

export type Perimeter = {
  fence: Fence | null;
  intruder: Intruder | null;
  nextWave: number | null;
  waves: number;
  blocked: number;
  lost: number;
  signal: Signal | null;
  baitReady: boolean;
  bait: Fence | null;
  captured: number;
  contaminated: number;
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
    baitReady: false, bait: null, captured: 0, contaminated: 0,
  } };
}

export function armFence(perimeter: Perimeter | undefined, side: unknown, tick: number): Perimeter | null {
  if (!perimeter || perimeter.nextWave === null || !isDirection(side)) return null;
  return { ...perimeter, fence: { side, until: tick + fenceTime } };
}

export function unlockBait(farm: Farm): Farm {
  const withPerimeter = introducePerimeter(farm, true);
  return { ...withPerimeter, perimeter: { ...withPerimeter.perimeter!, baitReady: true } };
}

export function armBait(perimeter: Perimeter | undefined, side: unknown, tick: number): Perimeter | null {
  if (!perimeter?.baitReady || !isDirection(side)) return null;
  return { ...perimeter, bait: { side, until: tick + baitTime } };
}

export function scanPerimeter(farm: Farm) {
  const perimeter = farm.perimeter;
  const intruder = perimeter?.intruder;
  return {
    detectado: Boolean(intruder), setor: intruder?.side ?? '', especie: intruder?.kind ?? '',
    passos: intruder ? intruder.arrivesAt - farm.tick : 0,
    bloqueios: perimeter?.blocked ?? 0, perdas: perimeter?.lost ?? 0,
    capturas: perimeter?.captured ?? 0, contaminacoes: perimeter?.contaminated ?? 0,
  };
}

export function advancePerimeter(farm: Farm, canHarvest: (plot: Plot | null) => boolean): Signal | null {
  if (!farm.perimeter) return null;
  const state = { ...farm.perimeter };
  farm.perimeter = state;
  if (state.fence && state.fence.until <= farm.tick) state.fence = null;
  if (state.bait && state.bait.until <= farm.tick) state.bait = null;
  const intruder = state.intruder;
  let signal: Signal | null = null;

  if (intruder && intruder.arrivesAt <= farm.tick) {
    const { side, kind } = intruder;
    const name = intruderNames[kind];
    if (state.bait?.side === side) {
      state.captured += 1;
      state.bait = null;
      signal = { kind: 'captura', side, tick: farm.tick, message: `${name} em observação na isca do setor ${side}.` };
    } else if (kind !== 'corvo' && state.fence?.side === side) {
      state.blocked += 1;
      signal = { kind: 'bloqueio', side, tick: farm.tick, message: `Cerca ${side}: a aproximação de ${name.toLowerCase()} foi bloqueada.` };
    } else {
      const [dx, dy] = moves[side];
      const route = fieldRoute(farm.size);
      let chosen = -1;
      let bestScore = -Infinity;
      route.forEach(([x, y], index) => {
        const score = x * dx + y * dy;
        const plot = farm.plots[index];
        const valid = kind === 'praga' ? plot && !plot.compromised : canHarvest(plot);
        if (score > bestScore && valid) {
          chosen = index;
          bestScore = score;
        }
      });
      const chosenPlot = farm.plots[chosen];
      if (kind === 'praga') {
        if (chosenPlot) {
          farm.plots[chosen] = { ...chosenPlot, compromised: true };
          state.contaminated += 1;
        }
        signal = { kind: 'contaminacao', side, tick: farm.tick, message: chosenPlot
          ? `A praga contaminou o canteiro ${chosen + 1}.` : 'A praga atravessou o perímetro sem encontrar um cultivo saudável.' };
      } else {
        if (chosenPlot) {
          farm.plots[chosen] = null;
          state.lost += 1;
        }
        signal = { kind: 'perda', side, tick: farm.tick, message: chosenPlot
          ? `${name} levou o cultivo do canteiro ${chosen + 1}.` : `${name} atravessou o perímetro sem encontrar cultivos maduros.` };
      }
    }
    state.intruder = null;
    state.nextWave = farm.tick + 6;
  } else if (!intruder && state.nextWave !== null && state.nextWave <= farm.tick) {
    const side = sectors[state.waves % sectors.length];
    const roster: readonly IntruderKind[] = state.baitReady ? species : farm.seedLab ? ['raposa', 'praga'] : ['raposa'];
    const kind = roster[state.waves % roster.length];
    state.intruder = { kind, side, arrivesAt: farm.tick + approachTime };
    state.waves += 1;
    signal = { kind: 'alerta', side, tick: farm.tick, message: `Sensor: ${intruderNames[kind]} no setor ${side}.` };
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
  const bait = value.bait && isDirection(value.bait.side) && count(value.bait.until) && value.bait.until > tick ? value.bait : null;
  const entry = value.intruder;
  const intruder = entry && isDirection(entry.side) && count(entry.arrivesAt) && entry.arrivesAt > tick
    ? { ...entry, kind: species.includes(entry.kind) ? entry.kind : 'raposa' as const } : null;
  return { fence, intruder, nextWave: count(value.nextWave) ? value.nextWave : null,
    waves: value.waves, blocked: value.blocked, lost: value.lost, signal: null,
    baitReady: value.baitReady === true, bait, captured: count(value.captured) ? value.captured : 0,
    contaminated: count(value.contaminated) ? value.contaminated : 0 };
}
