// Go WASM + Web Worker 版本：在 Worker 线程中加载 main.wasm，并调用 goCountPrimes

// 经典 Worker（非 module），使用 importScripts 引入 wasm_exec.js
importScripts('../go-wasm-hello/wasm_exec.js');

const go = new Go();
let readyPromise = null;

function ensureGoWasmInWorker() {
  if (!readyPromise) {
    readyPromise = WebAssembly.instantiateStreaming(
      fetch('../go-wasm-hello/main.wasm'),
      go.importObject
    ).then(({ instance }) => {
      // 与主线程类似，启动 Go 运行时；run 的 Promise 在程序退出前不会 resolve
      go.run(instance);
    });
  }
  return readyPromise;
}

self.onmessage = async (event) => {
  const { n } = event.data;
  const tStart = performance.now();
  try {
    await ensureGoWasmInWorker();
    if (typeof self.goCountPrimes !== 'function') {
      throw new Error('self.goCountPrimes 未定义，请检查 Go main.go 中的导出。');
    }
    const res = self.goCountPrimes(n);
    const tEnd = performance.now();
    const dtEndToEnd = tEnd - tStart;
    self.postMessage({
      ok: true,
      count: res.count,
      dt: res.ms,
      dtEndToEnd,
    });
  } catch (err) {
    self.postMessage({
      ok: false,
      error: String(err && err.message ? err.message : err),
    });
  }
};


