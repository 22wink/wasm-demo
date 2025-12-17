// C 版本：简单的埃氏筛，导出 count_primes
#include <stdint.h>
#include <stdlib.h>
#include <stdbool.h>

// 导出：int count_primes(int n);
int count_primes(int n) {
    if (n < 2) return 0;
    bool *is_prime = (bool *)malloc((size_t)(n + 1));
    if (!is_prime) return 0;
    for (int i = 0; i <= n; i++) is_prime[i] = true;
    is_prime[0] = false;
    is_prime[1] = false;
    for (int p = 2; p * p <= n; p++) {
        if (is_prime[p]) {
            for (int m = p * p; m <= n; m += p) {
                is_prime[m] = false;
            }
        }
    }
    int cnt = 0;
    for (int i = 2; i <= n; i++) {
        if (is_prime[i]) cnt++;
    }
    free(is_prime);
    return cnt;
}


