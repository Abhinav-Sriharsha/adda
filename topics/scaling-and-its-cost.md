---
title: Scaling and its cost
area: System design
status: draft
---
## Facts
- F1: Vertical scaling means a bigger machine. Horizontal scaling means more machines. [source](https://github.com/donnemartin/system-design-primer)
- F2: A bigger machine works for a while, but any single machine eventually reaches its ceiling. [source](https://www.hellointerview.com/learn/system-design/core-concepts/sharding)
- F3: Horizontal scaling wants stateless servers. Session data has to move out of each server into a shared store. [source](https://github.com/donnemartin/system-design-primer)
- F4: A load balancer keeps requests away from unhealthy servers and spreads work so that no single server is overloaded. [source](https://github.com/donnemartin/system-design-primer)
- F5: Layer 4 load balancing routes by addresses and ports. Layer 7 reads the request, so it can route by content, at the price of more computing work. [source](https://github.com/donnemartin/system-design-primer)
- F6: With a pull CDN, the first request for a file is slow because the CDN has to fetch it. With a push CDN, you upload content yourself whenever it changes. [source](https://github.com/donnemartin/system-design-primer)
- F7: Read replicas help when reads dominate. Read to write ratios often start around 10 to 1 and can pass 100 to 1 in content-heavy apps. [source](https://www.hellointerview.com/learn/system-design/patterns/scaling-reads)
- F8: Parts in a chain multiply their risk: two 99.9% components in sequence give about 99.8%. In parallel, the same two give 99.9999%. [source](https://github.com/donnemartin/system-design-primer)
## Common mistakes
- F9: One load balancer removes a single point of failure behind it and becomes a new one itself. Running several fixes that but adds more complexity. [source](https://github.com/donnemartin/system-design-primer)
- F10: More read replicas is not free. The more replicas there are, the more copying is needed, and the more they can lag behind the primary. [source](https://github.com/donnemartin/system-design-primer)
- F11: Adding app servers can move the problem downstream: caches and databases then have to handle more connections at the same time. [source](https://github.com/donnemartin/system-design-primer)
- F12: A CDN can serve old content if you update a file before its TTL expires. [source](https://github.com/donnemartin/system-design-primer)
## Interview angle
- F13: Do not shard first. Do the capacity math and show that one database cannot cope. Hello Interview calls premature sharding the most common mistake here. [source](https://www.hellointerview.com/learn/system-design/core-concepts/sharding)
- F14: If you do shard, name the cost: a query that does not match the shard key must ask every shard and merge the answers. [source](https://www.hellointerview.com/learn/system-design/core-concepts/sharding)
