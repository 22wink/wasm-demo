// C++ WASM Web Worker：在 worker 中加载 C++ 模块（Emscripten MODULARIZE/ES6 输出）

let cppModuleFactory = null;
let cppModule = null;
let cppCountPrimes = null;

async function ensureCppWasmInWorker() {
  if (!cppModuleFactory) {
    cppModuleFactory = import('../cpp-wasm-hello/static/cpp_prime.js').catch((err) => {
      throw new Error('未找到 C++ WASM 模块，请先运行任务：Build C++ WASM (em++)');
    });
  }
  const factory = await cppModuleFactory;
  if (!cppModule) {
    cppModule = await factory.default();
    cppCountPrimes = cppModule.cwrap('count_primes', 'number', ['number']);
  }
  return cppCountPrimes;
}

self.onmessage = async (event) => {
  const { n } = event.data;
  const tStart = performance.now();
  try {
    const fn = await ensureCppWasmInWorker();
    const count = fn(n);
    const tEnd = performance.now();
    const dtEndToEnd = tEnd - tStart;
    self.postMessage({ ok: true, count, dtEndToEnd });
  } catch (err) {
    self.postMessage({ ok: false, error: String(err && err.message ? err.message : err) });
  }
};


