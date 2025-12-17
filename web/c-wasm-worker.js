// C WASM Web Worker：在 worker 中加载 C 模块（Emscripten MODULARIZE/ES6 输出）

let cModuleFactory = null;
let cModule = null;
let cCountPrimes = null;

async function ensureCWasmInWorker() {
  if (!cModuleFactory) {
    cModuleFactory = import('../c-wasm-hello/static/c_prime.js').catch((err) => {
      throw new Error('未找到 C WASM 模块，请先运行任务：Build C WASM (emcc)');
    });
  }
  const factory = await cModuleFactory;
  if (!cModule) {
    cModule = await factory.default();
    cCountPrimes = cModule.cwrap('count_primes', 'number', ['number']);
  }
  return cCountPrimes;
}

self.onmessage = async (event) => {
  const { n } = event.data;
  const tStart = performance.now();
  try {
    const fn = await ensureCWasmInWorker();
    const count = fn(n);
    const tEnd = performance.now();
    const dtEndToEnd = tEnd - tStart;
    self.postMessage({ ok: true, count, dtEndToEnd });
  } catch (err) {
    self.postMessage({ ok: false, error: String(err && err.message ? err.message : err) });
  }
};


