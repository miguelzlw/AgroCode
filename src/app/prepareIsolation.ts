export async function reloadWithIsolation(): Promise<boolean> {
  if (globalThis.crossOriginIsolated || !globalThis.isSecureContext || !('serviceWorker' in navigator)) return false;
  const key = 'horta-de-sinal.isolation-reload';
  const service = navigator.serviceWorker;
  const script = new URL('./isolation-worker.js', document.baseURI).href;

  try {
    if (sessionStorage.getItem(key)) return false;
    await service.register(script);
    const ready = await new Promise<boolean>((resolve) => {
      function finish(success: boolean) {
        clearTimeout(timeout);
        service.removeEventListener('controllerchange', check);
        resolve(success);
      }
      function check() {
        if (service.controller?.scriptURL === script) finish(true);
      }
      const timeout = window.setTimeout(() => finish(false), 8000);
      service.addEventListener('controllerchange', check);
      check();
    });
    if (!ready) return false;
    sessionStorage.setItem(key, '1');
    location.reload();
    return true;
  } catch {
    return false;
  }
}
