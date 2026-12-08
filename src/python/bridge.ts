import type { Farm, FarmAction } from '../game/simulation/farm';
import type { UpgradeId } from '../content/upgrades/tree';

export const permitCell = 0;
export const stopCell = 1;
export const stepModeCell = 2;
export const linePermitCell = 3;
export const controlCells = 4;
export type Speed = 1 | 2 | 5;

export type Request =
  | { type: 'init'; runtimeUrl: string }
  | { type: 'run'; id: number; source: string; farm: Farm; unlocked: UpgradeId[]; control: SharedArrayBuffer };

export type Response =
  | { type: 'ready' }
  | { type: 'unavailable'; message: string }
  | { type: 'line'; id: number; line: number }
  | { type: 'paused'; id: number; line: number }
  | { type: 'output'; id: number; message: string }
  | { type: 'action'; id: number; action: FarmAction }
  | { type: 'done'; id: number; status: 'finished' | 'stopped' | 'error'; message: string; line?: number };
