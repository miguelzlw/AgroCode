import { Graphics } from 'pixi.js';

export const worldSize = { width: 800, height: 460 };

function seeded(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function path(g: Graphics, points: number[], color: number, width: number, alpha = 1) {
  g.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  g.stroke({ width, color, alpha, cap: 'round', join: 'round' });
}

function tree(g: Graphics, x: number, y: number, s: number, light: boolean) {
  g.ellipse(x + 10 * s, y + 9 * s, 29 * s, 20 * s).fill({ color: 0x142e29, alpha: 0.48 });
  g.ellipse(x, y, 22 * s, 18 * s).fill(light ? 0x3e7356 : 0x254c42);
  g.circle(x - 9 * s, y - 5 * s, 13 * s).fill(light ? 0x5a9167 : 0x386456);
  g.circle(x + 4 * s, y - 9 * s, 16 * s).fill(light ? 0x61996c : 0x427562);
  g.circle(x + 13 * s, y + 1 * s, 12 * s).fill(light ? 0x4f855e : 0x346052);
  g.ellipse(x - 1 * s, y - 14 * s, 7 * s, 3 * s).fill({ color: 0xaccc83, alpha: 0.23 });
}

function fence(g: Graphics, x: number, y: number, count: number, vertical = false) {
  const dx = vertical ? 0 : 22;
  const dy = vertical ? 19 : 0;
  for (let i = 0; i < count; i++) {
    const px = x + i * dx;
    const py = y + i * dy;
    if (i < count - 1) {
      path(g, [px, py + 5, px + dx, py + dy + 5], 0x2a3829, 5, 0.7);
      path(g, [px, py + 1, px + dx, py + dy + 1], 0xac9266, 3);
    }
    g.roundRect(px - 2.5, py - 4, 5, 12, 1.5).fill(0x544934);
    g.roundRect(px - 2.5, py - 5, 4.5, 7, 1.5).fill(0xccaf7a);
  }
}

export function drawTerrain() {
  const g = new Graphics();
  const random = seeded(672);
  g.rect(0, 0, 800, 460).fill(0x3a6654);
  g.ellipse(318, 243, 405, 199).fill(0x4a775c);
  g.ellipse(306, 243, 352, 153).fill(0x517e5e);
  g.ellipse(343, 267, 266, 124).fill(0x598465);
  g.ellipse(524, 128, 338, 121).fill({ color: 0x88a977, alpha: 0.10 });
  g.moveTo(0, 348).bezierCurveTo(170, 286, 247, 414, 431, 391).bezierCurveTo(581, 374, 644, 424, 800, 351)
    .lineTo(800, 460).lineTo(0, 460).closePath().fill({ color: 0x254d42, alpha: 0.58 });

  for (let n = 0; n < 360; n++) {
    const x = random() * 800;
    const y = random() * 460;
    const r = 0.5 + random() * 2;
    g.ellipse(x, y, r * 1.35, r * 0.62).fill({ color: n % 3 ? 0xa6c183 : 0x263f30, alpha: 0.13 + random() * 0.24 });
  }

  // The bank and its current keep the field visually separate from the edge of the scene.
  g.moveTo(713, -20).bezierCurveTo(631, 87, 661, 147, 721, 212).bezierCurveTo(786, 277, 706, 344, 642, 480)
    .lineTo(835, 480).lineTo(835, -20).closePath().fill(0x254d46);
  g.moveTo(728, -20).bezierCurveTo(652, 81, 673, 142, 735, 209).bezierCurveTo(803, 280, 726, 348, 662, 480)
    .lineTo(835, 480).lineTo(835, -20).closePath().fill(0x326b66);
  g.moveTo(759, -20).bezierCurveTo(691, 82, 709, 137, 770, 206).bezierCurveTo(833, 278, 760, 354, 704, 480)
    .stroke({ color: 0x83ae95, alpha: 0.3, width: 1.3 });
  g.moveTo(749, -20).bezierCurveTo(682, 82, 699, 139, 757, 203).bezierCurveTo(824, 273, 751, 348, 694, 480)
    .stroke({ color: 0x74a196, alpha: 0.24, width: 1 });
  for (const [x, y] of [[729, 99], [750, 158], [780, 247], [753, 333], [724, 386]]) {
    path(g, [x, y, x + 12, y - 3, x + 17, y - 2], 0xa6c9a2, 1.1, 0.36);
  }
  path(g, [11, 309, 95, 309, 168, 266, 250, 266], 0x314f3b, 27, 0.43);
  path(g, [11, 306, 95, 306, 168, 263, 250, 263], 0x9f9b6a, 19, 0.68);
  path(g, [534, 215, 605, 215, 660, 249, 734, 249], 0x9f9b6a, 17, 0.53);
  for (let n = 0; n < 13; n++) {
    g.roundRect(692 + n * 8, 232, 7, 31, 1).fill(n % 3 ? 0x967f55 : 0xb19a68);
  }
  path(g, [689, 231, 797, 231], 0x594e3a, 3);
  path(g, [689, 264, 797, 264], 0x594e3a, 3);

  for (const [x, y, s] of [[34, 42, 1.15], [76, 52, 1], [37, 87, 0.87], [145, 45, 0.71], [102, 89, 0.72], [199, 65, 0.58], [58, 146, 0.92], [25, 185, 1], [62, 213, 0.8], [27, 371, 1.1], [62, 393, 0.95], [118, 418, 1.1], [151, 397, 0.65], [193, 431, 0.79], [559, 66, 0.77], [594, 54, 1.13], [635, 75, 0.96], [612, 106, 0.61], [584, 372, 0.65], [616, 399, 0.96], [559, 420, 1.0], [530, 439, 0.64], [600, 445, 0.83]]) {
    tree(g, x, y, s, x % 3 !== 0);
  }

  for (const [x, y] of [[155, 330], [91, 235], [212, 115], [571, 157], [624, 290], [546, 345], [219, 376], [471, 400], [133, 125], [595, 318]]) {
    g.ellipse(x + 3, y + 3, 9, 4).fill({ color: 0x223e35, alpha: 0.45 });
    g.poly([x - 7, y + 2, x - 4, y - 4, x + 4, y - 5, x + 8, y + 1, x + 3, y + 4]).fill(0x84988a);
    path(g, [x - 4, y - 2, x + 2, y - 4], 0xbbc5a2, 1, 0.65);
  }

  // A small supply shed and crates give the drone's workspace a human scale.
  g.roundRect(133, 153, 62, 54, 8).fill({ color: 0x20372d, alpha: 0.44 });
  g.roundRect(126, 147, 57, 53, 5).fill(0x7f6b52);
  g.roundRect(122, 140, 61, 47, 5).fill(0xb39370);
  g.roundRect(121, 138, 61, 24, 4).fill(0xd3ad80);
  path(g, [124, 162, 178, 162], 0x907154, 2);
  path(g, [135, 142, 135, 183], 0x8e735a, 1, 0.7);
  path(g, [171, 142, 171, 183], 0x8e735a, 1, 0.7);
  g.roundRect(142, 186, 18, 12, 2).fill(0x45483a);
  g.roundRect(194, 175, 15, 13, 2).fill(0xae8a52).stroke({ width: 1.4, color: 0x6b6146 });
  g.roundRect(191, 192, 12, 10, 1).fill(0xb89a60).stroke({ width: 1.4, color: 0x756248 });

  fence(g, 225, 87, 16);
  fence(g, 226, 105, 6, true);
  fence(g, 542, 105, 5, true);
  fence(g, 226, 285, 4, true);
  fence(g, 542, 269, 5, true);
  fence(g, 226, 366, 15);

  for (let n = 0; n < 70; n++) {
    const x = 36 + random() * 594;
    const y = 31 + random() * 399;
    if (x > 217 && x < 552 && y > 78 && y < 375) continue;
    path(g, [x - 2, y + 1, x - 4, y - 2, x - 2, y + 1, x, y - 3], 0xa5bf82, 0.9, 0.6);
    if (n % 4 === 0) g.circle(x + 3, y - 1, 1.45).fill(n % 8 ? 0xe0be70 : 0xdde1ac);
  }

  g.roundRect(273, 111, 266, 268, 20).fill({ color: 0x273c2c, alpha: 0.45 });
  g.roundRect(268, 101, 262, 263, 18).fill(0x789568).stroke({ width: 2, color: 0x8fa873 });
  for (let y = 0; y < 4; y++) {
    g.circle(400, 123 + y * 71, 1.7).fill({ color: 0xc4d09a, alpha: 0.72 });
  }
  for (let x = 0; x < 4; x++) {
    g.circle(293 + x * 71, 230, 1.7).fill({ color: 0xc4d09a, alpha: 0.72 });
  }
  return g;
}

export function drawSoil() {
  const g = new Graphics();
  const random = seeded(17);
  g.roundRect(-53, -49, 110, 110, 11).fill({ color: 0x39402a, alpha: 0.64 });
  g.roundRect(-55, -55, 110, 110, 11).fill(0xaf8d62);
  g.roundRect(-51, -51, 102, 102, 8).fill(0x78583e).stroke({ width: 1.2, color: 0x604a3a });
  for (const y of [-36, -18, 0, 18, 36]) {
    path(g, [-40, y + 2, -26, y, 28, y, 41, y + 2], 0x5b4738, 5, 0.64);
    path(g, [-39, y - 1, -25, y - 3, 28, y - 3, 39, y - 1], 0xa88157, 2.5, 0.66);
  }
  for (let n = 0; n < 70; n++) {
    const x = random() * 93 - 46.5;
    const y = random() * 91 - 45.5;
    g.ellipse(x, y, 0.7 + random(), 0.7).fill({ color: n % 2 ? 0xd7af73 : 0x483b31, alpha: 0.49 });
  }
  return g;
}

export function drawWheat(stage: number) {
  const g = new Graphics();
  const random = seeded(303);
  const rows = stage === 3 ? 4 : 3;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < 5; col++) {
      const x = (col - 2) * 16 + random() * 4 - 2;
      const y = (row - (rows - 1) / 2) * 19 + random() * 3 + 3;
      const h = stage === 3 ? 14 + random() * 5 : stage === 2 ? 10 : 5;
      const stem = stage === 3 ? 0xe7b05e : stage === 2 ? 0xa5bd69 : 0x9ad379;
      g.ellipse(x + 2, y + 1, 5, 2.2).fill({ color: 0x4d3c2c, alpha: 0.52 });
      path(g, [x, y, x - 1, y - h], stem, 1.7);
      path(g, [x, y - 3, x + 3, y - 7], stem, 1.5);
      if (stage === 3) {
        for (let j = 0; j < 3; j++) {
          g.ellipse(x - 2.8, y - h + j * 3, 2.7, 1.45).fill(0xe5aa56);
          g.ellipse(x + 1.8, y - h + j * 3 - 1.6, 2.4, 1.45).fill(0xffd78b);
        }
      } else {
        g.ellipse(x - 3, y - h + 1, 3.2, 1.7).fill(0x81a856);
        g.ellipse(x + 1.4, y - h - 0.5, 2.7, 1.5).fill(0xb5cf6f);
      }
    }
  }
  return g;
}

export function drawBeans(stage: number) {
  const g = new Graphics();
  for (const y of [-24, 0, 24]) {
    for (const x of [-30, -10, 10, 30]) {
      const height = 4 + stage * 3;
      g.ellipse(x + 2, y + 3, 6 + stage, 2.5).fill({ color: 0x473b2a, alpha: 0.5 });
      path(g, [x, y + 2, x + 1, y - height], 0xb6ca77, 1.6);
      g.ellipse(x - stage, y - height + 3, stage * 1.7, stage + 1).fill(0x72ad79);
      g.ellipse(x + stage + 2, y - height + 1, stage * 1.6, stage + 1).fill(0x9bc986);
      if (stage === 3) {
        g.roundRect(x + 1, y - 8, 2.7, 10, 1.3).fill(0xc7df97);
        g.roundRect(x - 4, y - 7, 2.5, 8, 1.1).fill(0xa9cf86);
      }
    }
  }
  return g;
}

export function drawCompromisedCrop() {
  const g = new Graphics();
  g.roundRect(-47, -47, 94, 94, 9).fill({ color: 0x65415d, alpha: 0.52 });
  for (const y of [-26, 0, 26]) {
    for (const x of [-31, -11, 11, 31]) {
      g.ellipse(x + 2, y + 3, 5.5, 3).fill(0x493343);
      path(g, [x, y + 3, x - 2, y - 4, x + 1, y - 8], 0xa384ae, 1.8);
      g.ellipse(x - 4, y - 5, 3.2, 1.8).fill(0xd388cb);
      g.ellipse(x + 3, y - 8, 2.8, 1.7).fill(0xe5b9e2);
    }
  }
  g.roundRect(-46, -46, 92, 92, 8).stroke({ width: 1.2, color: 0xd2a7df, alpha: 0.8 });
  return g;
}

export function drawSunflowers(stage: number) {
  const graphic = new Graphics();
  for (const y of [-27, 0, 27]) {
    for (const x of [-28, 0, 28]) {
      graphic.ellipse(x + 2, y + 7, 7, 3).fill({ color: 0x49372b, alpha: 0.42 });
      graphic.moveTo(x, y + 5).lineTo(x, y - stage * 3).stroke({ width: 2, color: 0x67854f });
      graphic.ellipse(x - 3, y + 1, 4, 2).fill(0x8bad64);
      graphic.ellipse(x + 3, y + 2, 4, 2).fill(0x6a9659);
      if (stage >= 2) {
        const radius = stage === 3 ? 5.4 : 3.1;
        graphic.circle(x, y - stage * 3, radius + 1.3).fill(0xf4bc54);
        graphic.circle(x, y - stage * 3, radius - 0.55).fill(stage === 3 ? 0x583b27 : 0xd79b42);
      }
    }
  }
  return graphic;
}

export function drawDrone() {
  const drone = new Graphics();
  for (const [x, y] of [[-24, -17], [24, -17], [-24, 17], [24, 17]]) {
    path(drone, [x * 0.42, y * 0.42, x, y], 0x263d38, 6);
    drone.circle(x, y, 12).fill({ color: 0xadf595, alpha: 0.13 });
    drone.circle(x, y, 8.2).fill(0x243b38).stroke({ width: 1.6, color: 0xa4ceaa });
    drone.ellipse(x, y, 6.3, 2.7).fill(0xa8fabc);
    drone.circle(x, y, 1.7).fill(0xe5fada);
  }
  drone.roundRect(-17, -20, 34, 39, 10).fill(0x28433c).stroke({ width: 2, color: 0x152c29 });
  drone.roundRect(-15, -21, 30, 35, 9).fill(0xdeedcc).stroke({ width: 1.2, color: 0x8dae93 });
  drone.roundRect(-9, -15, 18, 13, 4).fill(0x263f3a);
  drone.roundRect(-5, -11, 10, 4, 2).fill(0xacf6a2);
  drone.roundRect(-7, 4, 14, 4, 2).fill(0x9db893);
  drone.circle(0, 16, 2.1).fill(0xe8ab71);
  return drone;
}
