//go:build js && wasm
// +build js,wasm

// Go 版本的 WASM 示例：导出一个素数计数函数，用于和 Rust WASM / JS 做对比
package main

import (
	"syscall/js"
	"time"
)

// 与 Rust 版本类似的埃氏筛，返回 [2, n] 区间内素数个数
func countPrimes(n int) int {
	if n < 2 {
		return 0
	}
	isPrime := make([]bool, n+1)
	for i := 2; i <= n; i++ {
		isPrime[i] = true
	}
	for p := 2; p*p <= n; p++ {
		if isPrime[p] {
			for multiple := p * p; multiple <= n; multiple += p {
				isPrime[multiple] = false
			}
		}
	}
	cnt := 0
	for i := 2; i <= n; i++ {
		if isPrime[i] {
			cnt++
		}
	}
	return cnt
}

// goCountPrimes(n: number) => { count: number, ms: number }
func jsCountPrimes(this js.Value, args []js.Value) interface{} {
	if len(args) < 1 {
		return nil
	}
	n := args[0].Int()
	start := time.Now()
	count := countPrimes(n)
	elapsed := time.Since(start).Seconds() * 1000.0

	result := js.Global().Get("Object").New()
	result.Set("count", count)
	result.Set("ms", elapsed)
	return result
}

func main() {
	js.Global().Set("goCountPrimes", js.FuncOf(jsCountPrimes))
	// 阻塞，让 WASM 模块常驻
	select {}
}
