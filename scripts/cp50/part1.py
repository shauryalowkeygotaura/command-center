"""CP50 weeks 1-6. See build.py for the record format."""

WEEKS = [
    dict(
        id="w1", n=1, title="Hashing", tag="have I seen this before?",
        notes="""A dict or set answers "have I seen this?" in O(1). Most easy problems are a slow double loop where the inner loop is only *searching*. Replace the search with a lookup and O(n²) becomes O(n).

**Spot it:** pairs that add up to something, duplicates, counting, grouping things that are "the same" in some way.

**Prefix sums + dict:** the sum of `nums[i..j]` is `prefix[j+1] - prefix[i]`. So "how many subarrays sum to k" is Two Sum on prefix sums.

**Trap:** check the dict before you insert the current item, or an element can pair with itself.""",
        template="""seen = {}
for i, x in enumerate(nums):
    if target - x in seen:      # look first
        return [seen[target - x], i]
    seen[x] = i                 # then store""",
    ),
    dict(
        id="w2", n=2, title="Two pointers & windows", tag="stop re-scanning",
        notes="""Two indices that only ever move forward (or toward each other) touch each element at most twice, so the whole thing is O(n) even with a `while` inside a `for`.

**Ends moving in:** the input is sorted, or the answer is limited by the smaller side. Move the pointer that cannot possibly do better.

**Sliding window:** "longest / shortest substring or subarray such that ...". Grow on the right, shrink on the left until the rule holds again.

**Trap:** windows on sums only work when all numbers are positive. With negatives, go back to prefix sums.""",
        template="""l = 0
for r in range(len(s)):
    add(s[r])
    while broken():         # shrink until legal
        remove(s[l]); l += 1
    best = max(best, r - l + 1)""",
    ),
    dict(
        id="w3", n=3, title="Stacks & monotonic queues", tag="who is still waiting?",
        notes="""A stack remembers unfinished business, most recent first. Brackets are the obvious case.

**Monotonic stack:** keep the items that are still waiting for something bigger (or smaller). When it arrives, pop everyone it settles. Each item is pushed once and popped once: O(n).

**Monotonic deque:** the same trick with an expiry date. It gives you the maximum of a sliding window in O(n).

**Spot it:** "next greater", "how far can this bar stretch", "max of every window".

**Trap:** store indices, not values. You almost always need the distance.""",
        template="""stack = []                       # indices still waiting
for i, x in enumerate(a):
    while stack and a[stack[-1]] < x:
        j = stack.pop()
        ans[j] = i - j           # x settles j
    stack.append(i)""",
    ),
    dict(
        id="w4", n=4, title="Binary search", tag="search the answer, not the array",
        notes="""Binary search works on anything that goes no, no, no, yes, yes, yes. Find the first yes.

**Search on the answer:** "smallest speed that finishes in time", "smallest largest-sum". Guess an answer, write a quick `ok(guess)` check, then binary search the guess. This one idea covers a large share of medium contest problems.

**Use one template forever.** `lo` is the smallest possible answer, `hi` is one that surely works.

**Trap:** `while lo < hi` goes with `hi = mid`. Mixing templates is how infinite loops happen. Python also has `bisect_left` built in.""",
        template="""lo, hi = smallest, surely_works
while lo < hi:
    mid = (lo + hi) // 2
    if ok(mid):
        hi = mid          # mid works, try smaller
    else:
        lo = mid + 1
return lo""",
    ),
    dict(
        id="w5", n=5, title="Recursion & backtracking", tag="choose, explore, undo",
        notes="""Backtracking is a tidy way to try everything: make a choice, recurse, undo the choice.

**Spot it:** "list all ...", or a very small n (about 20 or less). Small n in the constraints is the setter telling you that exponential is fine.

**Prune early.** Cutting a branch at depth 2 saves everything below it. N-Queens is only possible because bad columns and diagonals are rejected before recursing.

**Trap:** append a *copy* of the path (`path[:]`), or every answer ends up being the same empty list. Python's recursion limit is 1000 by default; raise it with `sys.setrecursionlimit` for deep searches.""",
        template="""def go(i):
    if i == n:
        out.append(path[:])      # copy!
        return
    for choice in choices(i):
        path.append(choice)
        go(i + 1)
        path.pop()               # undo""",
    ),
    dict(
        id="w6", n=6, title="Greedy, intervals & heaps", tag="always take the best next thing",
        notes="""Greedy means never looking back. It is fast and often wrong, so ask: if someone had a better answer, could I swap their first move for mine without making it worse? If yes, greedy is safe.

**Intervals:** sort first. By start to merge them, by end to fit in as many as possible.

**Heaps:** when "the best" keeps changing, `heapq` gives you the smallest in O(log n). For a max-heap, push negatives.

**Trap:** if greedy fails on a tiny case you made up yourself, it is probably a DP. Always try to break it on paper first.""",
        template="""import heapq
heap = []
heapq.heappush(heap, (cost, item))
cost, item = heapq.heappop(heap)   # smallest first
# max-heap: push -cost""",
    ),
]

P = []


def p(week, id, title, diff, args, ask, tests, sol, hints, why, gen=None, brute=None, norm=None, fuzz=None):
    P.append(dict(week=week, id=id, title=title, diff=diff, args=args, ask=ask, tests=tests, sol=sol,
                  hints=hints, why=why, gen=gen, brute=brute, norm=norm, fuzz=fuzz))


# ── week 1 ───────────────────────────────────────────────────────────────────
p("w1", "two_sum", "Two Sum", 1, "nums, target",
  "Return the indices `[i, j]` (i < j) of the two numbers that add up to `target`. There is exactly one answer.",
  [([2, 7, 11, 15], 9), ([3, 2, 4], 6), ([3, 3], 6), ([-1, 5, 8, -4], 4), ([0, 4, 3, 0], 0)],
  '''
def two_sum(nums, target):
    seen = {}
    for i, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], i]
        seen[x] = i
''',
  ["For each number, which exact number are you looking for?", "Keep a dict of value -> index for everything to the left."],
  "One pass, O(n). When you reach the second number of the pair, the first is already in the dict.",
  gen="[[i * 2 for i in range(60000)] + [100001, 200002], 300003]",
  brute='''
def two_sum(nums, target):
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] + nums[j] == target: return [i, j]
''')
p("w1", "group_anagrams", "Group Anagrams", 2, "words",
  "Group the words that are anagrams of each other. Any order of groups, any order inside a group.",
  [(["eat", "tea", "tan", "ate", "nat", "bat"],), ([""],), (["a"],), (["ab", "ba", "abc", "cab", "zz"],)],
  '''
def group_anagrams(words):
    groups = {}
    for w in words:
        groups.setdefault("".join(sorted(w)), []).append(w)
    return list(groups.values())
''',
  ["What do two anagrams have in common that you could compute from each one alone?", "Sorted letters make a perfect dict key."],
  "Turn each item into a fingerprint and group by it. O(total letters x log).",
  gen="[[''.join(R.choice('abcd') for _ in range(7)) for _ in range(20000)]]", norm="groups")
p("w1", "longest_consecutive", "Longest Consecutive Run", 2, "nums",
  "Return the length of the longest run of consecutive integers that all appear in `nums` (in any order). `[100, 4, 200, 1, 3, 2]` has 1,2,3,4, so 4. Aim for O(n).",
  [([100, 4, 200, 1, 3, 2],), ([],), ([1, 2, 0, 1],), ([9, 1, -3, 2, 4, 8, 3, -1, 6, -2, -4, 7],), ([5],)],
  '''
def longest_consecutive(nums):
    s = set(nums)
    best = 0
    for x in s:
        if x - 1 not in s:          # x starts a run
            y = x
            while y + 1 in s:
                y += 1
            best = max(best, y - x + 1)
    return best
''',
  ["Put everything in a set. Which numbers are worth counting up from?", "Only start counting at x if x - 1 is missing."],
  "Every number is visited by one run only, so the nested while is still O(n) overall.",
  gen="[R.sample(range(200000), 100000) + list(range(300000, 340000))]",
  brute='''
def longest_consecutive(nums):
    a = sorted(set(nums)); best = cur = 0; last = None
    for x in a:
        cur = cur + 1 if last is not None and x == last + 1 else 1
        last = x; best = max(best, cur)
    return best
''', fuzz="[[R.randint(-9, 9) for _ in range(R.randint(0, 12))]]")
p("w1", "subarray_sum", "Subarrays That Sum to K", 2, "nums, k",
  "Return how many contiguous, non-empty subarrays add up to exactly `k`. Numbers can be negative.",
  [([1, 1, 1], 2), ([1, 2, 3], 3), ([1, -1, 0], 0), ([0, 0, 0], 0), ([5], 1)],
  '''
def subarray_sum(nums, k):
    count = {0: 1}
    total = ways = 0
    for x in nums:
        total += x
        ways += count.get(total - k, 0)
        count[total] = count.get(total, 0) + 1
    return ways
''',
  ["Let total be the sum so far. Which earlier total would make the part in between equal k?", "Count how often each prefix sum has appeared. Start with {0: 1}."],
  "Two Sum on prefix sums. The {0: 1} stands for the empty prefix, which catches subarrays that start at index 0.",
  gen="[[R.randint(-5, 5) for _ in range(100000)], 3]",
  brute='''
def subarray_sum(nums, k):
    return sum(sum(nums[i:j]) == k for i in range(len(nums)) for j in range(i + 1, len(nums) + 1))
''', fuzz="[[R.randint(-3, 3) for _ in range(R.randint(1, 12))], R.randint(-3, 3)]")
p("w1", "first_missing_positive", "First Missing Positive", 3, "nums",
  "Return the smallest positive integer that is not in `nums`. Try it with O(1) extra space: the list itself can be your hash table.",
  [([1, 2, 0],), ([3, 4, -1, 1],), ([7, 8, 9],), ([1, 1],), ([2, 1],)],
  '''
def first_missing_positive(nums):
    n = len(nums)
    for i in range(n):
        while 1 <= nums[i] <= n and nums[nums[i] - 1] != nums[i]:
            j = nums[i] - 1
            nums[i], nums[j] = nums[j], nums[i]
    for i in range(n):
        if nums[i] != i + 1:
            return i + 1
    return n + 1
''',
  ["The answer is always between 1 and n + 1. Why?", "Swap each value v into slot v - 1, then find the first slot that is wrong."],
  "Each swap puts one number in its final place, so there are at most n swaps: O(n) time, O(1) space.",
  gen="[R.sample(range(1, 100001), 100000)[:99999]]",
  brute='''
def first_missing_positive(nums):
    s = set(nums); i = 1
    while i in s: i += 1
    return i
''', fuzz="[[R.randint(-3, 9) for _ in range(R.randint(1, 9))]]")

# ── week 2 ───────────────────────────────────────────────────────────────────
p("w2", "two_sum_sorted", "Two Sum, Sorted", 1, "nums, target",
  "`nums` is sorted. Return the 1-based positions `[i, j]` of the two numbers that add up to `target`, using no extra memory. There is exactly one answer.",
  [([2, 7, 11, 15], 9), ([2, 3, 4], 6), ([-1, 0], -1), ([1, 3, 5, 9, 14], 19)],
  '''
def two_sum_sorted(nums, target):
    l, r = 0, len(nums) - 1
    while l < r:
        s = nums[l] + nums[r]
        if s == target:
            return [l + 1, r + 1]
        if s < target:
            l += 1
        else:
            r -= 1
''',
  ["Start at both ends. If the sum is too small, which pointer can fix it?"],
  "If the sum is too small, nums[l] is too small even with the biggest partner left, so it can be thrown away for good.",
  gen="[list(range(0, 200000, 2)) + [1000001, 3000001], 4000002]")
p("w2", "longest_unique", "Longest Substring Without Repeats", 2, "s",
  "Return the length of the longest substring of `s` with no repeated character.",
  [("abcabcbb",), ("bbbbb",), ("pwwkew",), ("",), ("abba",), ("dvdf",)],
  '''
def longest_unique(s):
    last = {}
    l = best = 0
    for r, ch in enumerate(s):
        if last.get(ch, -1) >= l:
            l = last[ch] + 1
        last[ch] = r
        best = max(best, r - l + 1)
    return best
''',
  ["Keep a window that never contains a duplicate. What do you do when the next letter breaks it?", "Remember where each letter was last seen, and jump l just past it."],
  "l only moves forward. The `>= l` check matters: in 'abba', the old 'a' is already outside the window.",
  gen="[''.join(R.choice('abcdefghijklmnopqrstuvwxyz') for _ in range(150000))]",
  brute='''
def longest_unique(s):
    return max([j - i for i in range(len(s)) for j in range(i + 1, len(s) + 1) if len(set(s[i:j])) == j - i] or [0])
''', fuzz="[''.join(R.choice('abcd') for _ in range(R.randint(0, 12)))]")
p("w2", "three_sum", "3Sum", 2, "nums",
  "Return every unique triple of values that adds up to 0. Any order.",
  [([-1, 0, 1, 2, -1, -4],), ([0, 1, 1],), ([0, 0, 0, 0],), ([-2, 0, 1, 1, 2],)],
  '''
def three_sum(nums):
    nums = sorted(nums)
    out = []
    n = len(nums)
    for i in range(n - 2):
        if nums[i] > 0:
            break
        if i and nums[i] == nums[i - 1]:
            continue
        l, r = i + 1, n - 1
        while l < r:
            s = nums[i] + nums[l] + nums[r]
            if s < 0:
                l += 1
            elif s > 0:
                r -= 1
            else:
                out.append([nums[i], nums[l], nums[r]])
                l += 1
                while l < r and nums[l] == nums[l - 1]:
                    l += 1
    return out
''',
  ["Fix one number. What problem is left over?", "Sort, then run sorted Two Sum on the rest. Skip equal neighbours to avoid duplicates."],
  "n rounds of an O(n) scan: O(n²). Sorting makes both the scan and skipping duplicates possible.",
  gen="[[R.randint(-3000, 3000) for _ in range(900)]]", norm="groups",
  brute='''
def three_sum(nums):
    from itertools import combinations
    return [list(t) for t in {tuple(sorted(c)) for c in combinations(nums, 3) if sum(c) == 0}]
''', fuzz="[[R.randint(-4, 4) for _ in range(R.randint(3, 10))]]")
p("w2", "min_window", "Smallest Window", 3, "s, t",
  "Return the length of the shortest substring of `s` that contains every letter of `t` (repeats count), or 0 if there is none.",
  [("ADOBECODEBANC", "ABC"), ("a", "a"), ("a", "aa"), ("aaflslflsldkalskaaa", "aaa"), ("xyz", "q")],
  '''
def min_window(s, t):
    need = {}
    for ch in t:
        need[ch] = need.get(ch, 0) + 1
    missing = len(t)
    l = 0
    best = float("inf")
    for r, ch in enumerate(s):
        if need.get(ch, 0) > 0:
            missing -= 1
        need[ch] = need.get(ch, 0) - 1
        while missing == 0:
            best = min(best, r - l + 1)
            need[s[l]] += 1
            if need[s[l]] > 0:
                missing += 1
            l += 1
    return 0 if best == float("inf") else best
''',
  ["Grow until the window is good, then shrink while it stays good.", "Keep one counter of how many letters are still missing, so checking the window is O(1)."],
  "need[ch] goes negative for spare letters. A letter only becomes missing again when its count rises above 0.",
  gen="[''.join(R.choice('abcdefgh') for _ in range(100000)), 'aabbccddh']",
  brute='''
def min_window(s, t):
    from collections import Counter
    c = Counter(t)
    return min([j - i for i in range(len(s)) for j in range(i + 1, len(s) + 1) if not c - Counter(s[i:j])] or [0])
''', fuzz="[''.join(R.choice('abc') for _ in range(R.randint(1, 10))), ''.join(R.choice('abc') for _ in range(R.randint(1, 4)))]")
p("w2", "trap", "Trapping Rain Water", 3, "height",
  "`height` is a row of bars, each 1 wide. Return how many units of rain water stay trapped between them.",
  [([0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1],), ([4, 2, 0, 3, 2, 5],), ([],), ([3, 0, 3],), ([1, 2, 3],)],
  '''
def trap(height):
    l, r = 0, len(height) - 1
    left = right = water = 0
    while l <= r:
        if left <= right:
            left = max(left, height[l])
            water += left - height[l]
            l += 1
        else:
            right = max(right, height[r])
            water += right - height[r]
            r -= 1
    return water
''',
  ["The water above one bar depends on the tallest bar on each side. Which side decides?", "Walk in from both ends and always move the side with the lower wall."],
  "If the left wall is the lower one, whatever is on the right cannot matter, so that bar's water is already known.",
  gen="[[R.randint(0, 10000) for _ in range(150000)]]",
  brute='''
def trap(height):
    return sum(min(max(height[:i + 1]), max(height[i:])) - h for i, h in enumerate(height))
''', fuzz="[[R.randint(0, 6) for _ in range(R.randint(0, 10))]]")

# ── week 3 ───────────────────────────────────────────────────────────────────
p("w3", "is_valid", "Valid Brackets", 1, "s",
  "`s` contains only `()[]{}`. Return True if every bracket is closed by the right type in the right order.",
  [("({[]})",), ("(]",), ("",), ("((",), (")",), ("()[]{}",), ("([)]",)],
  '''
def is_valid(s):
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for ch in s:
        if ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
        else:
            stack.append(ch)
    return not stack
''',
  ["Which bracket has to close first: the oldest open one or the newest?", "Check two failures: closing with nothing open, and things left open at the end."],
  "The newest open bracket must close first, which is exactly what a stack gives you.",
  gen="['([{' * 40000 + '}])' * 40000]")
p("w3", "daily_temperatures", "Daily Temperatures", 2, "temps",
  "For each day, return how many days until a warmer one, or 0 if it never comes.",
  [([73, 74, 75, 71, 69, 72, 76, 73],), ([30, 40, 50],), ([90, 80, 70],), ([50, 50, 51],)],
  '''
def daily_temperatures(temps):
    ans = [0] * len(temps)
    stack = []
    for i, t in enumerate(temps):
        while stack and temps[stack[-1]] < t:
            j = stack.pop()
            ans[j] = i - j
        stack.append(i)
    return ans
''',
  ["Keep the days that are still waiting for a warmer one.", "The waiting days are always in cooling order, so a warm day settles them from the top."],
  "Each day is pushed once and popped at most once: O(n).",
  gen="[list(range(100000, 0, -1)) + [100001]]",
  brute='''
def daily_temperatures(temps):
    return [next((j - i for j in range(i + 1, len(temps)) if temps[j] > t), 0) for i, t in enumerate(temps)]
''', fuzz="[[R.randint(1, 8) for _ in range(R.randint(1, 10))]]")
p("w3", "largest_rectangle", "Largest Rectangle in a Histogram", 3, "heights",
  "Return the area of the largest rectangle that fits inside the bars (each bar is 1 wide).",
  [([2, 1, 5, 6, 2, 3],), ([2, 4],), ([1],), ([3, 3, 3],), ([5, 4, 3, 2, 1],)],
  '''
def largest_rectangle(heights):
    stack = []
    best = 0
    for i, h in enumerate(heights + [0]):
        while stack and heights[stack[-1]] >= h:
            tall = heights[stack.pop()]
            left = stack[-1] if stack else -1
            best = max(best, tall * (i - left - 1))
        stack.append(i)
    return best
''',
  ["For each bar, how far can it stretch left and right before hitting something shorter?", "Keep bars in rising order. A shorter bar tells you where the taller ones end."],
  "When a bar is popped, the current index is its right wall and the new top of the stack is its left wall. The extra 0 at the end flushes the stack.",
  gen="[[R.randint(1, 10000) for _ in range(100000)]]",
  brute='''
def largest_rectangle(heights):
    n = len(heights)
    return max(min(heights[i:j]) * (j - i) for i in range(n) for j in range(i + 1, n + 1))
''', fuzz="[[R.randint(0, 7) for _ in range(R.randint(1, 9))]]")
p("w3", "window_max", "Sliding Window Maximum", 3, "nums, k",
  "Return the maximum of every window of `k` neighbours, left to right.",
  [([1, 3, -1, -3, 5, 3, 6, 7], 3), ([1], 1), ([9, 8, 7, 6], 2), ([1, 2, 3, 4], 4)],
  '''
def window_max(nums, k):
    from collections import deque
    q = deque()
    out = []
    for i, x in enumerate(nums):
        while q and nums[q[-1]] <= x:
            q.pop()
        q.append(i)
        if q[0] == i - k:
            q.popleft()
        if i >= k - 1:
            out.append(nums[q[0]])
    return out
''',
  ["If a newer number is bigger, can the older one ever be the maximum again?", "Keep a deque of indices with falling values. The front is always the answer."],
  "Someone younger and stronger makes you useless, so pop them. The front expires when it leaves the window. O(n).",
  gen="[[R.randint(-10**4, 10**4) for _ in range(120000)], 5000]",
  brute="def window_max(nums, k):\n    return [max(nums[i:i + k]) for i in range(len(nums) - k + 1)]",
  fuzz="(lambda n: [[R.randint(-5, 5) for _ in range(n)], R.randint(1, n)])(R.randint(1, 10))")
p("w3", "subarray_mins", "Sum of Subarray Minimums", 3, "nums",
  "Take the minimum of every contiguous subarray and return the sum of them all, modulo 1000000007.",
  [([3, 1, 2, 4],), ([11, 81, 94, 43, 3],), ([1],), ([2, 2, 2],)],
  '''
def subarray_mins(nums):
    MOD = 10**9 + 7
    n = len(nums)
    left, right = [-1] * n, [n] * n
    stack = []
    for i, x in enumerate(nums):
        while stack and nums[stack[-1]] > x:
            right[stack.pop()] = i
        left[i] = stack[-1] if stack else -1
        stack.append(i)
    return sum(x * (i - left[i]) * (right[i] - i) for i, x in enumerate(nums)) % MOD
''',
  ["Flip it: for each number, in how many subarrays is it the minimum?", "Choices on the left times choices on the right. For ties, be strict on one side only."],
  "Counting each element's contribution instead of each subarray is a trick you will reuse constantly.",
  gen="[[R.randint(1, 30000) for _ in range(100000)]]",
  brute='''
def subarray_mins(nums):
    n = len(nums)
    return sum(min(nums[i:j]) for i in range(n) for j in range(i + 1, n + 1)) % (10**9 + 7)
''', fuzz="[[R.randint(1, 5) for _ in range(R.randint(1, 9))]]")

# ── week 4 ───────────────────────────────────────────────────────────────────
p("w4", "lower_bound", "Lower Bound", 1, "nums, x",
  "`nums` is sorted. Return the first index whose value is >= `x`, or `len(nums)` if there is none. Write it yourself, no `bisect`.",
  [([1, 3, 3, 5], 3), ([1, 3, 3, 5], 4), ([1, 3], 9), ([], 1), ([2, 4], 0)],
  '''
def lower_bound(nums, x):
    lo, hi = 0, len(nums)
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] >= x:
            hi = mid
        else:
            lo = mid + 1
    return lo
''',
  ["The question 'is nums[i] >= x' goes no, no, yes, yes. Find the first yes."],
  "hi starts at len(nums), because 'nowhere' is a legal answer. Every other search this week is this one in disguise.",
  brute="def lower_bound(nums, x):\n    return sum(v < x for v in nums)",
  fuzz="[sorted(R.randint(0, 9) for _ in range(R.randint(0, 9))), R.randint(-1, 10)]")
p("w4", "search_rotated", "Search in a Rotated Array", 2, "nums, target",
  "A sorted array of distinct numbers was rotated, e.g. `[4,5,6,7,0,1,2]`. Return the index of `target`, or -1, in O(log n).",
  [([4, 5, 6, 7, 0, 1, 2], 0), ([4, 5, 6, 7, 0, 1, 2], 3), ([1], 0), ([3, 1], 1), ([5, 1, 3], 5)],
  '''
def search_rotated(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[lo] <= nums[mid]:
            if nums[lo] <= target < nums[mid]:
                hi = mid - 1
            else:
                lo = mid + 1
        else:
            if nums[mid] < target <= nums[hi]:
                lo = mid + 1
            else:
                hi = mid - 1
    return -1
''',
  ["Cut it in the middle. At least one half is always properly sorted. Which one?", "Check whether the target lies inside the sorted half. If not, it is in the other."],
  "You can only reason about the sorted half, but that is enough to throw one half away.",
  brute="def search_rotated(nums, target):\n    return nums.index(target) if target in nums else -1",
  fuzz="(lambda a, k: [a[k:] + a[:k], R.randint(0, 12)])(sorted(R.sample(range(12), 7)), R.randint(0, 6))")
p("w4", "min_speed", "Koko's Bananas", 2, "piles, hours",
  "Each hour Koko picks one pile and eats up to `s` bananas from it. Return the smallest whole `s` that finishes every pile within `hours`.",
  [([3, 6, 7, 11], 8), ([30, 11, 23, 4, 20], 5), ([30, 11, 23, 4, 20], 6), ([1], 1)],
  '''
def min_speed(piles, hours):
    lo, hi = 1, max(piles)
    while lo < hi:
        s = (lo + hi) // 2
        if sum((p + s - 1) // s for p in piles) <= hours:
            hi = s
        else:
            lo = s + 1
    return lo
''',
  ["If speed s works, does s + 1? Then the answers go no, no, yes, yes.", "Write the check for one speed first. Hours for a pile is a rounded-up division."],
  "Binary search on the answer: about 30 cheap checks instead of trying a billion speeds.",
  gen="[[R.randint(1, 10**9) for _ in range(20000)], 45000]",
  brute="def min_speed(piles, hours):\n    s = 1\n    while sum(-(-p // s) for p in piles) > hours: s += 1\n    return s",
  fuzz="(lambda n: [[R.randint(1, 20) for _ in range(n)], R.randint(n, 3 * n)])(R.randint(1, 6))")
p("w4", "split_array", "Split Array, Smallest Largest Sum", 3, "nums, k",
  "Cut `nums` into `k` non-empty contiguous parts so that the largest part-sum is as small as possible. Return that sum.",
  [([7, 2, 5, 10, 8], 2), ([1, 2, 3, 4, 5], 2), ([1, 4, 4], 3), ([9], 1)],
  '''
def split_array(nums, k):
    def parts(cap):
        count, total = 1, 0
        for x in nums:
            if total + x > cap:
                count += 1
                total = 0
            total += x
        return count
    lo, hi = max(nums), sum(nums)
    while lo < hi:
        mid = (lo + hi) // 2
        if parts(mid) <= k:
            hi = mid
        else:
            lo = mid + 1
    return lo
''',
  ["'Smallest largest' almost always means binary search on the answer.", "For a fixed limit, fill each part greedily. How many parts did you need?"],
  "Greedy checks one limit in O(n), binary search picks the limit. Two simple ideas make a hard problem.",
  gen="[[R.randint(1, 10**6) for _ in range(40000)], 300]",
  brute='''
def split_array(nums, k):
    from itertools import combinations
    n = len(nums)
    return min(max(sum(nums[a:b]) for a, b in zip((0,) + c, c + (n,))) for c in combinations(range(1, n), k - 1))
''', fuzz="(lambda n: [[R.randint(1, 9) for _ in range(n)], R.randint(1, n)])(R.randint(1, 8))")
p("w4", "median_two", "Median of Two Sorted Arrays", 3, "a, b",
  "Both lists are sorted and at least one is not empty. Return the median of all the numbers together as a float. Target: O(log(min(n, m))).",
  [([1, 3], [2]), ([1, 2], [3, 4]), ([], [1]), ([2], []), ([1, 1, 1], [5, 6, 7, 8])],
  '''
def median_two(a, b):
    if len(a) > len(b):
        a, b = b, a
    n, m = len(a), len(b)
    half = (n + m + 1) // 2
    INF = float("inf")
    lo, hi = 0, n
    while True:
        i = (lo + hi) // 2
        j = half - i
        al = a[i - 1] if i else -INF
        ar = a[i] if i < n else INF
        bl = b[j - 1] if j else -INF
        br = b[j] if j < m else INF
        if al > br:
            hi = i - 1
        elif bl > ar:
            lo = i + 1
        elif (n + m) % 2:
            return float(max(al, bl))
        else:
            return (max(al, bl) + min(ar, br)) / 2
''',
  ["The median splits everything into a left half and a right half. How many of the left half come from a?", "Binary search that count. It is right when both left ends are <= the opposite right ends."],
  "Choosing i from the shorter list forces j. Infinity at the edges removes all the special cases.",
  brute="def median_two(a, b):\n    c = sorted(a + b); n = len(c)\n    return (c[n // 2] + c[(n - 1) // 2]) / 2",
  fuzz="[sorted(R.randint(0, 9) for _ in range(R.randint(0, 6))), sorted(R.randint(0, 9) for _ in range(R.randint(1, 6)))]")

# ── week 5 ───────────────────────────────────────────────────────────────────
p("w5", "subsets", "All Subsets", 1, "nums",
  "`nums` has distinct numbers. Return every subset, including the empty one. Any order.",
  [([1, 2, 3],), ([0],), ([],)],
  '''
def subsets(nums):
    out, path = [], []
    def go(i):
        if i == len(nums):
            out.append(path[:])
            return
        go(i + 1)
        path.append(nums[i])
        go(i + 1)
        path.pop()
    go(0)
    return out
''',
  ["Each number is either in or out. That is two branches per number."],
  "2^n leaves. This in-or-out tree is also how knapsack starts.", gen="[list(range(15))]", norm="groups",
  brute="def subsets(nums):\n    return [[x for i, x in enumerate(nums) if m >> i & 1] for m in range(1 << len(nums))]")
p("w5", "combination_sum", "Combination Sum", 2, "nums, target",
  "`nums` has distinct positive numbers. Return every combination that adds up to `target`. A number can be used many times. Any order.",
  [([2, 3, 6, 7], 7), ([2, 3, 5], 8), ([2], 1), ([7, 3, 2], 18)],
  '''
def combination_sum(nums, target):
    nums = sorted(nums)
    out, path = [], []
    def go(i, left):
        if left == 0:
            out.append(path[:])
            return
        for j in range(i, len(nums)):
            if nums[j] > left:
                break
            path.append(nums[j])
            go(j, left - nums[j])
            path.pop()
    go(0, target)
    return out
''',
  ["How do you stop [2, 3] and [3, 2] from both appearing?", "Never go back to an earlier number: pass the start index down."],
  "Passing j (not j + 1) allows reuse. Sorting lets `break` cut the whole rest of the loop.",
  gen="[[3, 5, 7, 11, 13, 17, 19], 75]", norm="groups")
p("w5", "word_search", "Word Search", 2, "board, word",
  "`board` is a list of strings. Return True if `word` can be spelled by moving up, down, left or right without reusing a cell.",
  [(["ABCE", "SFCS", "ADEE"], "ABCCED"), (["ABCE", "SFCS", "ADEE"], "SEE"), (["ABCE", "SFCS", "ADEE"], "ABCB"), (["A"], "A"), (["AB"], "BA")],
  '''
def word_search(board, word):
    R, C = len(board), len(board[0])
    used = set()
    def go(r, c, i):
        if board[r][c] != word[i] or (r, c) in used:
            return False
        if i == len(word) - 1:
            return True
        used.add((r, c))
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < R and 0 <= nc < C and go(nr, nc, i + 1):
                return True
        used.discard((r, c))
        return False
    return any(go(r, c, 0) for r in range(R) for c in range(C))
''',
  ["Try every cell as the start. Mark a cell while you stand on it, unmark it when you leave."],
  "Forgetting to unmark is the classic bug: a dead end would then block paths that are fine.",
  gen="[['AAAAA', 'AAAAA', 'AAAAA', 'AAAAA'], 'AAAAAAAAB']")
p("w5", "n_queens", "N-Queens", 3, "n",
  "Return how many ways `n` queens fit on an n x n board so that none attacks another.",
  [(1,), (2,), (4,), (5,), (6,)],
  '''
def n_queens(n):
    cols, d1, d2 = set(), set(), set()
    def go(r):
        if r == n:
            return 1
        ways = 0
        for c in range(n):
            if c in cols or r + c in d1 or r - c in d2:
                continue
            cols.add(c); d1.add(r + c); d2.add(r - c)
            ways += go(r + 1)
            cols.remove(c); d1.remove(r + c); d2.remove(r - c)
        return ways
    return go(0)
''',
  ["One queen per row, so you only choose a column.", "All cells on one diagonal share r + c. On the other direction they share r - c."],
  "Three sets make each attack check O(1), and bad branches die before they grow.",
  gen="[8]",
  brute='''
def n_queens(n):
    from itertools import permutations
    return sum(len({r + c for r, c in enumerate(q)}) == n == len({r - c for r, c in enumerate(q)}) for q in permutations(range(n)))
''')
p("w5", "sudoku", "Sudoku Solver", 3, "grid",
  "`grid` is a 9 x 9 list of lists with 0 for empty cells and exactly one solution. Return the solved grid.",
  [([[5, 3, 0, 0, 7, 0, 0, 0, 0], [6, 0, 0, 1, 9, 5, 0, 0, 0], [0, 9, 8, 0, 0, 0, 0, 6, 0],
     [8, 0, 0, 0, 6, 0, 0, 0, 3], [4, 0, 0, 8, 0, 3, 0, 0, 1], [7, 0, 0, 0, 2, 0, 0, 0, 6],
     [0, 6, 0, 0, 0, 0, 2, 8, 0], [0, 0, 0, 4, 1, 9, 0, 0, 5], [0, 0, 0, 0, 8, 0, 0, 7, 9]],)],
  '''
def sudoku(grid):
    g = [row[:] for row in grid]
    rows = [set() for _ in range(9)]
    cols = [set() for _ in range(9)]
    boxes = [set() for _ in range(9)]
    empty = []
    for r in range(9):
        for c in range(9):
            v = g[r][c]
            if v:
                rows[r].add(v); cols[c].add(v); boxes[r // 3 * 3 + c // 3].add(v)
            else:
                empty.append((r, c))
    def options(r, c):
        b = r // 3 * 3 + c // 3
        return [v for v in range(1, 10) if v not in rows[r] and v not in cols[c] and v not in boxes[b]]
    def go():
        if not empty:
            return True
        k = min(range(len(empty)), key=lambda i: len(options(*empty[i])))
        r, c = empty.pop(k)
        b = r // 3 * 3 + c // 3
        for v in options(r, c):
            g[r][c] = v
            rows[r].add(v); cols[c].add(v); boxes[b].add(v)
            if go():
                return True
            rows[r].remove(v); cols[c].remove(v); boxes[b].remove(v)
        g[r][c] = 0
        empty.insert(k, (r, c))
        return False
    go()
    return g
''',
  ["Keep a set of used digits for each row, column and box.", "Fill the cell with the fewest options first. That one choice makes it fast."],
  "Trying the tightest cell first finds contradictions early, so the tree stays tiny.")

# ── week 6 ───────────────────────────────────────────────────────────────────
p("w6", "merge_intervals", "Merge Intervals", 1, "intervals",
  "Merge all overlapping `[start, end]` intervals (touching counts) and return them sorted by start.",
  [([[1, 3], [2, 6], [8, 10], [15, 18]],), ([[1, 4], [4, 5]],), ([[1, 4], [2, 3]],), ([[5, 6], [1, 2]],)],
  '''
def merge_intervals(intervals):
    out = []
    for s, e in sorted(intervals):
        if out and s <= out[-1][1]:
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    return out
''',
  ["Sort by start. When does the next one join the last one?", "Watch out for an interval that sits completely inside the previous one."],
  "After sorting, only the last merged interval can overlap the next. The max handles the nested case.",
  gen="[[[s, s + R.randint(0, 20)] for s in (R.randint(0, 10**6) for _ in range(60000))]]")
p("w6", "max_meetings", "Most Meetings in One Room", 2, "meetings",
  "Each meeting is `[start, end]`. Return the most meetings you can attend without overlap. One may start exactly when another ends.",
  [([[1, 3], [2, 4], [3, 5]],), ([[1, 10], [2, 3], [4, 5]],), ([[1, 2]],), ([[1, 5], [2, 6], [3, 7]],)],
  '''
def max_meetings(meetings):
    count, free = 0, float("-inf")
    for s, e in sorted(meetings, key=lambda m: m[1]):
        if s >= free:
            count += 1
            free = e
    return count
''',
  ["Sort by start, by length or by end? Try to break each one with a small example.", "The meeting that ends first leaves the most room for the rest."],
  "Exchange argument: swap any best plan's first meeting for the one that ends earliest and nothing gets worse.",
  gen="[[[s, s + R.randint(1, 500)] for s in (R.randint(0, 10**6) for _ in range(60000))]]",
  brute='''
def max_meetings(meetings):
    best = 0
    for m in range(1 << len(meetings)):
        c = sorted(x for i, x in enumerate(meetings) if m >> i & 1)
        if all(c[i][1] <= c[i + 1][0] for i in range(len(c) - 1)): best = max(best, len(c))
    return best
''', fuzz="[[[s, s + R.randint(1, 5)] for s in (R.randint(0, 9) for _ in range(R.randint(1, 8)))]]")
p("w6", "min_jumps", "Jump Game", 2, "nums",
  "You start at index 0 and `nums[i]` is the longest jump from i. The end is always reachable. Return the fewest jumps to the last index.",
  [([2, 3, 1, 1, 4],), ([2, 3, 0, 1, 4],), ([0],), ([1, 1, 1],)],
  '''
def min_jumps(nums):
    jumps = end = far = 0
    for i in range(len(nums) - 1):
        far = max(far, i + nums[i])
        if i == end:
            jumps += 1
            end = far
    return jumps
''',
  ["Which cells can you reach with 1 jump? With 2? They form growing ranges."],
  "A BFS where each level is a range, so it needs no queue at all. O(n).",
  gen="[[R.randint(1, 9) for _ in range(150000)]]",
  brute='''
def min_jumps(nums):
    n = len(nums); d = [0] + [10**9] * (n - 1)
    for i in range(n):
        for j in range(i + 1, min(n, i + nums[i] + 1)): d[j] = min(d[j], d[i] + 1)
    return d[-1]
''', fuzz="[[R.randint(1, 4) for _ in range(R.randint(1, 10))]]")
p("w6", "running_median", "Running Median", 3, "nums",
  "After each number arrives, record the median of everything so far. Return the list of medians as floats.",
  [([1, 2, 3],), ([5, 15, 1, 3],), ([2],), ([4, 4, 4, 1],)],
  '''
def running_median(nums):
    import heapq
    low, high = [], []          # low is a max-heap (negated), high a min-heap
    out = []
    for x in nums:
        heapq.heappush(low, -x)
        heapq.heappush(high, -heapq.heappop(low))
        if len(high) > len(low):
            heapq.heappush(low, -heapq.heappop(high))
        out.append(float(-low[0]) if len(low) > len(high) else (high[0] - low[0]) / 2)
    return out
''',
  ["You only ever need the middle. Keep the small half and the big half apart.", "A max-heap for the small half, a min-heap for the big half, sizes within 1."],
  "Pushing through the other heap first guarantees every small number is <= every big one.",
  gen="[[R.randint(0, 10**6) for _ in range(50000)]]",
  brute='''
def running_median(nums):
    out = []
    for i in range(1, len(nums) + 1):
        c = sorted(nums[:i]); out.append((c[i // 2] + c[(i - 1) // 2]) / 2)
    return out
''', fuzz="[[R.randint(-9, 9) for _ in range(R.randint(1, 10))]]")
p("w6", "schedule_courses", "Course Deadlines", 3, "courses",
  "Each course is `[days, deadline]`. You take one at a time starting from day 0, and each must finish by its deadline. Return the most courses you can finish.",
  [([[100, 200], [200, 1300], [1000, 1250], [2000, 3200]],), ([[1, 2]],), ([[3, 2], [4, 3]],), ([[5, 5], [4, 6], [2, 6]],)],
  '''
def schedule_courses(courses):
    import heapq
    taken, day = [], 0
    for days, deadline in sorted(courses, key=lambda c: c[1]):
        day += days
        heapq.heappush(taken, -days)
        if day > deadline:
            day += heapq.heappop(taken)     # drop the longest
    return len(taken)
''',
  ["Go through them by deadline. When you run late, which course do you regret most?", "Take it anyway, then drop the longest one so far."],
  "Greedy with regret: a heap lets you undo the worst past choice in O(log n). It shows up in many hard greedy problems.",
  gen="[[[R.randint(1, 1000), R.randint(1, 10**6)] for _ in range(50000)]]",
  brute='''
def schedule_courses(courses):
    from itertools import combinations
    a = sorted(courses, key=lambda c: c[1])
    for k in range(len(a), 0, -1):
        for c in combinations(a, k):
            t = 0; ok = True
            for d, e in c:
                t += d; ok = ok and t <= e
            if ok: return k
    return 0
''', fuzz="[[[R.randint(1, 6), R.randint(1, 15)] for _ in range(R.randint(1, 8))]]")
