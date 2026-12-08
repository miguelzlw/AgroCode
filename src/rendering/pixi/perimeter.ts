import { Container, Graphics } from 'pixi.js';
import type { Farm } from '../../game/simulation/farm';
import { moves, type Direction } from '../../game/simulation/field';

const center = { x: 400, y: 230 };
const points: Record<Direction, { x: number; y: number }> = {
  norte: { x: 400, y: 101 }, sul: { x: 400, y: 359 },
  oeste: { x: 266, y: 230 }, leste: { x: 534, y: 230 },
};
const sides = Object.keys(points) as Direction[];

function fenceArt(side: Direction) {
  const graphic = new Graphics();
  for (const [width, alpha] of [[13, 0.10], [7, 0.25], [3, 0.9], [1, 1]]) {
    graphic.moveTo(-124, 0).lineTo(124, 0).stroke({ width, alpha, color: width === 1 ? 0xdbfff9 : 0x57eee1, cap: 'round' });
  }
  for (const x of [-124, -62, 0, 62, 124]) {
    graphic.circle(x, 0, 5).fill({ color: 0x48e5d3, alpha: 0.22 });
    graphic.circle(x, 0, 2.3).fill(0xaffff7);
  }
  graphic.position.set(points[side].x, points[side].y);
  if (side === 'leste' || side === 'oeste') graphic.rotation = Math.PI / 2;
  return graphic;
}

function foxArt() {
  const fox = new Graphics();
  fox.ellipse(-1, 2, 17, 9).fill({ color: 0x281f21, alpha: 0.58 });
  fox.poly([-8, 1, -20, -9, -15, 4, -6, 7]).fill(0xcb623e).stroke({ width: 1.3, color: 0xffa672 });
  fox.poly([-20, -9, -13, -6, -15, -1]).fill(0xffd4a4);
  fox.ellipse(-3, 0, 11, 6.8).fill(0x9e432d).stroke({ width: 1.2, color: 0xf79261 });
  fox.poly([2, -4, 7, -11, 10, -5, 16, -8, 14, -1, 19, 3, 9, 6, 4, 4])
    .fill(0xe17a4c).stroke({ width: 1.4, color: 0xffb177, join: 'round' });
  fox.poly([10, 2, 19, 3, 10, 6]).fill(0xffd8a8);
  fox.circle(12, 0.5, 1.1).fill(0x30252c);
  fox.circle(18.5, 3, 1.2).fill(0x55312d);
  return fox;
}

export function makePerimeterLayer() {
  const layer = new Container();
  const fences = new Map(sides.map((side) => [side, fenceArt(side)]));
  const radar = new Graphics().circle(0, 0, 1).stroke({ width: 0.05, color: 0x81f8d7, alpha: 0.8 });
  const ping = new Graphics().circle(0, 0, 1).stroke({ width: 0.09, color: 0xffb170 });
  const fox = foxArt();
  const sparks = Array.from({ length: 9 }, () => new Graphics().roundRect(-1.7, -1, 3.4, 2, 0.65).fill(0xcafffb));
  radar.position.set(center.x, center.y);
  layer.addChild(radar, ...fences.values(), fox, ping, ...sparks);

  function draw(farm: Farm, previous = farm, progress = 1, reduced = false) {
    const perimeter = farm.perimeter;
    const before = previous.perimeter;
    layer.visible = Boolean(perimeter);
    if (!perimeter) return;
    const beat = reduced ? 0 : Math.sin(progress * Math.PI);
    for (const [side, line] of fences) {
      line.visible = perimeter.fence?.side === side;
      line.alpha = 0.78 + beat * 0.22;
    }
    radar.scale.set(35 + (reduced ? 0 : progress * 90));
    radar.alpha = 0.34 - (reduced ? 0 : progress * 0.22);

    const approaching = perimeter.intruder;
    const departing = !approaching && progress < 1 ? before?.intruder : null;
    const animal = approaching ?? departing;
    fox.visible = Boolean(animal);
    ping.visible = Boolean(approaching);
    if (animal) {
      const [dx, dy] = moves[animal.side];
      const edge = points[animal.side];
      const visualTick = previous.tick + (farm.tick - previous.tick) * progress;
      const gap = Math.min(22, Math.max(1, (animal.arrivesAt - visualTick) * 7));
      fox.position.set(edge.x + dx * gap, edge.y + dy * gap - (reduced ? 0 : beat * 2));
      fox.rotation = Math.atan2(-dy, -dx);
      fox.alpha = departing ? 1 - progress : 1;
      ping.position.copyFrom(fox.position);
      ping.scale.set(16 + (reduced ? 0 : progress * 10));
      ping.alpha = 0.56 - (reduced ? 0 : progress * 0.32);
    }

    const signal = perimeter.signal;
    const showSparks = !reduced && progress < 1 && signal?.kind === 'bloqueio' && signal.tick !== before?.signal?.tick;
    sparks.forEach((spark, index) => {
      spark.visible = Boolean(showSparks);
      if (!showSparks) return;
      const point = points[signal.side];
      const angle = index * 2.39996;
      const radius = progress * (10 + index * 2.8);
      spark.position.set(point.x + Math.cos(angle) * radius, point.y + Math.sin(angle) * radius);
      spark.rotation = angle;
      spark.alpha = 1 - progress;
    });
  }

  return { layer, draw };
}
