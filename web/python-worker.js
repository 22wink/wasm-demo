// Python (Pyodide) Web Worker
// 在 Worker 线程中加载 Pyodide 并执行 Python 计算

// 优先使用本地 Pyodide，如果不存在则回退到 CDN
const LOCAL_PYODIDE = '../python-wasm/pyodide/pyodide.js';
const CDN_PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.24.1/full/pyodide.js';

let pyodide = null;
let initPromise = null;
let useLocal = true;

// 尝试加载本地版本，失败则回退到 CDN
try {
  importScripts(LOCAL_PYODIDE);
} catch (e) {
  console.warn('[Python Worker] 本地 Pyodide 未找到，使用 CDN 版本');
  useLocal = false;
  importScripts(CDN_PYODIDE);
}

async function ensurePyodide() {
  if (pyodide) return pyodide;
  if (!initPromise) {
    const indexURL = useLocal
      ? '../python-wasm/pyodide/'
      : 'https://cdn.jsdelivr.net/pyodide/v0.24.1/full/';
    initPromise = loadPyodide({ indexURL }).then((py) => {
      pyodide = py;
      return py;
    });
  }
  return initPromise;
}

self.onmessage = async (event) => {
  const { n } = event.data;
  const tStart = performance.now();
  try {
    const py = await ensurePyodide();
    // Python 版本的埃氏筛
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
    const dtEndToEnd = tEnd - tStart;
    self.postMessage({
      ok: true,
      count,
      dtEndToEnd,
    });
  } catch (err) {
    self.postMessage({
      ok: false,
      error: String(err && err.message ? err.message : err),
    });
  }
};

