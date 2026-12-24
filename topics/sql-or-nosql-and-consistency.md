---
title: SQL or NoSQL, and consistency
area: System design
status: draft
---
## Facts
- F1: Reasons to pick SQL include structured, relational data, a strict schema, complex joins and transactions. [source](https://github.com/donnemartin/system-design-primer)
- F2: Reasons to pick NoSQL include a flexible schema, no need for complex joins, very large data and very high throughput. [source](https://github.com/donnemartin/system-design-primer)
- F3: What you often give up with NoSQL: most of these stores lack true ACID transactions and lean toward eventual consistency. [source](https://github.com/donnemartin/system-design-primer)
- F4: In CAP, consistency means every node returns the same data after a write. Availability means every request to a working node gets a response, which may be old data. [source](https://www.hellointerview.com/learn/system-design/core-concepts/cap-theorem)
- F5: Networks fail, so partition tolerance is not optional. The real choice is between consistency and availability while the partition lasts. [source](https://www.hellointerview.com/learn/system-design/core-concepts/cap-theorem)
- F6: With primary and replica databases, the primary takes writes and copies them to replicas that serve only reads. If the primary dies, the system can run read-only until a new one takes over. [source](https://github.com/donnemartin/system-design-primer)
- F7: Eventual consistency means reads will show a write after some delay, typically milliseconds. DNS and email work this way. [source](https://github.com/donnemartin/system-design-primer)
- F8: Read-your-own-writes is a middle level: you see your own update at once, while other people may see it later. [source](https://www.hellointerview.com/learn/system-design/core-concepts/cap-theorem)
## Common mistakes
- F9: The C in CAP is not the C in ACID. CAP is about nodes agreeing on data. ACID is about a transaction moving the database from one valid state to another. [source](https://github.com/donnemartin/system-design-primer)
- F10: Copying data to a replica does not make every write safe. If the primary fails before a new write is copied, that write can be lost. [source](https://github.com/donnemartin/system-design-primer)
- F11: Two primaries that both accept writes bring a new problem: conflicting writes. Resolving them gets harder as write nodes and latency grow. [source](https://github.com/donnemartin/system-design-primer)
## Interview angle
- F12: Ask whether it would be catastrophic if users briefly saw inconsistent data. If yes, choose consistency. If no, choose availability. [source](https://www.hellointerview.com/learn/system-design/core-concepts/cap-theorem)
- F13: Seat booking, stock counts and order books need consistency. Profile pictures and business hours can be stale for a while. [source](https://www.hellointerview.com/learn/system-design/core-concepts/cap-theorem)
- F14: You can choose per feature. A ticketing system can favor consistency for booking and availability for browsing events. [source](https://www.hellointerview.com/learn/system-design/core-concepts/cap-theorem)
