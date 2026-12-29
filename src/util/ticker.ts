export const startTicker = (onTick: () => void, intervalMs: number) => {
  const worker = new Worker(new URL("./ticker.worker.ts", import.meta.url), {
    type: "module",
  });
  worker.onmessage = onTick;
  worker.postMessage(intervalMs);

  return () => {
    worker.onmessage = null;
    worker.terminate();
  };
};
