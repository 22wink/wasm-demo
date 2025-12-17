// Web Worker：在 Worker 线程中使用 JS 实现素数计数，避免阻塞主线程

// 与 main.js 中的 countPrimesJs 保持相同算法（埃氏筛）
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

self.onmessage = (event) => {
  const { n } = event.data;
  const t0 = performance.now();
  try {
    const count = countPrimesJs(n);
    const t1 = performance.now();
    const dt = (t1 - t0).toFixed(2);
    self.postMessage({ ok: true, count, dt });
  } catch (err) {
    self.postMessage({ ok: false, error: String(err && err.message ? err.message : err) });
  }
};


