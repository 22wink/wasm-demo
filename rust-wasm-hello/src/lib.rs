// 引入 wasm-bindgen 宏，暴露函数给 JS 调用
use wasm_bindgen::prelude::*;
// 引入 web-sys 的 console 模块，实现浏览器打印
use web_sys::console;

// #[wasm_bindgen] 宏：将 Rust 函数暴露为 Wasm 可调用接口
#[wasm_bindgen]
pub fn hello_world() {
    // 方式1：通过 web-sys 调用浏览器 console.log（推荐，Wasm 环境无 stdout）
    console::log_1(&"Hello World from Rust Wasm!".into());

    // 方式2：若需兼容纯 Wasm 环境（无浏览器），可返回字符串让 JS 打印
    // 可选：返回字符串给 JS
    // "Hello World from Rust Wasm!"
}

// 可选：暴露一个返回字符串的函数，让 JS 灵活处理
#[wasm_bindgen]
pub fn get_hello() -> String {
    "Hello World (returned from Rust Wasm)".to_string()
}

// ---------- 示例：用 Rust/WASM 计算 n 以内素数个数 ----------

/// 朴素版埃氏筛：计算 [2, n] 区间内的素数个数
///
/// 注意：为避免内存过大，这里参数用 u32，前端可以限制最大 n（如 20_000_000）
#[wasm_bindgen]
pub fn count_primes_wasm(n: u32) -> u32 {
    let n = n as usize;
    if n < 2 {
        return 0;
    }

    let mut is_prime = vec![true; n + 1];
    is_prime[0] = false;
    is_prime[1] = false;

    let mut p = 2;
    while p * p <= n {
        if is_prime[p] {
            let mut multiple = p * p;
            while multiple <= n {
                is_prime[multiple] = false;
                multiple += p;
            }
        }
        p += 1;
    }

    is_prime.into_iter().filter(|&x| x).count() as u32
}