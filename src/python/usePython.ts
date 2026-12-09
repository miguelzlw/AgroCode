import { useEffect, useRef, useState } from 'react';
import type { Farm, FarmAction } from '../game/simulation/farm';
import type { UpgradeId } from '../content/upgrades/tree';
import { controlCells, linePermitCell, permitCell, stepModeCell, stopCell, type Request, type Response, type Speed } from './bridge';

type Runtime = 'loading' | 'ready' | 'unavailable';
type Activity = 'idle' | 'running' | 'paused' | 'stopping';
type Log = { text: string; kind: 'info' | 'good' | 'warn'; id: number };
type Session = { id: number; control: Int32Array; timeout?: number };

export function usePython(onAction: (action: FarmAction, speed: Speed) => Promise<void>, onComplete: () => void) {
  const [runtime, setRuntime] = useState<Runtime>('loading');
  const [activity, setActivity] = useState<Activity>('idle');
  const [pauseRequested, setPauseRequested] = useState(false);
  const [line, setLine] = useState<number | null>(null);
  const [errorLine, setErrorLine] = useState<number | null>(null);
  const [logs, setLogs] = useState<Log[]>([]);
  const [speed, setSpeed] = useState<Speed>(1);
  const [generation, setGeneration] = useState(0);
  const nextId = useRef(0);
  const logId = useRef(0);
  const worker = useRef<Worker | null>(null);
  const session = useRef<Session | null>(null);
  const currentSpeed = useRef(speed);
  const handleAction = useRef(onAction);
  const handleComplete = useRef(onComplete);
  handleAction.current = onAction;
  handleComplete.current = onComplete;

  function log(text: string, kind: Log['kind'] = 'info') {
    const id = ++logId.current;
    setLogs((previous) => [...previous.slice(-59), { text, kind, id }]);
  }

  useEffect(() => {
    let startupTimeout: number | undefined;
    const unavailable = (message: string) => {
      clearTimeout(startupTimeout);
      setRuntime('unavailable');
      setActivity('idle');
      setPauseRequested(false);
      setLine(null);
      if (session.current) clearTimeout(session.current.timeout);
      session.current = null;
      log(message, 'warn');
    };
    if (!globalThis.crossOriginIsolated || typeof SharedArrayBuffer === 'undefined') {
      unavailable('O Python precisa dos cabeçalhos COOP e COEP. Abra o jogo pelo servidor descrito no README.');
      return;
    }
    const instance = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.current = instance;
    startupTimeout = window.setTimeout(() => {
      instance.terminate();
      worker.current = null;
      unavailable('O Python demorou para iniciar. Recarregue a página para tentar novamente.');
    }, 50_000);
    instance.onerror = () => unavailable('A execução foi desconectada. Recarregue a página para iniciar o Python novamente.');
    instance.onmessage = async ({ data }: MessageEvent<Response>) => {
      if (data.type === 'ready') {
        clearTimeout(startupTimeout);
        setRuntime('ready');
        return;
      }
      if (data.type === 'unavailable') {
        unavailable(data.message);
        return;
      }
      const running = session.current;
      if (!running || running.id !== data.id) return;

      if (data.type === 'line') {
        if (Atomics.load(running.control, stopCell) === 0) setLine(data.line);
      } else if (data.type === 'paused') {
        if (Atomics.load(running.control, stopCell) === 1) return;
        setLine(data.line);
        setActivity('paused');
        setPauseRequested(false);
        log(`Próxima instrução na linha ${data.line}.`);
      } else if (data.type === 'output') {
        log(data.message);
      } else if (data.type === 'action') {
        setLine(data.action.line);
        const badSeed = data.action.command === 'plantar' && data.action.state.plots[data.action.state.position]?.compromised;
        log(data.action.message, data.action.success && !badSeed ? data.action.command === 'colher' ? 'good' : 'info' : 'warn');
        if (data.action.signal) log(data.action.signal.message, ['bloqueio', 'captura'].includes(data.action.signal.kind) ? 'good' : 'warn');
        try {
          await handleAction.current(data.action, currentSpeed.current);
        } finally {
          Atomics.store(running.control, permitCell, 1);
          Atomics.notify(running.control, permitCell);
        }
      } else {
        clearTimeout(running.timeout);
        session.current = null;
        setActivity('idle');
        setPauseRequested(false);
        setLine(null);
        setErrorLine(data.line ?? null);
        if (data.status === 'finished') handleComplete.current();
        const location = data.line ? `Linha ${data.line}. ` : '';
        log(location + data.message, data.status === 'finished' ? 'good' : data.status === 'error' ? 'warn' : 'info');
      }
    };
    instance.postMessage({ type: 'init', runtimeUrl: new URL('./pyodide/', document.baseURI).href } satisfies Request);
    return () => {
      clearTimeout(startupTimeout);
      instance.terminate();
      if (session.current) clearTimeout(session.current.timeout);
      session.current = null;
      worker.current = null;
    };
  }, [generation]);

  function run(source: string, farm: Farm, unlocked: UpgradeId[], step = false) {
    if (runtime !== 'ready' || !worker.current || session.current || !source.trim()) return;
    const control = new Int32Array(new SharedArrayBuffer(controlCells * Int32Array.BYTES_PER_ELEMENT));
    if (step) {
      Atomics.store(control, stepModeCell, 1);
      Atomics.store(control, linePermitCell, 1);
    }
    const id = ++nextId.current;
    session.current = { id, control };
    setActivity('running');
    setPauseRequested(step);
    setErrorLine(null);
    setLogs([]);
    log('Executando fazenda.py…');
    worker.current.postMessage({ type: 'run', id, source, farm, unlocked, control: control.buffer as SharedArrayBuffer } satisfies Request);
  }

  function pause() {
    const running = session.current;
    if (!running || activity !== 'running') return;
    Atomics.store(running.control, stepModeCell, 1);
    setPauseRequested(true);
  }

  function resume(step: boolean) {
    const running = session.current;
    if (!running || activity !== 'paused') return;
    Atomics.store(running.control, stepModeCell, step ? 1 : 0);
    if (step) Atomics.store(running.control, linePermitCell, 1);
    Atomics.notify(running.control, linePermitCell);
    setPauseRequested(step);
    setActivity('running');
  }

  function stop() {
    const running = session.current;
    if (!running || Atomics.exchange(running.control, stopCell, 1)) return;
    setActivity('stopping');
    setPauseRequested(false);
    Atomics.notify(running.control, permitCell);
    Atomics.notify(running.control, linePermitCell);
    running.timeout = window.setTimeout(() => {
      if (session.current !== running) return;
      setActivity('idle');
      setLine(null);
      setRuntime('loading');
      log('Execução interrompida. Reiniciando o Python.');
      setGeneration((value) => value + 1);
    }, 850);
  }

  return { runtime, activity, pauseRequested, line, errorLine, logs, speed, run, pause, resume, stop, changeSpeed(value: Speed) {
    currentSpeed.current = value;
    setSpeed(value);
  } };
}
