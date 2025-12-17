// Web Worker + WASM 版本的素数计数
// 在 Worker 线程中加载 wasm，并调用 Rust 提供的 count_primes_wasm

import init, { count_primes_wasm } from '../rust-wasm-hello/static/rust_wasm_hello.js';

let wasmReady = false;
let initPromise = null;

async function ensureWasm() {
  if (wasmReady) return;
  if (!initPromise) {
    initPromise = init().then(() => {
      wasmReady = true;
    });
  }
  await initPromise;
}

self.onmessage = async (event) => {
  const { n } = event.data;
  const t0 = performance.now();
  try {
    await ensureWasm();
    const count = count_primes_wasm(n);
    const t1 = performance.now();
    const dt = (t1 - t0).toFixed(2);
    self.postMessage({ ok: true, count, dt });
  } catch (err) {
    self.postMessage({
      ok: false,
      error: String(err && err.message ? err.message : err),
    });
  }
};


