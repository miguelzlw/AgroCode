const routes = {
  2: [[0, 0], [1, 0], [1, 1], [0, 1]],
  4: [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [2, 1], [1, 1], [1, 2],
    [2, 2], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1]],
} as const;

export type FieldSize = keyof typeof routes;
export const fieldRoute = (size: FieldSize) => routes[size];

export const moves = { norte: [0, -1], sul: [0, 1], leste: [1, 0], oeste: [-1, 0] } as const;
export type Direction = keyof typeof moves;

export function isDirection(name: unknown): name is Direction {
  return typeof name === 'string' && Object.hasOwn(moves, name);
}
