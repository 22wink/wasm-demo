// 从 Rust 项目生成的 JS 入口中导入默认初始化函数和导出的 API
// 注意：这里的相对路径是相对于 web/main.js 的：
// 最新构建生成的是 rust_wasm_hello.js（对应 crate 名），其中包含 count_primes_wasm 等导出
import init, { hello_world, get_hello, count_primes_wasm } from '../rust-wasm-hello/static/rust_wasm_hello.js';
// 引入 Go WASM 运行时（wasm_exec.js），它会在全局挂载 Go 类
import '../go-wasm-hello/wasm_exec.js';

const btnConsole = document.getElementById('btn-console');
const btnString = document.getElementById('btn-string');
const output = document.getElementById('output').querySelector('.value');
const status = document.getElementById('status');
const spinner = document.getElementById('spinner');

// FPS HUD 元素
const fpsValue = document.getElementById('fps-value');

// 素数对比相关元素
const inputN = document.getElementById('prime-n');
const btnJsPrime = document.getElementById('btn-js-prime');
const btnWasmPrime = document.getElementById('btn-wasm-prime');
const btnJsWorkerPrime = document.getElementById('btn-js-worker-prime');
const btnWasmWorkerPrime = document.getElementById('btn-wasm-worker-prime');
const btnGoPrime = document.getElementById('btn-go-prime');
const btnGoWorkerPrime = document.getElementById('btn-go-worker-prime');
const btnCPrime = document.getElementById('btn-c-prime');
const btnCppPrime = document.getElementById('btn-cpp-prime');
const btnCWorkerPrime = document.getElementById('btn-c-worker-prime');
const btnCppWorkerPrime = document.getElementById('btn-cpp-worker-prime');
const btnPyPrime = document.getElementById('btn-py-prime');
const btnPyWorkerPrime = document.getElementById('btn-py-worker-prime');
const demoDot = document.getElementById('demo-dot');

// 耗时条形图元素
const barJsMain = document.getElementById('bar-js-main');
const barJsWorker = document.getElementById('bar-js-worker');
const barWasmMain = document.getElementById('bar-wasm-main');
const barWasmWorker = document.getElementById('bar-wasm-worker');
const barGoMain = document.getElementById('bar-go-main');
const barGoWorker = document.getElementById('bar-go-worker');
const barCMain = document.getElementById('bar-c-main');
const barCppMain = document.getElementById('bar-cpp-main');
const barCWorker = document.getElementById('bar-c-worker');
const barCppWorker = document.getElementById('bar-cpp-worker');
const textJsMain = document.getElementById('text-js-main');
const textJsWorker = document.getElementById('text-js-worker');
const textWasmMain = document.getElementById('text-wasm-main');
const textWasmWorker = document.getElementById('text-wasm-worker');
const textGoMain = document.getElementById('text-go-main');
const textGoWorker = document.getElementById('text-go-worker');
const textCMain = document.getElementById('text-c-main');
const textCppMain = document.getElementById('text-cpp-main');
const textCWorker = document.getElementById('text-c-worker');
const textCppWorker = document.getElementById('text-cpp-worker');
const barPyMain = document.getElementById('bar-py-main');
const barPyWorker = document.getElementById('bar-py-worker');
const textPyMain = document.getElementById('text-py-main');
const textPyWorker = document.getElementById('text-py-worker');

// Web Worker（用于在后台线程中执行 JS 素数计算）
let primeWorker = null;
if (window.Worker) {
  primeWorker = new Worker('./prime-worker.js', { type: 'module' });
}

// Web Worker + WASM：在 Worker 线程里加载 Rust WASM 计算素数
let wasmPrimeWorker = null;
if (window.Worker) {
  wasmPrimeWorker = new Worker('./wasm-prime-worker.js', { type: 'module' });
}

// Go WASM + Web Worker：在 Worker 线程里加载 Go WASM 并调用 goCountPrimes
let goPrimeWorker = null;
if (window.Worker) {
  // 注意：这里用的是经典 Worker（非 module），以便在 Worker 内使用 importScripts 引入 wasm_exec.js
  goPrimeWorker = new Worker('./go-wasm-worker.js');
}

// C / C++ WASM（emcc / em++ 输出的 ES Module）
let cModuleFactory = null;
let cModule = null;
let cCountPrimes = null;
let cppModuleFactory = null;
let cppModule = null;
let cppCountPrimes = null;
let cPrimeWorker = null;
let cppPrimeWorker = null;

async function ensureCWasm() {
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

async function ensureCppWasm() {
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

if (window.Worker) {
  cPrimeWorker = new Worker('./c-wasm-worker.js', { type: 'module' });
  cppPrimeWorker = new Worker('./cpp-wasm-worker.js', { type: 'module' });
}

// Python（Pyodide）：CPython 编译到 WASM，直接在浏览器运行 Python
// 优先使用本地 Pyodide，如果不存在则回退到 CDN
const LOCAL_PYODIDE_JS = '../python-wasm/pyodide/pyodide.js';
const LOCAL_PYODIDE_INDEX = '../python-wasm/pyodide/';
const CDN_PYODIDE_JS = 'https://cdn.jsdelivr.net/pyodide/v0.24.1/full/pyodide.js';
const CDN_PYODIDE_INDEX = 'https://cdn.jsdelivr.net/pyodide/v0.24.1/full/';

let pyodide = null;
let pyodideInitPromise = null;
let pyodideUseLocal = null; // null = 未检测, true = 本地, false = CDN

async function ensurePyodide() {
  if (pyodide) return pyodide;
  if (!pyodideInitPromise) {
    // 动态加载 Pyodide
    if (typeof loadPyodide === 'undefined') {
      // 尝试加载本地版本，失败则回退到 CDN
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = LOCAL_PYODIDE_JS;
        script.onload = () => {
          pyodideUseLocal = true;
          console.log('[Pyodide] 使用本地版本');
          resolve();
        };
        script.onerror = () => {
          // 本地版本不存在，尝试 CDN
          console.warn('[Pyodide] 本地版本未找到，使用 CDN');
          pyodideUseLocal = false;
          const cdnScript = document.createElement('script');
          cdnScript.src = CDN_PYODIDE_JS;
          cdnScript.onload = resolve;
          cdnScript.onerror = () => reject(new Error('Pyodide 加载失败（本地和 CDN 都失败）'));
          document.head.appendChild(cdnScript);
        };
        document.head.appendChild(script);
      });
    }
    const indexURL = pyodideUseLocal ? LOCAL_PYODIDE_INDEX : CDN_PYODIDE_INDEX;
    pyodideInitPromise = loadPyodide({ indexURL }).then((py) => {
      pyodide = py;
      return py;
    });
  }
  return pyodideInitPromise;
}

// Python Worker
let pyPrimeWorker = null;
if (window.Worker) {
  pyPrimeWorker = new Worker('./python-worker.js');
}

// Go WASM：在主线程中加载 go-wasm-hello/main.wasm，并通过全局 goCountPrimes 调用
let goRuntimeInitialized = false;
let goInitPromise = null;
let goInstance = null;

async function ensureGoWasm() {
  if (goRuntimeInitialized) return;
  if (!goInitPromise) {
    if (typeof Go === 'undefined') {
      throw new Error('未找到 Go 运行时（wasm_exec.js），请确认 go-wasm-hello/wasm_exec.js 已正确引入。');
    }
    const go = new Go();
    goInitPromise = WebAssembly.instantiateStreaming(
      fetch('../go-wasm-hello/main.wasm'),
      go.importObject
    ).then(({ instance }) => {
      goInstance = instance;
      goRuntimeInitialized = true;
      // 注意：go.run 返回的 Promise 只有在 Go 程序退出时才会 resolve，这里不等待它
      go.run(instance);
    });
  }
  await goInitPromise;
}

let wasmReady = false;

// 小球动画：持续左右移动，用来观察主线程是否被卡住
function startDemoDotLoop() {
  const strip = document.getElementById('demo-strip');
  const stripWidth = () => strip.clientWidth || 300;
  let x = 0;
  let v = 180; // px/s
  let last = performance.now();

  function loop(now) {
    const dt = (now - last) / 1000;
    last = now;
    x += v * dt;
    const max = stripWidth() - 22;
    if (x < 0) {
      x = 0;
      v = Math.abs(v);
    } else if (x > max) {
      x = max;
      v = -Math.abs(v);
    }
    demoDot.style.transform = `translateX(${x}px)`;
    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
}

// 更新耗时条形图
const timeState = {
  maxMs: 0,
};

function updateTiming(kind, ms) {
  const v = Math.max(0, Number(ms) || 0);
  timeState.maxMs = Math.max(timeState.maxMs, v, 1);
  const pct = Math.min(100, (v / timeState.maxMs) * 100);
  switch (kind) {
    case 'js-main':
      barJsMain.style.width = `${pct}%`;
      textJsMain.textContent = `${v.toFixed(1)} ms`;
      break;
    case 'js-worker':
      barJsWorker.style.width = `${pct}%`;
      textJsWorker.textContent = `${v.toFixed(1)} ms`;
      break;
    case 'wasm-main':
      barWasmMain.style.width = `${pct}%`;
      textWasmMain.textContent = `${v.toFixed(1)} ms`;
      break;
    case 'wasm-worker':
      barWasmWorker.style.width = `${pct}%`;
      textWasmWorker.textContent = `${v.toFixed(1)} ms`;
      break;
    case 'go-main':
      barGoMain.style.width = `${pct}%`;
      textGoMain.textContent = `${v.toFixed(1)} ms`;
      break;
    case 'go-worker':
      barGoWorker.style.width = `${pct}%`;
      textGoWorker.textContent = `${v.toFixed(1)} ms`;
      break;
    case 'c-main':
      barCMain.style.width = `${pct}%`;
      textCMain.textContent = `${v.toFixed(1)} ms`;
      break;
    case 'cpp-main':
      barCppMain.style.width = `${pct}%`;
      textCppMain.textContent = `${v.toFixed(1)} ms`;
      break;
    case 'c-worker':
      barCWorker.style.width = `${pct}%`;
      textCWorker.textContent = `${v.toFixed(1)} ms`;
      break;
    case 'cpp-worker':
      barCppWorker.style.width = `${pct}%`;
      textCppWorker.textContent = `${v.toFixed(1)} ms`;
      break;
    case 'py-main':
      barPyMain.style.width = `${pct}%`;
      textPyMain.textContent = `${v.toFixed(1)} ms`;
      break;
    case 'py-worker':
      barPyWorker.style.width = `${pct}%`;
      textPyWorker.textContent = `${v.toFixed(1)} ms`;
      break;
  }
}

// 简单的 FPS 计算：每秒统计 requestAnimationFrame 次数
function startFpsLoop() {
  let lastTime = performance.now();
  let frames = 0;

  function loop(now) {
    frames++;
    const delta = now - lastTime;
    if (delta >= 1000) {
      const fps = Math.round((frames * 1000) / delta);
      fpsValue.textContent = String(fps);
      frames = 0;
      lastTime = now;
    }
    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
}

function showSpinner() {
  spinner.style.display = 'inline-block';
}

function hideSpinner() {
  spinner.style.display = 'none';
}

async function bootstrap() {
  try {
    status.textContent = '正在加载 Wasm...';
    // 不传参数时，wasm_hello.js 会自动按同目录下的 wasm_hello_bg.wasm 去加载
    await init();
    wasmReady = true;
    status.textContent = 'Wasm 已就绪 ✅';
    output.textContent = '可以点击上方按钮调用 Rust 函数，或在下方输入 n 做 JS vs WASM 对比。';
    console.log('[wasm-demo] 初始化完成');
    startFpsLoop();
    startDemoDotLoop();
  } catch (err) {
    console.error('Wasm 初始化失败:', err);
    status.textContent = 'Wasm 初始化失败，请打开控制台查看错误信息。';
    output.textContent = String(err);
  }
}

btnConsole.addEventListener('click', () => {
  if (!wasmReady) {
    status.textContent = 'Wasm 还没初始化完成，请稍等...';
    return;
  }
  // 该函数在 Rust 中通过 web-sys 的 console.log 打印
  hello_world();
  status.textContent = '已调用 hello_world()，请在浏览器控制台查看输出。';
});

btnString.addEventListener('click', () => {
  if (!wasmReady) {
    status.textContent = 'Wasm 还没初始化完成，请稍等...';
    return;
  }
  const text = get_hello();
  output.textContent = text;
  status.textContent = '已调用 get_hello()，结果显示在上方。';
});

// ----------- JS 版本的素数计数（与 Rust/WASM 逻辑尽量一致） -----------
function countPrimesJs(n) {
  n = Number(n);
  if (!Number.isFinite(n) || n < 2) return 0;
  n = Math.floor(n);

  const isPrime = new Array(n + 1).fill(true);
  isPrime[0] = false;
  isPrime[1] = false;

  for (let p = 2; p * p <= n; p++) {
    if (isPrime[p]) {
      for (let multiple = p * p; multiple <= n; multiple += p) {
        isPrime[multiple] = false;
      }
    }
  }
  let count = 0;
  for (let i = 2; i <= n; i++) {
    if (isPrime[i]) count++;
  }
  return count;
}

function parseInputN() {
  const raw = inputN.value.trim();
  let n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) {
    throw new Error('请输入一个正整数 n');
  }
  n = Math.floor(n);
  const MAX_N = 20_000_000;
  if (n > MAX_N) {
    throw new Error(`n 太大了（当前 ${n}），请不要超过 ${MAX_N}`);
  }
  return n;
}

btnJsPrime.addEventListener('click', () => {
  try {
    const n = parseInputN();
    status.textContent = `JS 正在计算 [2, ${n}] 内素数个数...`;
    showSpinner();
    const t0 = performance.now();
    const count = countPrimesJs(n);
    const t1 = performance.now();
    const dt = t1 - t0;
    output.textContent = `JS: [2, ${n}] 内共有 ${count} 个素数，耗时约 ${dt.toFixed(2)} ms`;
    status.textContent = 'JS 计算完成';
    updateTiming('js-main', dt);
    hideSpinner();
  } catch (err) {
    output.textContent = String(err.message || err);
    status.textContent = 'JS 计算失败';
    hideSpinner();
  }
});

btnWasmPrime.addEventListener('click', () => {
  if (!wasmReady) {
    status.textContent = 'Wasm 还没初始化完成，请稍等...';
    return;
  }
  try {
    const n = parseInputN();
    status.textContent = `WASM 正在计算 [2, ${n}] 内素数个数...`;
    showSpinner();
    const t0 = performance.now();
    const count = count_primes_wasm(n);
    const t1 = performance.now();
    const dt = t1 - t0;
    output.textContent = `WASM: [2, ${n}] 内共有 ${count} 个素数，耗时约 ${dt.toFixed(2)} ms`;
    status.textContent = 'WASM 计算完成';
    updateTiming('wasm-main', dt);
    hideSpinner();
  } catch (err) {
    output.textContent = String(err.message || err);
    status.textContent = 'WASM 计算失败';
    hideSpinner();
  }
});

// 使用 Web Worker 的 JS 计算版本：不会阻塞主线程，FPS 基本保持稳定
btnJsWorkerPrime.addEventListener('click', () => {
  if (!primeWorker) {
    status.textContent = '当前环境不支持 Web Worker。';
    return;
  }
  try {
    const n = parseInputN();
    status.textContent = `JS（Web Worker）正在计算 [2, ${n}] 内素数个数...`;
    showSpinner();
    const tStart = performance.now();

    const handleMessage = (event) => {
      const { ok, count, dt, error } = event.data;
      primeWorker.removeEventListener('message', handleMessage);
      hideSpinner();
      if (ok) {
        // dt 是 worker 内部测量的耗时；这里再附加一次端到端时间，方便观察
        const tEnd = performance.now();
        const dtEndToEnd = tEnd - tStart;
        output.textContent =
          `JS (Web Worker): [2, ${n}] 内共有 ${count} 个素数，` +
          `Worker 内部耗时约 ${dt} ms，端到端约 ${dtEndToEnd.toFixed(2)} ms`;
        status.textContent = 'JS（Web Worker）计算完成';
        updateTiming('js-worker', dtEndToEnd);
      } else {
        output.textContent = `Worker 计算失败：${error}`;
        status.textContent = 'JS（Web Worker）计算失败';
      }
    };

    primeWorker.addEventListener('message', handleMessage);
    primeWorker.postMessage({ n });
  } catch (err) {
    hideSpinner();
    output.textContent = String(err.message || err);
    status.textContent = 'JS（Web Worker）计算失败';
  }
});

// 使用 Web Worker + WASM 的计算版本：计算在 Worker + Rust WASM 中进行，主线程几乎不受影响
btnWasmWorkerPrime.addEventListener('click', () => {
  if (!wasmPrimeWorker) {
    status.textContent = '当前环境不支持 Web Worker。';
    return;
  }
  try {
    const n = parseInputN();
    status.textContent = `WASM（Web Worker）正在计算 [2, ${n}] 内素数个数...`;
    showSpinner();
    const tStart = performance.now();

    const handleMessage = (event) => {
      const { ok, count, dt, error } = event.data;
      wasmPrimeWorker.removeEventListener('message', handleMessage);
      hideSpinner();
      if (ok) {
        const tEnd = performance.now();
        const dtEndToEnd = tEnd - tStart;
        output.textContent =
          `WASM (Web Worker): [2, ${n}] 内共有 ${count} 个素数，` +
          `Worker 内部耗时约 ${dt} ms，端到端约 ${dtEndToEnd.toFixed(2)} ms`;
        status.textContent = 'WASM（Web Worker）计算完成';
        updateTiming('wasm-worker', dtEndToEnd);
      } else {
        output.textContent = `WASM Worker 计算失败：${error}`;
        status.textContent = 'WASM（Web Worker）计算失败';
      }
    };

    wasmPrimeWorker.addEventListener('message', handleMessage);
    wasmPrimeWorker.postMessage({ n });
  } catch (err) {
    hideSpinner();
    output.textContent = String(err.message || err);
    status.textContent = 'WASM（Web Worker）计算失败';
  }
});

// ---------- Go WASM：主线程版本 ----------
btnGoPrime.addEventListener('click', async () => {
  try {
    const n = parseInputN();
    status.textContent = `Go WASM（主线程）正在计算 [2, ${n}] 内素数个数...`;
    showSpinner();
    const tStart = performance.now();
    await ensureGoWasm();
    if (typeof window.goCountPrimes !== 'function') {
      throw new Error('window.goCountPrimes 未定义，请检查 Go main.go 中的导出。');
    }
    const res = window.goCountPrimes(n);
    const tEnd = performance.now();
    const dtEndToEnd = tEnd - tStart;
    output.textContent =
      `Go WASM: [2, ${n}] 内共有 ${res.count} 个素数，` +
      `Go 侧耗时约 ${res.ms.toFixed(2)} ms，端到端约 ${dtEndToEnd.toFixed(2)} ms`;
    status.textContent = 'Go WASM（主线程）计算完成';
    updateTiming('go-main', dtEndToEnd);
  } catch (err) {
    output.textContent = String(err.message || err);
    status.textContent = 'Go WASM（主线程）计算失败';
  } finally {
    hideSpinner();
  }
});

// ---------- Go WASM：Web Worker 版本 ----------
btnGoWorkerPrime.addEventListener('click', () => {
  if (!goPrimeWorker) {
    status.textContent = '当前环境不支持 Web Worker。';
    return;
  }
  try {
    const n = parseInputN();
    status.textContent = `Go WASM（Web Worker）正在计算 [2, ${n}] 内素数个数...`;
    showSpinner();
    const tStart = performance.now();

    const handleMessage = (event) => {
      const { ok, count, dt, dtEndToEnd, error } = event.data;
      goPrimeWorker.removeEventListener('message', handleMessage);
      hideSpinner();
      if (ok) {
        const endToEnd = dtEndToEnd ?? performance.now() - tStart;
        output.textContent =
          `Go WASM (Web Worker): [2, ${n}] 内共有 ${count} 个素数，` +
          `Go 侧耗时约 ${Number(dt).toFixed(2)} ms，端到端约 ${endToEnd.toFixed(2)} ms`;
        status.textContent = 'Go WASM（Web Worker）计算完成';
        updateTiming('go-worker', endToEnd);
      } else {
        output.textContent = `Go WASM Worker 计算失败：${error}`;
        status.textContent = 'Go WASM（Web Worker）计算失败';
      }
    };

    goPrimeWorker.addEventListener('message', handleMessage);
    goPrimeWorker.postMessage({ n });
  } catch (err) {
    hideSpinner();
    output.textContent = String(err.message || err);
    status.textContent = 'Go WASM（Web Worker）计算失败';
  }
});

// ---------- C WASM：主线程 ----------
btnCPrime.addEventListener('click', async () => {
  try {
    const n = parseInputN();
    status.textContent = `C WASM（主线程）正在计算 [2, ${n}] 内素数个数...`;
    showSpinner();
    const tStart = performance.now();
    const fn = await ensureCWasm();
    const count = fn(n);
    const tEnd = performance.now();
    const dt = tEnd - tStart;
    output.textContent = `C WASM: [2, ${n}] 内共有 ${count} 个素数，端到端约 ${dt.toFixed(2)} ms`;
    status.textContent = 'C WASM（主线程）计算完成';
    updateTiming('c-main', dt);
  } catch (err) {
    output.textContent = String(err.message || err);
    status.textContent = 'C WASM（主线程）计算失败';
  } finally {
    hideSpinner();
  }
});

// ---------- C++ WASM：主线程 ----------
btnCppPrime.addEventListener('click', async () => {
  try {
    const n = parseInputN();
    status.textContent = `C++ WASM（主线程）正在计算 [2, ${n}] 内素数个数...`;
    showSpinner();
    const tStart = performance.now();
    const fn = await ensureCppWasm();
    const count = fn(n);
    const tEnd = performance.now();
    const dt = tEnd - tStart;
    output.textContent = `C++ WASM: [2, ${n}] 内共有 ${count} 个素数，端到端约 ${dt.toFixed(2)} ms`;
    status.textContent = 'C++ WASM（主线程）计算完成';
    updateTiming('cpp-main', dt);
  } catch (err) {
    output.textContent = String(err.message || err);
    status.textContent = 'C++ WASM（主线程）计算失败';
  } finally {
    hideSpinner();
  }
});

// ---------- C WASM：Web Worker ----------
btnCWorkerPrime.addEventListener('click', () => {
  if (!cPrimeWorker) {
    status.textContent = '当前环境不支持 Web Worker。';
    return;
  }
  try {
    const n = parseInputN();
    status.textContent = `C WASM（Web Worker）正在计算 [2, ${n}] 内素数个数...`;
    showSpinner();
    const tStart = performance.now();

    const handleMessage = (event) => {
      const { ok, count, dtEndToEnd, error } = event.data;
      cPrimeWorker.removeEventListener('message', handleMessage);
      hideSpinner();
      if (ok) {
        const endToEnd = dtEndToEnd ?? performance.now() - tStart;
        output.textContent =
          `C WASM (Web Worker): [2, ${n}] 内共有 ${count} 个素数，` +
          `端到端约 ${endToEnd.toFixed(2)} ms`;
        status.textContent = 'C WASM（Web Worker）计算完成';
        updateTiming('c-worker', endToEnd);
      } else {
        output.textContent = `C WASM Worker 计算失败：${error}`;
        status.textContent = 'C WASM（Web Worker）计算失败';
      }
    };

    cPrimeWorker.addEventListener('message', handleMessage);
    cPrimeWorker.postMessage({ n });
  } catch (err) {
    hideSpinner();
    output.textContent = String(err.message || err);
    status.textContent = 'C WASM（Web Worker）计算失败';
  }
});

// ---------- C++ WASM：Web Worker ----------
btnCppWorkerPrime.addEventListener('click', () => {
  if (!cppPrimeWorker) {
    status.textContent = '当前环境不支持 Web Worker。';
    return;
  }
  try {
    const n = parseInputN();
    status.textContent = `C++ WASM（Web Worker）正在计算 [2, ${n}] 内素数个数...`;
    showSpinner();
    const tStart = performance.now();

    const handleMessage = (event) => {
      const { ok, count, dtEndToEnd, error } = event.data;
      cppPrimeWorker.removeEventListener('message', handleMessage);
      hideSpinner();
      if (ok) {
        const endToEnd = dtEndToEnd ?? performance.now() - tStart;
        output.textContent =
          `C++ WASM (Web Worker): [2, ${n}] 内共有 ${count} 个素数，` +
          `端到端约 ${endToEnd.toFixed(2)} ms`;
        status.textContent = 'C++ WASM（Web Worker）计算完成';
        updateTiming('cpp-worker', endToEnd);
      } else {
        output.textContent = `C++ WASM Worker 计算失败：${error}`;
        status.textContent = 'C++ WASM（Web Worker）计算失败';
      }
    };

    cppPrimeWorker.addEventListener('message', handleMessage);
    cppPrimeWorker.postMessage({ n });
  } catch (err) {
    hideSpinner();
    output.textContent = String(err.message || err);
    status.textContent = 'C++ WASM（Web Worker）计算失败';
  }
});

// ---------- Python（Pyodide）：主线程 ----------
btnPyPrime.addEventListener('click', async () => {
  try {
    const n = parseInputN();
    status.textContent = `Python（Pyodide）正在加载并计算 [2, ${n}] 内素数个数...`;
    showSpinner();
    const tStart = performance.now();
    const py = await ensurePyodide();
    // 定义 Python 版本的埃氏筛
    const pythonCode = `
def count_primes(n):
    if n < 2:
        return 0
    is_prime = [True] * (n + 1)
    is_prime[0] = is_prime[1] = False
    p = 2
    while p * p <= n:
        if is_prime[p]:
            for i in range(p * p, n + 1, p):
                is_prime[i] = False
        p += 1
    return sum(is_prime)

count_primes(${n})
`;
    const count = py.runPython(pythonCode);
    const tEnd = performance.now();
    const dt = tEnd - tStart;
    output.textContent = `Python (Pyodide): [2, ${n}] 内共有 ${count} 个素数，端到端约 ${dt.toFixed(2)} ms`;
    status.textContent = 'Python（Pyodide）计算完成';
    updateTiming('py-main', dt);
  } catch (err) {
    output.textContent = String(err.message || err);
    status.textContent = 'Python（Pyodide）计算失败';
  } finally {
    hideSpinner();
  }
});

// ---------- Python（Pyodide）：Web Worker ----------
btnPyWorkerPrime.addEventListener('click', () => {
  if (!pyPrimeWorker) {
    status.textContent = '当前环境不支持 Web Worker。';
    return;
  }
  try {
    const n = parseInputN();
    status.textContent = `Python（Web Worker）正在计算 [2, ${n}] 内素数个数...`;
    showSpinner();
    const tStart = performance.now();

    const handleMessage = (event) => {
      const { ok, count, dtEndToEnd, error } = event.data;
      pyPrimeWorker.removeEventListener('message', handleMessage);
      hideSpinner();
      if (ok) {
        const endToEnd = dtEndToEnd ?? performance.now() - tStart;
        output.textContent =
          `Python (Web Worker): [2, ${n}] 内共有 ${count} 个素数，` +
          `端到端约 ${endToEnd.toFixed(2)} ms`;
        status.textContent = 'Python（Web Worker）计算完成';
        updateTiming('py-worker', endToEnd);
      } else {
        output.textContent = `Python Worker 计算失败：${error}`;
        status.textContent = 'Python（Web Worker）计算失败';
      }
    };

    pyPrimeWorker.addEventListener('message', handleMessage);
    pyPrimeWorker.postMessage({ n });
  } catch (err) {
    hideSpinner();
    output.textContent = String(err.message || err);
    status.textContent = 'Python（Web Worker）计算失败';
  }
});

bootstrap();


