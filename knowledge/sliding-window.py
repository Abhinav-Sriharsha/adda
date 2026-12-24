from collections import deque
from itertools import product


def longest_unique(s):
    """Length of the longest substring with no repeated character."""
    last, left, best = {}, 0, 0
    for right, ch in enumerate(s):
        if last.get(ch, -1) >= left:  # ignore stale indices
            left = last[ch] + 1
        last[ch] = right
        best = max(best, right - left + 1)
    return best


def min_len_at_least(nums, target):
    """Shortest subarray with sum >= target > 0, or 0. Needs non-negative nums."""
    left = total = 0
    best = len(nums) + 1
    for right, x in enumerate(nums):
        total += x
        while total >= target:
            best = min(best, right - left + 1)
            total -= nums[left]
            left += 1
    return best if best <= len(nums) else 0


def at_most_k_distinct(nums, k):
    """Number of subarrays with at most k distinct values."""
    if k < 0:
        return 0
    count, left, result = {}, 0, 0
    for right, x in enumerate(nums):
        count[x] = count.get(x, 0) + 1
        while len(count) > k:
            y = nums[left]
            count[y] -= 1
            if count[y] == 0:
                del count[y]
            left += 1
        result += right - left + 1
    return result


def exactly_k_distinct(nums, k):
    return at_most_k_distinct(nums, k) - at_most_k_distinct(nums, k - 1)


def window_mins(nums, k):
    """Minimum of every window of size k. Needs k >= 1."""
    q, out = deque(), []
    for i, x in enumerate(nums):
        while q and nums[q[-1]] > x:
            q.pop()
        q.append(i)
        if q[0] == i - k:
            q.popleft()
        if i >= k - 1:
            out.append(nums[q[0]])
    return out


assert longest_unique("") == 0
assert longest_unique("bbbbb") == 1
assert longest_unique("abcabcbb") == 3
assert longest_unique("abba") == 2  # stale index of 'a' must be ignored

assert min_len_at_least([2, 3, 1, 2, 4, 3], 7) == 2
assert min_len_at_least([1, 1, 1, 10], 10) == 1  # one step of left is not enough
assert min_len_at_least([1, 1], 5) == 0
assert min_len_at_least([], 1) == 0
# Negative values break it: [5] alone sums to 5, so the right answer is 1.
assert min_len_at_least([-5, 5], 5) == 0

assert exactly_k_distinct([1, 2, 1, 2, 3], 2) == 7
assert exactly_k_distinct([1, 1], 1) == 3
assert exactly_k_distinct([1, 1], 2) == 0

nums = [4, -2, 7, 7, 1, 3, 3, 0, -5, 9]
for k in range(1, len(nums) + 1):  # negatives and duplicates are fine here
    assert window_mins(nums, k) == [min(nums[i:i + k]) for i in range(len(nums) - k + 1)]
assert window_mins([], 1) == []
assert window_mins([1, 2], 3) == []  # window larger than the input
assert window_mins([2, 2, 2], 2) == [2, 2]

assert exactly_k_distinct([], 1) == 0
assert exactly_k_distinct([1, 2], 0) == 0


# Check every short input against brute force.
def subarrays(a):
    return [a[i:j] for i in range(len(a)) for j in range(i + 1, len(a) + 1)]


for n in range(7):
    for a in product((0, 1, 2), repeat=n):
        subs = subarrays(a)
        assert longest_unique(a) == max((len(s) for s in subs if len(set(s)) == len(s)), default=0)
        for target in range(1, 8):
            assert min_len_at_least(a, target) == min((len(s) for s in subs if sum(s) >= target), default=0)
        for k in range(5):
            assert exactly_k_distinct(a, k) == sum(len(set(s)) == k for s in subs)
print("ok")
