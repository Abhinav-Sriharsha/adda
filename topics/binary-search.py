from bisect import bisect_left, bisect_right


def first_true(test, n):
    """First i in 0..n-1 where test(i) is true, or n. test must flip at most once."""
    left, right = -1, n  # outside the range, never tested
    while right - left > 1:
        mid = left + (right - left) // 2
        if test(mid):
            right = mid
        else:
            left = mid
    return right


def lower_bound(a, k):
    return first_true(lambda i: a[i] >= k, len(a))


def upper_bound(a, k):
    return first_true(lambda i: a[i] > k, len(a))


def contains(a, k):
    i = lower_bound(a, k)
    return i < len(a) and a[i] == k


def min_speed(piles, hours):
    """Smallest speed that clears all piles in time, one pile per hour at most.

    Needs non-empty positive piles and hours >= len(piles).
    """
    def fits(speed):
        return sum((p + speed - 1) // speed for p in piles) <= hours
    return first_true(lambda i: fits(i + 1), max(piles)) + 1


for a in ([], [5], [1, 2, 2, 2, 9], [2, 2, 2], [-3, 0, 4, 4, 8]):
    for k in range(-5, 12):
        assert lower_bound(a, k) == bisect_left(a, k)
        assert upper_bound(a, k) == bisect_right(a, k)
        assert contains(a, k) == (k in a)

assert upper_bound([1, 2, 2, 2, 9], 2) - lower_bound([1, 2, 2, 2, 9], 2) == 3
assert first_true(lambda i: False, 4) == 4
assert first_true(lambda i: True, 4) == 0

calls = []
first_true(lambda i: calls.append(i) or i >= 777_777, 1_000_000)
assert len(calls) <= 20

assert min_speed([3, 6, 7, 11], 8) == 4
assert min_speed([30, 11, 23, 4, 20], 5) == 30
assert min_speed([1], 100) == 1
print("ok")
