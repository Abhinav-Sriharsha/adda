---
title: SQL or NoSQL, and consistency
area: System design
status: verified
---
## Facts
- F1: Reasons to pick SQL include structured, relational data, a strict schema, complex joins and transactions. [source](https://github.com/donnemartin/system-design-primer)
- F2: Reasons to pick NoSQL include a flexible schema, no need for complex joins, very large data and very high throughput. That does not mean SQL cannot scale: replication and sharding are standard ways to scale a relational database. [source](https://github.com/donnemartin/system-design-primer)
- F3: NoSQL does not automatically mean no transactions. MongoDB, for example, supports ACID transactions across several documents and even across shards, but in most cases they cost more than single-document writes. [source](https://www.mongodb.com/docs/manual/core/transactions/)
- F4: In CAP, consistency means all nodes show the same data at the same time. Availability means every request to a working node gets a response, which may not hold the latest data. [source](https://www.hellointerview.com/learn/system-design/core-concepts/cap-theorem)
- F5: Networks fail, so a distributed system has to tolerate partitions. CAP then asks one question: when a partition happens, do you put consistency or availability first? [source](https://www.hellointerview.com/learn/system-design/core-concepts/cap-theorem)
- F6: With primary and replica databases, the primary takes reads and writes and copies the writes to replicas, which serve only reads. If the primary goes down, the system can run read-only until a replica is promoted or a new primary is set up. [source](https://github.com/donnemartin/system-design-primer)
- F7: Eventual consistency means the system becomes consistent over time but can disagree for a while. Hello Interview says catching up may take seconds or minutes. DNS is a common example. [source](https://www.hellointerview.com/learn/system-design/core-concepts/cap-theorem)
- F8: Read-your-own-writes is a middle level: you see your own update at once, while other people may still see the older version. [source](https://www.hellointerview.com/learn/system-design/core-concepts/cap-theorem)
## Common mistakes
- F9: The C in CAP is not the C in ACID. In CAP, every read gets the most recent write or an error. In ACID, a transaction moves the database from one valid state to another. [source](https://github.com/donnemartin/system-design-primer)
- F10: Having a replica does not make every write safe. PostgreSQL streaming replication is asynchronous by default, so if the primary crashes, committed writes that were not yet copied may be lost. Synchronous replication closes most of that gap but makes commits wait longer. [source](https://www.postgresql.org/docs/current/warm-standby.html)
- F11: Two primaries that both accept writes bring a new problem: conflicting writes. Resolving conflicts matters more as you add write nodes and as latency grows. [source](https://github.com/donnemartin/system-design-primer)
## Interview angle
- F12: Ask whether it would be catastrophic if users briefly saw inconsistent data. If yes, put consistency first when a partition happens. If no, put availability first. [source](https://www.hellointerview.com/learn/system-design/core-concepts/cap-theorem)
- F13: Seat booking, stock counts and trading order books need consistency. Profile pictures and restaurant hours can be stale for a while. [source](https://www.hellointerview.com/learn/system-design/core-concepts/cap-theorem)
- F14: You can choose per feature. A ticketing system can favor consistency for booking a seat and availability for viewing event details. [source](https://www.hellointerview.com/learn/system-design/core-concepts/cap-theorem)
