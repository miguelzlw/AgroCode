import type { loadPyodide } from 'pyodide';
import { applyCommand, type Command } from '../game/simulation/farm';
import { trackExecution } from '../progression/evidence';
import { linePermitCell, permitCell, stepModeCell, stopCell, type Request, type Response } from './bridge';
import runner from './runner.py?raw';

const worker = self as unknown as DedicatedWorkerGlobalScope;
const send = (message: Response) => worker.postMessage(message);
let python: Awaited<ReturnType<typeof loadPyodide>>;

worker.onmessage = async ({ data }: MessageEvent<Request>) => {
  if (data.type === 'init') {
    try {
      performance.mark('importing-pyodide');
      const module: { loadPyodide: typeof loadPyodide } = await import(/* @vite-ignore */ `${data.runtimeUrl}pyodide.mjs`);
      performance.mark('loading-pyodide');
      python = await module.loadPyodide({ indexURL: data.runtimeUrl });
      performance.mark('loading-runner');
      python.runPython(runner);
      performance.mark('python-ready');
      send({ type: 'ready' });
    } catch (error) {
      console.error('Falha ao iniciar Pyodide', error);
      send({ type: 'unavailable', message: 'O Python não iniciou. Recarregue a página para tentar novamente.' });
    }
    return;
  }

  const { id, source, unlocked } = data;
  const control = new Int32Array(data.control);
  const stopped = () => Atomics.load(control, stopCell) === 1;
  let farm = data.farm;
  const evidence = trackExecution();
  let lastTrace = 0;
  const scope = python.runPython("{'execute': execute}");
  const bindings = {
    source,
    unlocked: JSON.stringify(unlocked),
    command: (name: Command, line: number, context: string, argument?: string) => {
      if (stopped()) return false;
      const action = evidence.annotate(farm, applyCommand(farm, name, line, argument), context, argument);
      farm = action.state;
      Atomics.store(control, permitCell, 0);
      send({ type: 'action', id, action });
      while (!stopped() && Atomics.load(control, permitCell) === 0) {
        Atomics.wait(control, permitCell, 0, 120);
      }
      return action.success;
    },
    query: (name: string, argument?: string) => JSON.stringify(evidence.query(farm, name, argument)),
    on_line: (line: number) => {
      if (Atomics.load(control, stepModeCell) === 1 && Atomics.exchange(control, linePermitCell, 0) === 0) {
        send({ type: 'paused', id, line });
        while (!stopped() && Atomics.load(control, stepModeCell) === 1 && Atomics.exchange(control, linePermitCell, 0) === 0) {
          Atomics.wait(control, linePermitCell, 0, 120);
        }
      }
      if (stopped()) return;
      const now = performance.now();
      if (now - lastTrace < 40) return;
      lastTrace = now;
      send({ type: 'line', id, line });
    },
    on_output: (message: string) => send({ type: 'output', id, message }),
    stopped,
  };

  try {
    Object.entries(bindings).forEach(([name, value]) => scope.set(name, value));
    const result = python.runPython('execute(source, unlocked, command, query, on_line, on_output, stopped)', { globals: scope });
    send({ type: 'done', id, ...JSON.parse(result) });
  } catch (error) {
    console.error('Falha ao executar o script', error);
    send({ type: 'done', id, status: 'error', message: 'O Python encontrou um erro ao executar este programa.' });
  } finally {
    scope.destroy();
  }
};
