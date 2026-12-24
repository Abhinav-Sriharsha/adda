---
title: Big O in practice
area: DSA
status: verified
---
## Facts
- F1: A CPython list is a contiguous array of references, not a linked list, so reading a[i] costs the same for any index and any list size. [source](https://docs.python.org/3/faq/design.html)
- F2: Appending to a list is amortized O(1). A single append can cost O(n) when the storage is resized, but that cost is spread over many appends. [source](https://docs.python.org/3/builtins/time-complexity.html)
- F3: Appends stay cheap because a list that must grow reserves spare room, so the next few appends need no resize. [source](https://docs.python.org/3/faq/design.html)
- F4: Inserting or popping at the front of a list is O(n), because every later element has to shift by one slot. At the end, nothing shifts. [source](https://docs.python.org/3/builtins/time-complexity.html)
- F5: x in a list is O(n). x in a set or dict is O(1) on average. [source](https://docs.python.org/3/builtins/time-complexity.html)
- F6: Average O(1) for a dict assumes collisions are uncommon. If every key hashes to the same value, a lookup becomes O(n). [source](https://docs.python.org/3/builtins/time-complexity.html)
- F7: Python's list sort is O(n log n) in the worst case. Input that is already sorted, or exactly reversed, needs only O(n) comparisons. [source](https://docs.python.org/3/builtins/time-complexity.html)
- F8: Growth decides the winner. For a million items, n log2 n is about 20 million and n squared is a trillion (our arithmetic). Python's sort is in the first group. [source](https://docs.python.org/3/builtins/time-complexity.html)
## Common mistakes
- F9: Building a string by adding many pieces in a loop can take quadratic time in the total length, because each + builds a new string. [source](https://docs.python.org/3/builtins/time-complexity.html)
- F10: Using a list as a queue with pop(0) hides an O(n) shift in one short line. For adding and removing at both ends, the Python docs point to collections.deque. [source](https://docs.python.org/3/builtins/time-complexity.html)
- F11: Deleting most keys from a dict does not make looping over it cheap at once. Its table does not shrink on removal, so a scan can still cost its former size until a later insert triggers a resize. [source](https://docs.python.org/3/builtins/time-complexity.html)
## Interview angle
- F12: Asked for the cost of a dict lookup, say O(1) on average and O(n) in the worst case, then name the cause: many keys with the same hash. [source](https://docs.python.org/3/builtins/time-complexity.html)
- F13: Asked for the few largest of many items, a full sort is not the only option. heapq.nlargest makes one pass, holds only the items it needs, and typically does far fewer comparisons when that count is small relative to the input. [source](https://docs.python.org/3/howto/sorting.html)
- F14: len() is O(1) for lists, dicts, sets and strings, because the count is stored in the object. [source](https://docs.python.org/3/builtins/time-complexity.html)
