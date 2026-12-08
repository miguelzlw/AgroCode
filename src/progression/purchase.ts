import { repetition } from '../content/upgrades/tree';
import type { Farm } from '../game/simulation/farm';

export function buyRepetition(farm: Farm, unlocked: boolean): Farm | null {
  if (unlocked || farm.credits < repetition.price) return null;
  return { ...farm, credits: farm.credits - repetition.price };
}
