"""Counts operations instead of timing them, so results do not depend on the machine."""
import heapq
import sys
from math import log2


class GrowingArray:
    """Append-only array that doubles when full. A model, not CPython's exact growth rule."""
    def __init__(self):
        self.slots, self.size, self.copies = [None], 0, 0

    def append(self, x):
        moved = 0
        if self.size == len(self.slots):
            bigger = [None] * (2 * len(self.slots))
            for i in range(self.size):
                bigger[i] = self.slots[i]
                moved += 1
            self.slots = bigger
        self.slots[self.size] = x
        self.size += 1
        self.copies += moved
        return moved


def insert_front(a, x):
    """Insert at index 0 by hand and return how many elements had to shift."""
    a.append(x)
    shifts = 0
    for i in range(len(a) - 1, 0, -1):
        a[i] = a[i - 1]
        shifts += 1
    a[0] = x
    return shifts


class Key:
    """Dict key that counts equality checks. The caller picks its hash."""
    checks = 0

    def __init__(self, value, hashed):
        self.value, self.hashed = value, hashed

    def __hash__(self):
        return self.hashed

    def __eq__(self, other):
        Key.checks += 1
        return self.value == other.value


def checks_to_find_missing(n, same_hash):
    d = {Key(i, 0 if same_hash else i): i for i in range(n)}
    Key.checks = 0
    assert Key(n, 0 if same_hash else n) not in d
    return Key.checks


class Item:
    """Sortable value that counts comparisons."""
    compares = 0

    def __init__(self, value):
        self.value = value

    def __lt__(self, other):
        Item.compares += 1
        return self.value < other.value


def compares_in(func, values):
    items = [Item(v) for v in values]
    Item.compares = 0
    result = [i.value for i in func(items)]
    return result, Item.compares


def selection_sort(items):
    items = list(items)
    for i in range(len(items)):
        low = i
        for j in range(i + 1, len(items)):
            if items[j] < items[low]:
                low = j
        items[i], items[low] = items[low], items[i]
    return items


# Amortized append: some appends copy everything, yet the total stays under 2n.
arr = GrowingArray()
costs = [arr.append(i) for i in range(10_000)]
assert arr.slots[:arr.size] == list(range(10_000))
assert max(costs) == 8192
assert arr.copies < 2 * arr.size

# Front inserts: every element shifts, so n inserts cost n(n-1)/2 moves.
front = []
assert sum(insert_front(front, i) for i in range(300)) == 300 * 299 // 2
assert front == list(range(299, -1, -1))

# Hashing: distinct hashes need no equality checks on a miss, equal hashes need n or more.
assert checks_to_find_missing(500, same_hash=False) == 0
assert checks_to_find_missing(500, same_hash=True) >= 500

# n log n against n squared. 7919 is prime, so this is a fixed shuffle of 0..n-1.
ratios = []
for n in (100, 400, 1600):
    mixed = [(i * 7919) % n for i in range(n)]
    fast, fast_count = compares_in(sorted, mixed)
    slow, slow_count = compares_in(selection_sort, mixed)
    assert fast == slow == list(range(n))
    assert fast_count <= n * log2(n)
    assert slow_count == n * (n - 1) // 2
    ratios.append(slow_count / fast_count)
assert ratios == sorted(ratios)  # the gap widens as n grows

# Sorted or reversed input takes only linear comparisons.
for easy in (range(1000), range(999, -1, -1)):
    assert compares_in(sorted, easy)[1] < 2 * 1000

# A few largest: far fewer comparisons than a full sort.
mixed = [(i * 7919) % 5000 for i in range(5000)]
top, top_count = compares_in(lambda a: heapq.nlargest(3, a), mixed)
assert top == [4999, 4998, 4997]
assert top_count < compares_in(sorted, mixed)[1] / 2

# Edge cases: empty, single, duplicates, and asking for zero or too many items.
assert insert_front([], 1) == 0
assert GrowingArray().copies == 0
for values in ([], [7], [2, 1, 2, 1, 2], [5] * 50):
    assert compares_in(sorted, values)[0] == sorted(values)
    assert compares_in(selection_sort, values)[0] == sorted(values)
assert compares_in(sorted, [5] * 50)[1] < 2 * 50
assert compares_in(lambda a: heapq.nlargest(0, a), [3, 1, 2])[0] == []
assert compares_in(lambda a: heapq.nlargest(9, a), [3, 1, 2])[0] == [3, 2, 1]
assert compares_in(lambda a: heapq.nlargest(2, a), [4, 4, 1])[0] == [4, 4]

# Same hash does not mean same key: colliding keys must all still be found.
crowded = {Key(i, 0): i for i in range(50)}
assert len(crowded) == 50 and crowded[Key(49, 0)] == 49

# CPython detail: deleting keys one by one leaves the dict's table at its old size.
big = {i: i for i in range(10_000)}
before = sys.getsizeof(big)
for i in range(9_999):
    del big[i]
assert list(big) == [9_999] and sys.getsizeof(big) == before

# The numbers quoted in the note.
assert 19e6 < 1e6 * log2(1e6) < 20e6
assert (10**6) ** 2 == 10**12
print("ok")
