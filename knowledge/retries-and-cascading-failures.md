---
title: Retries and cascading failures
area: System design
status: verified
---
## Facts
- F1: A cascading failure feeds itself: one part fails, which makes it more likely that other parts fail too. [source](https://sre.google/sre-book/addressing-cascading-failures/)
- F2: Losing one cluster can sink another. Its traffic moves over, and the survivor can end up serving less than it did before the extra load. [source](https://sre.google/sre-book/addressing-cascading-failures/)
- F3: Naive retries snowball. In the SRE book example, a backend that rejects 100 requests a second gets those back as extra load, and the retry volume keeps growing. [source](https://sre.google/sre-book/addressing-cascading-failures/)
- F4: Retries multiply across layers. If three layers each make up to 4 attempts, one user action can become 64 attempts on the database. [source](https://sre.google/sre-book/addressing-cascading-failures/)
- F5: Retries should use exponential backoff with randomness. Without the randomness, retries can line up and hit the server in waves. [source](https://sre.google/sre-book/addressing-cascading-failures/)
- F6: A retry budget caps retries for a whole process. In the book example it is 60 a minute, and once it is spent the request simply fails. [source](https://sre.google/sre-book/addressing-cascading-failures/)
- F7: Deadline propagation passes one absolute deadline down the call chain. Start with 30 seconds, spend 7, and the next call has 23 left. [source](https://sre.google/sre-book/addressing-cascading-failures/)
- F8: Load shedding means turning away some work as a server nears overload, for example by returning HTTP 503 when too many requests are in flight. [source](https://sre.google/sre-book/addressing-cascading-failures/)
## Common mistakes
- F9: Retrying a permanent error or a malformed request is pointless, because it will never succeed. [source](https://sre.google/sre-book/addressing-cascading-failures/)
- F10: A long queue hides overload as latency. If work takes 100 ms and the full queue is 10 times the thread count, a request takes about 1.1 seconds. [source](https://sre.google/sre-book/addressing-cascading-failures/)
- F11: With no deadline, or a very high one, a short problem that ended long ago can keep using up server resources until a restart. [source](https://sre.google/sre-book/addressing-cascading-failures/)
- F12: Sending full traffic to servers with empty caches can overload them if they were not provisioned for it. Ramp the load up slowly while the caches warm. [source](https://sre.google/sre-book/addressing-cascading-failures/)
## Interview angle
- F13: Asked where retries belong, do not say everywhere. Pick the level that needs them and avoid retrying at several layers. [source](https://sre.google/sre-book/addressing-cascading-failures/)
- F14: Asked how to recover when servers keep crashing and nothing milder works, fix the trigger, cut traffic hard, let most servers become healthy, then ramp up gradually. Cutting traffic hurts users, so it is a last resort. [source](https://sre.google/sre-book/addressing-cascading-failures/)
- F15: Restoring the old traffic level may not be enough. A service that broke at 11,000 QPS may need to drop to about 1,000 if only 10% of its servers are healthy. [source](https://sre.google/sre-book/addressing-cascading-failures/)
