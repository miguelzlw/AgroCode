import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, ChevronRight, CircleDot, Code2, Compass, Expand, GitBranch, Grid2X2, Pause, Play, Radar, Shield, Sprout, Square, StepForward, Terminal, Wheat } from 'lucide-react';
import { isHarvestable, type FarmAction } from '../game/simulation/farm';
import { intruderNames } from '../game/defense/perimeter';
import { progressionStage, totalStages, upgrades, type Upgrade, type UpgradeId } from '../content/upgrades/tree';
import { activeSlot, loadSave, selectSlot, writeSave } from '../persistence/save';
import { buyUpgrade, upgradeBlock } from '../progression/purchase';
import { advanceCampaign, awardBonuses, recordBonusAction, type BonusRun } from '../progression/campaign';
import type { Speed } from '../python/bridge';
import { usePython } from '../python/usePython';
import { FarmMap, type MapControls } from '../rendering/pixi/FarmMap';
import { Manual } from '../ui/manual/Manual';
import { MissionPanel } from '../ui/campaign/MissionPanel';
import { UpgradeTree } from '../ui/upgrades/UpgradeTree';

const speeds = [1, 2, 5] as const;
const CodeEditor = lazy(async () => ({ default: (await import('../ui/editor/CodeEditor')).CodeEditor }));
const quantity = (value: number, singular: string, plural: string) => `${value} ${value === 1 ? singular : plural}`;

export function App() {
  const [slot, setSlot] = useState(activeSlot);
  const [saved] = useState(() => loadSave(slot));
  const [farm, setFarm] = useState(saved.farm);
  const latestFarm = useRef(farm);
  const [unlocked, setUnlocked] = useState(saved.unlocked);
  const [code, setCode] = useState(saved.code);
  const [campaign, setCampaign] = useState(saved.campaign);
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [viewLarge, setViewLarge] = useState(false);
  const [lesson, setLesson] = useState<'basics' | UpgradeId>('basics');
  const map = useRef<MapControls | null>(null);
  const mapPanel = useRef<HTMLElement | null>(null);
  const output = useRef<HTMLDivElement>(null);
  const bonusRun = useRef<BonusRun | null>(null);
  const python = usePython(async (action: FarmAction, speed: Speed) => {
    latestFarm.current = action.state;
    setFarm(action.state);
    setCampaign((previous) => advanceCampaign(previous, action, unlocked));
    if (bonusRun.current) recordBonusAction(bonusRun.current, action);
    const motor = unlocked.includes('motor') && action.command === 'mover' ? 4 / 3 : 1;
    await map.current?.animate(action, speed * motor);
  }, () => {
    const completed = bonusRun.current;
    if (completed) setCampaign((previous) => awardBonuses(previous, completed));
  });
  const busy = python.activity !== 'idle';
  const paused = python.activity === 'paused';
  const debugging = python.activity === 'running';
  const debugLabel = debugging ? python.pauseRequested ? 'Aguardando pausa' : 'Pausar' : 'Passo';
  const readyCount = farm.plots.filter((plot) => isHarvestable(plot, farm.tick)).length;
  const plantedCount = farm.plots.filter((plot) => plot !== null).length;
  const compromisedCount = farm.plots.filter((plot) => plot?.compromised).length;
  const latestLog = python.logs.at(-1);
  const sourceLines = useMemo(() => code.split('\n'), [code]);
  const nextUpgrade = upgrades.find((upgrade) => upgrade.id !== 'motor' && !upgradeBlock(upgrade, unlocked, farm.credits, campaign));
  const stage = progressionStage(unlocked);
  const nextObjective = nextUpgrade ? `Melhoria disponível · ${nextUpgrade.name}` : 'Automatize a fazenda com Python.';

  useEffect(() => writeSave({ farm, unlocked, code, campaign }, slot), [farm, unlocked, code, campaign, slot]);
  useEffect(() => {
    if (consoleOpen && output.current) output.current.scrollTop = output.current.scrollHeight;
  }, [consoleOpen, python.logs]);

  const purchase = useCallback((upgrade: Upgrade) => {
    if (busy) return;
    const farm = latestFarm.current;
    const updated = buyUpgrade(upgrade, farm, unlocked, campaign);
    if (updated) {
      if (updated.farm.size === farm.size) map.current?.sync(updated.farm);
      latestFarm.current = updated.farm;
      setFarm(updated.farm);
      setUnlocked(updated.unlocked);
      setLesson(upgrade.id);
    }
  }, [busy, campaign, unlocked]);

  function switchFarm() {
    if (busy) return;
    writeSave({ farm: latestFarm.current, unlocked, code, campaign }, slot);
    const selected = slot === 'original' ? 'practice' : 'original';
    const next = loadSave(selected);
    selectSlot(selected);
    latestFarm.current = next.farm;
    bonusRun.current = null;
    setSlot(selected);
    setFarm(next.farm);
    setUnlocked(next.unlocked);
    setCampaign(next.campaign);
    setCode(next.code);
    setLesson('basics');
  }

  function run(step = false) {
    if (paused) {
      python.resume(step);
      return;
    }
    if (busy || python.runtime !== 'ready' || !code.trim()) return;
    bonusRun.current = { size: farm.size, start: farm.position, position: farm.position, moves: new Set(), steps: 0, cleanMoves: true, protections: 0, breaches: 0 };
    python.run(code, farm, unlocked, step);
    if (window.matchMedia('(max-width: 720px)').matches) mapPanel.current?.scrollIntoView({ block: 'start' });
  }

  return <>
    <header className="site-header">
      <div className="header-inner">
        <a className="brand" href="#oficina"><span className="brand-icon"><Sprout size={23} strokeWidth={2.35} /></span><span>Horta de Sinal</span></a>
        <nav className="nav-links" aria-label="Navegação da oficina">
          <a className="nav-current" href="#oficina"><Grid2X2 size={14} /> Oficina</a>
          <a href="#evolucao"><GitBranch size={15} /> Evolução</a>
          <a href="#manual"><BookOpen size={15} /> Manual</a>
        </nav>
        <div className="credits" aria-label={quantity(farm.credits, 'crédito', 'créditos')}><Wheat size={18} /><strong>{farm.credits}</strong><span>{farm.credits === 1 ? 'crédito' : 'créditos'}</span></div>
      </div>
    </header>

    <main id="oficina" className="workspace mx-auto">
      <div className="intro flex flex-wrap items-end justify-between gap-3">
        <div><h1>Área de cultivo</h1><p>{nextObjective}</p></div>
        <div className="stage-pill"><Sprout size={15} /> {stage > campaign.completed + 1 ? 'Tecnologia' : 'Etapa'} {stage} de {totalStages}</div>
      </div>

      <MissionPanel key={`${slot}-${campaign.completed}`} campaign={campaign} stage={stage} firstFlight={stage === 1 && farm.tick === 0}
        slot={slot} busy={busy} onSwitch={switchFarm} />

      <div className={`workspace-grid ${viewLarge ? 'expanded-field' : ''}`}>
        <section className="panel map-panel" ref={mapPanel} aria-labelledby="map-title">
          <div className="panel-header"><div className="pane-title"><Compass size={17} /><h2 id="map-title">Terreno</h2></div>
            <div className="panel-tools"><span className="meta"><Grid2X2 size={13} /> {farm.size} × {farm.size}</span><button className="icon-button" type="button" onClick={() => setViewLarge(!viewLarge)} aria-pressed={viewLarge} aria-label={viewLarge ? 'Restaurar tamanho do terreno' : 'Ampliar terreno'} title={viewLarge ? 'Restaurar tamanho' : 'Ampliar terreno'}><Expand size={16} /></button></div>
          </div>
          <div className="map-frame">
            <FarmMap key={`${slot}-${farm.size}`} farm={farm} ref={map} />
            <div className="drone-chip"><i /> <span>Drone ativo</span></div>
            {farm.perimeter && <div className={`defense-chip ${farm.perimeter.intruder ? 'has-intruder' : ''}`} aria-live="polite">
              <Radar size={14} />{farm.perimeter.intruder ? `${intruderNames[farm.perimeter.intruder.kind]} · setor ${farm.perimeter.intruder.side}`
                : farm.perimeter.bait ? `Isca · setor ${farm.perimeter.bait.side}` : farm.perimeter.fence ? `Cerca · setor ${farm.perimeter.fence.side}` : 'Perímetro monitorado'}
            </div>}
            <div className="plot-chip">Canteiro {String(farm.position + 1).padStart(2, '0')}</div>
          </div>
          {busy && <div className="mobile-execution">
            <span>{python.line === null ? 'Executando…' : `${paused ? 'Em pausa na linha' : 'Linha'} ${python.line}`} {python.line !== null && <code>{sourceLines[python.line - 1]?.trim()}</code>}</span>
            <div className="map-run-buttons">
              {paused && <>
                <button type="button" onClick={() => run(true)} aria-label="Passo no mapa"><StepForward size={14} /></button>
                <button type="button" onClick={() => run()} aria-label="Continuar no mapa"><Play size={13} /></button>
              </>}
              <button type="button" onClick={python.stop} disabled={python.activity === 'stopping'} aria-label="Parar execução no mapa"><Square size={12} /> Parar</button>
            </div>
          </div>}
          <div className="map-footer"><span><i className="legend-dot dot-empty" /> {quantity(farm.plots.length - plantedCount, 'vazio', 'vazios')}</span><span><i className="legend-dot dot-growing" /> {plantedCount - readyCount - compromisedCount} crescendo</span><span><i className="legend-dot dot-ready" /> {quantity(readyCount, 'maduro', 'maduros')}</span>
            {compromisedCount > 0 && <span><i className="legend-dot dot-compromised" /> {quantity(compromisedCount, 'contaminado', 'contaminados')}</span>}</div>
          {farm.perimeter && <div className="defense-footer"><span><Shield size={13} /> {quantity(farm.perimeter.blocked, 'bloqueio', 'bloqueios')}</span><span>{quantity(farm.perimeter.lost, 'colheita perdida', 'colheitas perdidas')}</span>
            {farm.perimeter.baitReady && <span>{quantity(farm.perimeter.captured, 'captura na isca', 'capturas na isca')}</span>}
            {farm.seedLab && <span>{quantity(farm.seedLab.quarantined, 'lote isolado', 'lotes isolados')}</span>}</div>}
        </section>

        <section className="panel editor-panel" id="editor" aria-labelledby="editor-title" onKeyDownCapture={(event) => {
          if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); run(); }
        }}>
          <div className="panel-header"><div className="pane-title"><Code2 size={18} /><h2 id="editor-title">Editor Python</h2></div>
            <span className={`runtime ${python.runtime}`}><i />{python.runtime === 'ready' ? 'Python pronto' : python.runtime === 'loading' ? 'Iniciando Python' : 'Python indisponível'}</span>
          </div>
          <div className="filebar"><span><Code2 size={14} /> fazenda.py</span>{python.line !== null && <span className="active-line-text">{paused ? 'Próxima linha' : 'Linha'} {python.line}</span>}</div>
          <div className="code-area"><Suspense fallback={<p className="editor-loading">Carregando editor…</p>}>
            <CodeEditor code={code} onChange={setCode} activeLine={python.line} errorLine={python.errorLine} busy={busy} paused={paused} />
          </Suspense></div>
          <div className="controls">
            <button className="run-button" type="button" onClick={() => run()} disabled={!paused && (busy || python.runtime !== 'ready' || !code.trim())} title="Ctrl + Enter"><Play size={15} fill="currentColor" /> {paused ? 'Continuar' : 'Executar'}</button>
            <button className="debug-button" type="button" aria-label={debugLabel} title={debugLabel}
              disabled={python.runtime !== 'ready' || python.activity === 'stopping' || python.pauseRequested || !code.trim()}
              onClick={() => debugging ? python.pause() : run(true)}>
              {debugging ? <Pause size={15} /> : <StepForward size={15} />}<span>{debugging ? 'Pausar' : 'Passo'}</span>
            </button>
            <button className="stop-button" type="button" onClick={python.stop} disabled={!busy || python.activity === 'stopping'}><Square size={13} /> Parar</button>
            <div className="speed-options" role="group" aria-label="Velocidade de execução">
              {speeds.map((speed) => <button key={speed} type="button" aria-pressed={python.speed === speed} onClick={() => python.changeSpeed(speed)}>{speed}×</button>)}
            </div>
          </div>
          <div className={`terminal ${consoleOpen ? 'terminal-open' : ''}`}>
            <button type="button" className="terminal-toggle" aria-expanded={consoleOpen} aria-controls="console-output" onClick={() => setConsoleOpen(!consoleOpen)}><Terminal size={14} /> Saída <ChevronRight size={13} /></button>
            <span className={`terminal-summary ${latestLog?.kind ?? ''}`} role="status" title={latestLog?.text}>{latestLog?.text ?? 'Aguardando execução.'}</span>
            <div className="console-output" id="console-output" hidden={!consoleOpen} ref={output}>
              {python.logs.length === 0 ? <p>Aguardando execução.</p> : python.logs.map((log) => <p className={log.kind} key={log.id}>{log.text}</p>)}
            </div>
          </div>
        </section>
      </div>

      <div className="workspace-grid guides-grid">
        <UpgradeTree unlocked={unlocked} credits={farm.credits} campaign={campaign} busy={busy} onBuy={purchase} onRead={setLesson} />
        <Manual unlocked={unlocked} selected={lesson} onSelect={setLesson} />
      </div>
      <footer className="site-footer"><span><CircleDot size={13} /> Progresso salvo neste navegador</span><span>Horta de Sinal · MIT</span></footer>
    </main>
  </>;
}
