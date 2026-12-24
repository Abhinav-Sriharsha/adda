---
title: Caching
area: System design
status: verified
---
## Facts
- F1: Cache-aside: the app checks the cache first. On a miss it reads the database, stores the result in the cache and returns it. [source](https://www.hellointerview.com/learn/system-design/core-concepts/caching)
- F2: Write-through sends each write to the cache, which updates the database before the write is confirmed. Writes get slower in exchange for fresher reads, and the two can still disagree if one update fails. [source](https://www.hellointerview.com/learn/system-design/core-concepts/caching)
- F3: Write-behind confirms the write from the cache and updates the database later in batches. It is fast, but a cache crash can lose data that was not yet flushed. [source](https://www.hellointerview.com/learn/system-design/core-concepts/caching)
- F4: LRU evicts the item that has gone longest without being accessed. LFU evicts the item that is accessed least often. [source](https://www.hellointerview.com/learn/system-design/core-concepts/caching)
- F5: A TTL sets when a key expires. It is not an eviction policy on its own and is usually combined with LRU or LFU. [source](https://www.hellointerview.com/learn/system-design/core-concepts/caching)
- F6: A cache stampede happens when a popular key expires and many requests miss together, sending a burst of queries to the database. [source](https://www.hellointerview.com/learn/system-design/core-concepts/caching)
- F7: Request coalescing limits a stampede: one request rebuilds the entry while the others wait for it. [source](https://www.hellointerview.com/learn/system-design/core-concepts/caching)
- F8: An in-process cache answers in nanoseconds but is not shared between instances. An external cache is shared but adds a network hop of about 1 ms. [source](https://www.hellointerview.com/learn/system-design/core-concepts/caching/quick-reference)
## Common mistakes
- F9: A good overall hit rate can hide a hot key. One very popular key can still overload the single node that holds it. [source](https://www.hellointerview.com/learn/system-design/core-concepts/caching)
- F10: Cache warming before expiry helps prevent stampedes when keys expire by TTL. It does not prevent them when keys are invalidated by writes. [source](https://www.hellointerview.com/learn/system-design/core-concepts/caching)
- F11: An empty cache after a restart can send enough traffic to the database to overload it. [source](https://www.hellointerview.com/learn/system-design/core-concepts/caching/quick-reference)
- F12: Writes usually reach the database first, so there is a window in which the cache still serves the old value. [source](https://www.hellointerview.com/learn/system-design/core-concepts/caching)
## Interview angle
- F13: Do not open with a cache. Show the bottleneck first, such as a read-heavy workload or an expensive query, then put rough numbers on it. [source](https://www.hellointerview.com/learn/system-design/core-concepts/caching)
- F14: For stale data, a common answer is to delete the cache entry after the database update, or to use a short TTL if some staleness is acceptable. [source](https://www.hellointerview.com/learn/system-design/core-concepts/caching)
- F15: For a hot key, options include copying it to several nodes and spreading the reads, or keeping it in a local in-process cache. [source](https://www.hellointerview.com/learn/system-design/core-concepts/caching)
