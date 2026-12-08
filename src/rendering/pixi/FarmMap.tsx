import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import type { Farm, FarmAction } from '../../game/simulation/farm';
import type { createFarmScene } from './scene';

export type MapControls = { animate(action: FarmAction, speed: number): Promise<void>; sync(farm: Farm): void };

export function FarmMap({ farm, ref }: { farm: Farm; ref: Ref<MapControls> }) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<Awaited<ReturnType<typeof createFarmScene>> | null>(null);
  const latest = useRef(farm);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useImperativeHandle(ref, () => ({
    animate(action, speed) {
      latest.current = action.state;
      return scene.current?.animate(action, speed) ?? new Promise((resolve) => setTimeout(resolve, 350 / speed));
    },
    sync(next) {
      latest.current = next;
      scene.current?.sync(next);
    },
  }), []);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let active = true;
    void import('./scene').then(({ createFarmScene }) => createFarmScene(element, latest.current)).then((created) => {
      if (active) {
        scene.current = created;
        created.sync(latest.current);
        setReady(true);
      } else {
        created.destroy();
      }
    }).catch((error) => {
      console.error('Falha ao desenhar a fazenda', error);
      if (active) setFailed(true);
    });
    return () => {
      active = false;
      scene.current?.destroy();
      scene.current = null;
    };
  }, []);

  return <div className="map-canvas" ref={host} role="img" data-ready={ready} aria-label={`Fazenda de ${farm.plots.length} canteiros. Drone no canteiro ${farm.position + 1}.`}>
    {failed && <div className="map-fallback">O mapa não pôde ser desenhado. Recarregue a página.</div>}
  </div>;
}
