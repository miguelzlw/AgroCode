export const route = [[0, 0], [1, 0], [1, 1], [0, 1]] as const;
export const maturity = 3;
export const harvestValue = 2;

export type Command = 'mover' | 'plantar' | 'colher';
export type Farm = { position: number; tick: number; plots: (number | null)[]; credits: number; harvested: number };
export type FarmAction = {
  command: Command;
  state: Farm;
  line: number;
  success: boolean;
  message: string;
};

export function newFarm(): Farm {
  return { position: 0, tick: 0, plots: [null, -maturity, -maturity, null], credits: 0, harvested: 0 };
}

export function growStage(planting: number | null, tick: number) {
  return planting === null ? 0 : Math.min(maturity, 1 + tick - planting);
}

export function applyCommand(farm: Farm, command: Command, line: number): FarmAction {
  const state = { ...farm, plots: [...farm.plots] };
  const planting = farm.plots[farm.position];
  let success = true;
  let message: string;

  switch (command) {
    case 'mover':
      state.position = (farm.position + 1) % route.length;
      message = `Drone no canteiro ${state.position + 1}.`;
      break;
    case 'plantar':
      success = planting === null;
      if (success) state.plots[farm.position] = farm.tick + 1;
      message = success ? 'Trigo plantado.' : 'Este canteiro já está ocupado.';
      break;
    case 'colher':
      success = growStage(planting, farm.tick) === maturity;
      if (success) {
        state.plots[farm.position] = null;
        state.credits += harvestValue;
        state.harvested += 1;
      }
      message = success ? `Trigo colhido. +${harvestValue} créditos.` : planting === null ? 'O canteiro está vazio.' : 'O trigo ainda está crescendo.';
      break;
  }

  if (success) state.tick += 1;
  return { command, state, line, success, message };
}
