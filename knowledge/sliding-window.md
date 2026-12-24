---
title: Sliding window
area: DSA
status: verified
---
## Facts
- F1: Slide, do not recompute: when the window moves, add what enters on the right and take away what leaves on the left. [source](https://takeuforward.org/blogs/data-structure-and-algorithm/sliding-window-and-two-pointers/template-mental-model)
- F2: The technique fits contiguous ranges where both edges only ever move forward. [source](https://takeuforward.org/blogs/data-structure-and-algorithm/sliding-window-and-two-pointers/template-mental-model)
- F3: With both ends included, a window from left to right holds right - left + 1 elements. [source](https://takeuforward.org/blogs/data-structure-and-algorithm/sliding-window-and-two-pointers/template-mental-model)
- F4: A nested shrink loop still gives O(N) total, because each element enters and leaves at most once. This assumes each state update takes constant time, at least on average. [source](https://takeuforward.org/blogs/data-structure-and-algorithm/sliding-window-and-two-pointers/template-mental-model)
- F5: Longest substring without repeats takes O(N) time with a map from each character to the index where it was last seen. [source](https://takeuforward.org/blogs/data-structure-and-algorithm/sliding-window-and-two-pointers/longest-substring-without-repeating-characters)
- F6: If the last seen index of the new character is at or after left, jump left to one past that index. [source](https://takeuforward.org/blogs/data-structure-and-algorithm/sliding-window-and-two-pointers/longest-substring-without-repeating-characters)
- F7: For the minimum of every fixed-size window, keep a deque in nondecreasing order. The front is the minimum, and all windows together take O(n). [source](https://cp-algorithms.com/data_structures/stack_queue_modification.html)
## Common mistakes
- F8: Trusting a stale last seen index breaks the window, because left must only move forward. If the index is smaller than left, that copy is already outside the window, so ignore it. [source](https://takeuforward.org/blogs/data-structure-and-algorithm/sliding-window-and-two-pointers/longest-substring-without-repeating-characters)
- F9: Sum-based windows that grow and shrink often rely on non-negative values. With negative numbers, growing can lower the sum and shrinking can raise it, so the pointers can skip a valid answer. [source](https://takeuforward.org/blogs/data-structure-and-algorithm/sliding-window-and-two-pointers/template-mental-model)
- F10: Shrinking with a single if can leave the window invalid, since one removal may not be enough. Minimum-window and counting problems need a while. [source](https://takeuforward.org/blogs/data-structure-and-algorithm/sliding-window-and-two-pointers/template-mental-model)
- F11: If the size of a frequency map is your distinct count, delete keys that reach zero or the count is wrong. [source](https://takeuforward.org/blogs/data-structure-and-algorithm/sliding-window-and-two-pointers/template-mental-model)
## Interview angle
- F12: Know when to record. For the longest window, record after shrinking has made it valid. For the smallest, record while it is still valid, before each shrink. [source](https://takeuforward.org/blogs/data-structure-and-algorithm/sliding-window-and-two-pointers/template-mental-model)
- F13: To count windows with exactly K distinct values, compute atMost(K) - atMost(K - 1). [source](https://takeuforward.org/blogs/data-structure-and-algorithm/sliding-window-and-two-pointers/template-mental-model)
- F14: Follow-up on negative numbers: a fixed-size window still works, because its movement does not depend on the sum. [source](https://takeuforward.org/blogs/data-structure-and-algorithm/sliding-window-and-two-pointers/template-mental-model)
