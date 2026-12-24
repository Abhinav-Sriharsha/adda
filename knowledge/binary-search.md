---
title: Binary search
area: DSA
status: verified
---
## Facts
- F1: Each step cuts the remaining range about in half, so searching n sorted items takes O(log n) steps. [source](https://cp-algorithms.com/num_methods/binary_search.html)
- F2: For about a million sorted items, binary search needs around 20 steps where a linear scan may need around a million. [source](https://cp-algorithms.com/num_methods/binary_search.html)
- F3: Lower bound is the first element greater than or equal to k. Upper bound is the first element strictly greater than k. [source](https://cp-algorithms.com/num_methods/binary_search.html)
- F4: Lower and upper bound together mark the block of elements equal to k. If k is missing, that block is empty. [source](https://cp-algorithms.com/num_methods/binary_search.html)
- F5: One clean setup starts with L = -1 and R = n, both outside the array, and loops while R - L > 1. Those two positions are never read. [source](https://cp-algorithms.com/num_methods/binary_search.html)
- F6: In that setup, moving R when k < A[M] and L otherwise ends with R at the upper bound and L at the last element that is at most k. [source](https://cp-algorithms.com/num_methods/binary_search.html)
- F7: Comparing k with an array element is only one case. Any yes or no test over the positions works if it flips at most once, from false to true. [source](https://cp-algorithms.com/num_methods/binary_search.html)
- F8: Binary search on the answer: if you can test whether the answer is at least some value, search over values instead of positions. [source](https://cp-algorithms.com/num_methods/binary_search.html)
## Common mistakes
- F9: Computing (L + R) / 2 can overflow a fixed-width integer when both are large. This bug sat in the JDK for about 9 years. [source](https://cp-algorithms.com/num_methods/binary_search.html)
- F10: L + (R - L) / 2 avoids that overflow when L and R are positive, but it can still overflow if L is negative. [source](https://cp-algorithms.com/num_methods/binary_search.html)
- F11: A lower bound is not proof that k exists. Check that the element found there equals k. [source](https://cp-algorithms.com/num_methods/binary_search.html)
## Interview angle
- F12: Name the invariant. In a flip search, whenever L or R sits inside the range, the test is false at L and true at R. The search stops when they are neighbors. [source](https://cp-algorithms.com/num_methods/binary_search.html)
- F13: Know the edges of a flip search. If the test is never true, L ends at n - 1. If it is always true, L ends at -1. [source](https://cp-algorithms.com/num_methods/binary_search.html)
- F14: Why the middle? It makes the larger of the two leftover pieces as small as possible, which gives the best worst case. [source](https://cp-algorithms.com/num_methods/binary_search.html)
