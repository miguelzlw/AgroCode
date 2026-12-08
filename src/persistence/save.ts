import { newFarm, type Farm } from '../game/simulation/farm';
import { firstProgram } from '../content/manual/pt-BR/lessons';

type Save = { farm: Farm; unlocked: boolean; code: string };
const key = 'horta-de-sinal.v1';

export function loadSave(): Save {
  try {
    const save = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (save && typeof save.code === 'string' && typeof save.unlocked === 'boolean') {
      const farm = save.farm as Farm | undefined;
      if (farm && Array.isArray(farm.plots) && farm.plots.length === 4
        && farm.plots.every((plot) => plot === null || (Number.isSafeInteger(plot) && plot <= farm.tick))
        && [farm.position, farm.tick, farm.credits, farm.harvested].every((value) => Number.isSafeInteger(value) && value >= 0)
        && farm.position < 4) return save;
    }
  } catch {
    // The game is also playable when browser storage is unavailable.
  }
  return { farm: newFarm(), unlocked: false, code: firstProgram };
}

export function writeSave(save: Save) {
  try {
    localStorage.setItem(key, JSON.stringify(save));
  } catch {
    // Preserve the current in-memory session when storage is unavailable.
  }
}
