// C++ 版本：简单的埃氏筛，导出 count_primes
#include <vector>
#include <cstdint>

extern "C" int count_primes(int n) {
    if (n < 2) return 0;
    std::vector<bool> is_prime(n + 1, true);
    is_prime[0] = false;
    is_prime[1] = false;
    for (int p = 2; p * p <= n; ++p) {
        if (is_prime[p]) {
            for (int m = p * p; m <= n; m += p) {
                is_prime[m] = false;
            }
        }
    }
    int cnt = 0;
    for (int i = 2; i <= n; ++i) {
        if (is_prime[i]) cnt++;
    }
    return cnt;
}


