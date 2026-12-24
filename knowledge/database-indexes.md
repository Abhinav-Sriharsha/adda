---
title: Database indexes in PostgreSQL
area: SDE
status: verified
---
## Facts
- F1: PostgreSQL keeps every index separate from the table data, which lives in an area called the heap. [source](https://www.postgresql.org/docs/current/indexes-index-only-scans.html)
- F2: An ordinary index scan reads the index and then the heap. Matching index entries usually sit close together, but their rows can be scattered anywhere. [source](https://www.postgresql.org/docs/current/indexes-index-only-scans.html)
- F3: If you do not name an index type, CREATE INDEX builds a B-tree. [source](https://www.postgresql.org/docs/current/sql-createindex.html)
- F4: A B-tree index on several columns works best when the query constrains the leading, leftmost columns. [source](https://www.postgresql.org/docs/current/indexes-multicolumn.html)
- F5: Equality on the leading columns, plus an inequality on the first column without equality, always limits how much of the B-tree is scanned. [source](https://www.postgresql.org/docs/current/indexes-multicolumn.html)
- F6: An index-only scan can answer a query from the index when the index type supports it and every column the query needs is stored there. [source](https://www.postgresql.org/docs/current/indexes-index-only-scans.html)
- F7: INCLUDE stores extra columns in an index without making them part of the search key, so a frequent query may avoid the heap. [source](https://www.postgresql.org/docs/current/indexes-index-only-scans.html)
- F8: A partial index has a WHERE condition and holds entries only for the rows that match it. [source](https://www.postgresql.org/docs/current/sql-createindex.html)
## Common mistakes
- F9: A plain CREATE INDEX blocks inserts, updates and deletes on the table until it finishes. Reads still work. [source](https://www.postgresql.org/docs/current/sql-createindex.html)
- F10: A failed CREATE INDEX CONCURRENTLY can leave an invalid index behind. Queries ignore it, but writes still pay to update it. [source](https://www.postgresql.org/docs/current/sql-createindex.html)
- F11: An index-only scan is not always free of heap visits. If a page is not marked all-visible, PostgreSQL must still check the row in the heap. [source](https://www.postgresql.org/docs/current/indexes-index-only-scans.html)
- F12: Adding wide columns with INCLUDE has a price: it duplicates table data, grows the index and can slow searches. [source](https://www.postgresql.org/docs/current/indexes-index-only-scans.html)
## Interview angle
- F13: Can an index on (x, y) help a query on y alone? Sometimes. Current PostgreSQL may use a skip scan, generally only when x has few distinct values. [source](https://www.postgresql.org/docs/current/indexes-multicolumn.html)
- F14: Asked to index a busy production table, offer CREATE INDEX CONCURRENTLY. It allows writes, but does more total work and takes significantly longer. [source](https://www.postgresql.org/docs/current/sql-createindex.html)
- F15: Do not index every combination of columns. The PostgreSQL docs say a single-column index is enough in most situations. [source](https://www.postgresql.org/docs/current/indexes-multicolumn.html)
