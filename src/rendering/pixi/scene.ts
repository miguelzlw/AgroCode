import { Application, Container, Graphics, Rectangle, Sprite, Text } from 'pixi.js';
import { fieldRoute, growStage, type Farm, type FarmAction } from '../../game/simulation/farm';
import { drawBeans, drawCompromisedCrop, drawDrone, drawSoil, drawTerrain, drawWheat, worldSize } from './art';
import { makePerimeterLayer } from './perimeter';

type Effect = { graphic: Graphics; x: number; y: number; vx: number; vy: number };
const colors = [0xf9d782, 0xffbd65, 0xe0f9a6, 0xffeb98];
const ease = (p: number) => p * p * (3 - 2 * p);
const actionArea = { width: 342, height: 322 };

export async function createFarmScene(host: HTMLDivElement, initialFarm: Farm) {
  const resolution = Math.min(devicePixelRatio || 1, 2);
  const plotScale = 2 / initialFarm.size;
  const plotPoints = fieldRoute(initialFarm.size).map(([x, y]) => ({
    x: 399.5 + (x - (initialFarm.size - 1) / 2) * 125 * plotScale,
    y: 229.5 + (y - (initialFarm.size - 1) / 2) * 125 * plotScale,
  }));
  const app = new Application();
  await app.init({
    preference: 'canvas', antialias: true, autoDensity: true, autoStart: false,
    resolution, backgroundAlpha: 0,
    width: actionArea.width, height: actionArea.height,
  });

  function makeStamp(graphic: Graphics) {
    const bounds = graphic.getLocalBounds();
    const texture = app.renderer.generateTexture({ target: graphic, resolution });
    const anchor = { x: -bounds.minX / texture.width, y: -bounds.minY / texture.height };
    graphic.destroy();
    return {
      texture,
      sprite() {
        const sprite = new Sprite(texture);
        sprite.anchor.set(anchor.x, anchor.y);
        return sprite;
      },
    };
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const world = new Container();
  const terrain = new Container();
  const farmland = new Container();
  const particles = new Container();
  const perimeter = makePerimeterLayer();
  const trail = new Container();
  const trailDots = Array.from({ length: 8 }, (_, index) => new Graphics()
    .circle(0, 0, 4 * (1 - (index + 1) / 10)).fill(0xb6f7a9));
  trail.addChild(...trailDots);
  const selection = new Graphics();
  const flyers = new Container();
  const droneStamp = makeStamp(drawDrone());
  const cropStamps = {
    trigo: [1, 2, 3].map((stage) => makeStamp(drawWheat(stage))),
    feijao: [1, 2, 3].map((stage) => makeStamp(drawBeans(stage))),
  };
  const compromisedStamp = makeStamp(drawCompromisedCrop());
  const drone = droneStamp.sprite();
  const shadow = new Graphics().ellipse(9, 15, 28, 15).fill({ color: 0x182c25, alpha: 0.45 });
  const plots = plotPoints.map((point, index) => {
    const cell = new Container();
    cell.position.set(point.x, point.y);
    cell.scale.set(plotScale);
    const crops = { trigo: cropStamps.trigo.map((stamp) => stamp.sprite()), feijao: cropStamps.feijao.map((stamp) => stamp.sprite()) };
    const compromised = compromisedStamp.sprite();
    const label = new Text({ text: `0${index + 1}`, style: { fill: 0xe4cfa6, fontSize: 8, fontFamily: 'monospace' } });
    const soil = drawSoil();
    soil.position.set(point.x, point.y);
    soil.scale.set(plotScale);
    label.position.set(point.x - 47 * plotScale, point.y - 47 * plotScale);
    label.scale.set(plotScale);
    terrain.addChild(soil, label);
    cell.addChild(...crops.trigo, ...crops.feijao, compromised);
    farmland.addChild(cell);
    return { crops, compromised };
  });
  selection.roundRect(-57, -57, 114, 114, 13).stroke({ color: 0xd5fbab, width: 2, alpha: 0.95 });
  selection.roundRect(-60, -60, 120, 120, 15).stroke({ color: 0xcbf396, width: 1, alpha: 0.37 });
  selection.scale.set(plotScale);
  flyers.scale.set(initialFarm.size === 4 ? 0.73 : 1);
  flyers.addChild(shadow, drone);
  terrain.addChildAt(drawTerrain(), 0);
  const terrainTexture = app.renderer.generateTexture({
    target: terrain, frame: new Rectangle(0, 0, worldSize.width, worldSize.height), resolution,
  });
  const backdrop = document.createElement('canvas');
  backdrop.width = worldSize.width * resolution;
  backdrop.height = worldSize.height * resolution;
  backdrop.getContext('2d')?.drawImage(terrainTexture.source.resource as CanvasImageSource,
    0, 0, backdrop.width, backdrop.height, 0, 0, backdrop.width, backdrop.height);
  terrainTexture.destroy(true);
  terrain.destroy({ children: true });
  host.append(backdrop, app.canvas);
  world.addChild(farmland, perimeter.layer, selection, trail, flyers, particles);
  app.stage.addChild(world);

  function resize() {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;
    const scale = Math.max(width / worldSize.width, height / worldSize.height);
    app.renderer.resize(Math.round(actionArea.width * scale), Math.round(actionArea.height * scale));
    backdrop.style.width = `${worldSize.width * scale}px`;
    backdrop.style.height = `${worldSize.height * scale}px`;
    world.scale.set(scale);
    world.position.set(app.screen.width / 2, app.screen.height / 2);
    world.pivot.set(worldSize.width / 2, worldSize.height / 2);
    app.render();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  let farm = initialFarm;
  let frameTime = 0;
  let transition: { action: FarmAction; start: Farm; elapsed: number; duration: number; resolve: () => void } | undefined;
  let effects: Effect[] = [];
  let gain: Text | undefined;
  let pulse: Graphics | undefined;

  function syncPlots(progress: number, start = farm) {
    plots.forEach(({ crops, compromised }, index) => {
      const previous = growStage(start.plots[index], start.tick);
      const current = growStage(farm.plots[index], farm.tick);
      const growing = current > previous && progress < 1 && !reducedMotion.matches;
      const show = growing && progress < 0.18 ? previous : current;
      const visiblePlot = growing && progress < 0.18 ? start.plots[index] : farm.plots[index];
      const variety = visiblePlot?.compromised ? undefined : visiblePlot?.crop;
      compromised.visible = Boolean(visiblePlot?.compromised);
      const t = Math.max(0, (progress - 0.18) / 0.82);
      const elastic = growing && show === current ? 1 - Math.exp(-5 * t) * Math.cos(t * 10) * 0.55 : 1;
      for (const [crop, sprites] of Object.entries(crops)) {
        sprites.forEach((plant, stage) => {
          plant.visible = crop === variety && stage + 1 === show;
          if (plant.visible) plant.scale.set(elastic);
        });
      }
    });
  }

  function clearEffects() {
    for (const { graphic } of effects) graphic.destroy();
    effects = [];
    gain?.destroy();
    pulse?.destroy();
    gain = undefined;
    pulse = undefined;
    trail.visible = false;
  }

  function finish() {
    const current = transition;
    transition = undefined;
    clearEffects();
    syncPlots(1);
    perimeter.draw(farm, farm, 1, reducedMotion.matches);
    const position = plotPoints[farm.position];
    flyers.position.set(position.x, position.y - 8);
    selection.position.set(position.x, position.y);
    drone.rotation = 0;
    drone.y = 0;
    app.stop();
    app.render();
    current?.resolve();
  }

  function animate(action: FarmAction, speed: number) {
    finish();
    const start = farm;
    farm = action.state;
    const { x, y } = plotPoints[farm.position];
    if (action.command !== 'mover' && action.success) {
      const harvest = action.command === 'colher';
      pulse = new Graphics().ellipse(0, 0, harvest ? 17 : 12, harvest ? 12 : 8)
        .stroke({ width: 2, color: harvest ? 0xffd27a : 0xcbfb9c });
      pulse.position.set(x, y);
      particles.addChild(pulse);
      if (harvest) {
        const count = reducedMotion.matches ? 0 : 16;
        effects = Array.from({ length: count }, (_, index) => {
          const angle = index * 2.39996;
          const force = 20 + (index % 6) * 5;
          const graphic = new Graphics().roundRect(-2, -2, 4, 4, 1).fill(colors[index % colors.length]);
          particles.addChild(graphic);
          return { graphic, x, y, vx: Math.cos(angle) * force, vy: Math.sin(angle) * force };
        });
        gain = new Text({ text: `+${farm.credits - start.credits}`, style: {
          fill: 0xffdc87, fontFamily: 'monospace', fontSize: 21, fontWeight: 'bold',
          stroke: { color: 0x45392a, width: 4, join: 'round' },
        } });
        gain.anchor.set(0.5);
        gain.position.set(x, y - 24);
        particles.addChild(gain);
      }
    }
    const duration = (action.command === 'mover' ? 470 : action.success ? 570 : 280) / speed;
    return new Promise<void>((resolve) => {
      transition = { action, start, elapsed: 0, duration: reducedMotion.matches ? Math.min(100, duration) : duration, resolve };
      app.start();
    });
  }

  app.ticker.add(({ deltaMS }) => {
    frameTime += deltaMS;
    const reduced = reducedMotion.matches;
    const bob = reduced ? 0 : Math.sin(frameTime / 230) * 1.6;
    if (!transition) return;
    transition.elapsed += deltaMS;
    const { action, start, elapsed, duration } = transition;
    const p = Math.min(elapsed / duration, 1);
    const destination = plotPoints[farm.position];
    const origin = plotPoints[start.position];
    const t = reduced ? 1 : ease(p);
    flyers.position.set(origin.x + (destination.x - origin.x) * t, origin.y - 8 + (destination.y - origin.y) * t);
    selection.position.set(destination.x, destination.y);
    selection.alpha = 0.75 + t * 0.25;
    drone.y = -bob + (action.command === 'mover' || reduced ? 0 : Math.sin(p * Math.PI) * 7);
    drone.rotation = reduced ? 0 : (destination.x !== origin.x ? Math.sign(destination.x - origin.x) * 0.19 : 0.10) * Math.sin(p * Math.PI * 2);
    if (action.command === 'mover' && !reduced) {
      trail.visible = true;
      trailDots.forEach((dot, index) => {
        const n = index + 1;
        const older = ease(Math.max(0, p - n * 0.028));
        dot.position.set(origin.x + (destination.x - origin.x) * older, origin.y - 5 + (destination.y - origin.y) * older);
        dot.alpha = Math.sin(p * Math.PI) * (1 - n / 9) * 0.62;
      });
    }
    syncPlots(p, start);
    perimeter.draw(farm, start, p, reduced);
    pulse?.scale.set(1 + p * 3);
    if (pulse) pulse.alpha = (1 - p) * 0.9;
    for (const { graphic, x, y, vx, vy } of effects) {
      graphic.position.set(x + vx * t, y + vy * t - 12 * Math.sin(p * Math.PI));
      graphic.alpha = 1 - p;
      graphic.rotation = p * vx * 0.11;
    }
    if (gain) {
      gain.y = destination.y - 37 - p * 24;
      gain.alpha = Math.min(1, (1 - p) * 2.4);
    }
    if (p >= 1) finish();
  });
  finish();

  return {
    animate,
    sync(next: Farm) {
      farm = next;
      finish();
    },
    destroy() {
      observer.disconnect();
      finish();
      app.destroy(true, { children: true });
      backdrop.remove();
      for (const stamp of [...cropStamps.trigo, ...cropStamps.feijao, droneStamp, compromisedStamp]) stamp.texture.destroy(true);
    },
  };
}
