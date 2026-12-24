---
title: Scaling and its cost
area: System design
status: verified
---
## Facts
- F1: Vertical scaling means a bigger machine. Horizontal scaling means more machines. [source](https://github.com/donnemartin/system-design-primer)
- F2: Moving a database to a bigger machine works for a while, but any single machine eventually reaches its ceiling. [source](https://www.hellointerview.com/learn/system-design/core-concepts/sharding)
- F3: Horizontal scaling wants stateless servers. Session data should move out of each server into a central store, such as a database or a persistent cache. [source](https://github.com/donnemartin/system-design-primer)
- F4: A load balancer helps keep requests away from unhealthy servers and helps prevent any one server from being overloaded. [source](https://github.com/donnemartin/system-design-primer)
- F5: Layer 4 load balancing generally routes by addresses and ports. Layer 7 reads the request, so it can route by content. That takes more time and computing work, though on modern hardware the difference can be minimal. [source](https://github.com/donnemartin/system-design-primer)
- F6: With a pull CDN, the first request for a file is slower because the CDN has to fetch it from your server. With a push CDN, you upload content yourself whenever it changes. [source](https://github.com/donnemartin/system-design-primer)
- F7: Reads usually outnumber writes. Hello Interview puts the standard read to write ratio at 10 to 1 to start with, often reaching 100 to 1 or higher in content-heavy apps. [source](https://www.hellointerview.com/learn/system-design/patterns/scaling-reads)
- F8: Parts in a chain multiply their risk: two 99.9% components in sequence give about 99.8%. In parallel, the same two give 99.9999%, if they fail independently and either one can do the job alone. [source](https://github.com/donnemartin/system-design-primer)
## Common mistakes
- F9: A load balancer helps remove the single point of failure behind it, but a single load balancer is a new one itself. Running several reduces that risk but adds more complexity. [source](https://github.com/donnemartin/system-design-primer)
- F10: More read replicas are not free. The more replicas there are, the more copying is needed, which leads to greater replication lag. [source](https://github.com/donnemartin/system-design-primer)
- F11: Adding app servers can move the problem downstream: caches and databases then have to handle more connections at the same time. [source](https://github.com/donnemartin/system-design-primer)
- F12: A CDN can serve old content if you update a file before its TTL expires. [source](https://github.com/donnemartin/system-design-primer)
## Interview angle
- F13: Do not shard first. Do the capacity math and show why one database cannot cope. Hello Interview calls premature sharding the number one sharding mistake it sees in interviews. [source](https://www.hellointerview.com/learn/system-design/core-concepts/sharding)
- F14: If you do shard, name the cost: a query that does not match the shard key generally has to check every shard and merge the answers. Caching or precomputing the result can reduce how often you pay it. [source](https://www.hellointerview.com/learn/system-design/core-concepts/sharding)
