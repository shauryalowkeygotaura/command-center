"""CP50 weeks 7-12. See build.py for the record format."""

WEEKS = [
    dict(
        id="w7", n=7, title="Graphs: BFS & DFS", tag="explore without repeating",
        notes="""A graph is things plus connections. A grid is a graph too: each cell connects to its neighbours.

**BFS** (queue) visits in order of distance, so it gives shortest paths when every step costs the same. **DFS** (stack or recursion) is for "can I reach", components and cycles.

**Topological order:** repeatedly take a node with nothing left before it. If you get stuck, there is a cycle.

**The hidden graph:** if a problem has states and moves, the states are nodes. Word Ladder never says "graph".

**Trap:** mark a node as visited when you *add* it to the queue, not when you take it out. Otherwise it gets added many times.""",
        template="""from collections import deque
dist = {start: 0}
q = deque([start])
while q:
    u = q.popleft()
    for v in graph[u]:
        if v not in dist:          # mark on push
            dist[v] = dist[u] + 1
            q.append(v)""",
    ),
    dict(
        id="w8", n=8, title="Weighted graphs & union-find", tag="cheapest way there",
        notes="""**Dijkstra:** BFS with a heap, for non-negative weights. The first time a node is popped, its distance is final.

**Bellman-Ford:** handles negative edges. Relax every edge n - 1 times. If something still improves after that, there is a negative cycle.

**Union-find (DSU):** answers "are these two connected?" while edges keep arriving. Kruskal's minimum spanning tree is just sorted edges plus DSU.

**Low-link (Tarjan):** one DFS finds the bridges, the edges whose removal splits the graph.

**Trap:** in Dijkstra, skip stale heap entries (`if d > dist[u]: continue`) or it slows to a crawl.""",
        template="""parent = list(range(n))
def find(x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]   # shortcut
        x = parent[x]
    return x
# union: parent[find(a)] = find(b)""",
    ),
    dict(
        id="w9", n=9, title="Dynamic programming I", tag="never solve the same thing twice",
        notes="""DP is recursion that remembers. Three questions, in this order:

1. **State:** what does `dp[i]` mean? Say it as one full English sentence.
2. **Transition:** what was the last choice? Try every option for it.
3. **Base case:** what is the smallest version you know by heart?

**Spot it:** "how many ways", "minimum cost", "longest", where a greedy choice fails.

**Trap:** most wrong DPs have a vague state. "The best up to i" and "the best *ending exactly at* i" are different tables. Write the sentence first.""",
        template="""# dp[i] = <one full sentence>
dp = [BASE] * (n + 1)
for i in range(1, n + 1):
    dp[i] = best(dp[j] + cost for each last choice)
return dp[n]""",
    ),
    dict(
        id="w10", n=10, title="Dynamic programming II", tag="two dimensions, intervals, bitmasks",
        notes="""**Two sequences:** `dp[i][j]` = the answer for the first i of one and the first j of the other.

**Knapsack:** `dp[w]` = the best value with capacity w. Loop w *downwards* to use each item once, upwards to reuse items.

**Interval DP:** `dp[l][r]`, solved short to long. Ask what happens *last* in the interval, not first.

**Bitmask DP:** n of about 20 or less means a subset fits in one integer. `dp[mask][last]` solves travelling salesman in 2^n x n² instead of n!.

**Python tip:** keep only the previous row, and use local variables inside hot loops.""",
        template="""for mask in range(1 << n):
    for last in range(n):
        if dp[mask][last] == INF: continue
        for nxt in range(n):
            if mask >> nxt & 1: continue
            m2 = mask | 1 << nxt
            dp[m2][nxt] = min(dp[m2][nxt],
                              dp[mask][last] + d[last][nxt])""",
    ),
    dict(
        id="w11", n=11, title="Strings & number theory", tag="tools that look like magic",
        notes="""**KMP:** when a match fails, the prefix table says how much of it you can keep. You never move backwards in the text.

**Tries:** a tree of characters, or of bits. Maximum XOR is a trie walk that always tries to take the opposite bit.

**Modular arithmetic:** `pow(a, b, m)` is built in and fast. Division mod a prime p means multiplying by `pow(x, p - 2, p)`.

**Sieve:** all the primes up to a few million in well under a second.

**Matrix power:** any fixed linear recurrence (like Fibonacci) reaches its n-th term in O(log n).

**Trap:** precompute factorials once. Recomputing nCr from scratch for every query is the usual time-limit failure.""",
        template="""MOD = 10**9 + 7
fact = [1] * (N + 1)
for i in range(1, N + 1):
    fact[i] = fact[i - 1] * i % MOD
def ncr(n, r):
    return fact[n] * pow(fact[r] * fact[n - r], MOD - 2, MOD) % MOD""",
    ),
    dict(
        id="w12", n=12, title="Range queries & trees", tag="answer 100,000 questions fast",
        notes="""When the array changes *between* questions, prefix sums break. These do not:

**Fenwick tree (BIT):** prefix sums with updates, O(log n) each, in about eight lines. Learn it by heart.

**Segment tree:** the same speed for anything you can combine: min, max, gcd, "best subarray". Each node stores the answer for its range.

**Offline trick:** you are allowed to read every query first and answer them in a better order.

**Binary lifting:** store each node's 1st, 2nd, 4th, 8th ... ancestor. Any jump is then log n hops, which gives you the lowest common ancestor.

**Trap:** Fenwick trees are 1-indexed. Index 0 loops forever.""",
        template="""tree = [0] * (n + 1)
def add(i, v):                 # i is 1-based
    while i <= n:
        tree[i] += v
        i += i & -i
def prefix(i):                 # sum of the first i
    s = 0
    while i:
        s += tree[i]
        i -= i & -i
    return s""",
    ),
]

P = []


def p(week, id, title, diff, args, ask, tests, sol, hints, why, gen=None, brute=None, norm=None, fuzz=None):
    P.append(dict(week=week, id=id, title=title, diff=diff, args=args, ask=ask, tests=tests, sol=sol,
                  hints=hints, why=why, gen=gen, brute=brute, norm=norm, fuzz=fuzz))


# ── week 7 ───────────────────────────────────────────────────────────────────
p("w7", "count_islands", "Number of Islands", 1, "grid",
  "`grid` is a list of lists of 0 (water) and 1 (land). Return how many groups of land are connected up, down, left or right.",
  [([[1, 1, 0], [0, 1, 0], [1, 0, 1]],), ([[0]],), ([[1]],), ([[1, 0, 1, 0, 1]],)],
  '''
def count_islands(grid):
    R, C = len(grid), len(grid[0])
    seen = set()
    count = 0
    for r in range(R):
        for c in range(C):
            if grid[r][c] and (r, c) not in seen:
                count += 1
                seen.add((r, c))
                stack = [(r, c)]
                while stack:
                    y, x = stack.pop()
                    for a, b in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                        if 0 <= a < R and 0 <= b < C and grid[a][b] and (a, b) not in seen:
                            seen.add((a, b))
                            stack.append((a, b))
    return count
''',
  ["Each time you find land you have not seen, that is a new island. Then flood all of it."],
  "Every cell is entered once: O(R x C). An explicit stack avoids Python's recursion limit.",
  gen="[[[int(R.random() < 0.6) for _ in range(250)] for _ in range(250)]]")
p("w7", "maze", "Shortest Path in a Maze", 1, "maze",
  "`maze` is a list of strings: `.` is open, `#` is a wall. Return the fewest steps from the top-left to the bottom-right (4 directions), or -1.",
  [(["..#", "#..", "#.."],), (["."],), ([".#", "#."],), (["...", ".#.", "..."],), (["#."],)],
  '''
def maze(maze):
    from collections import deque
    R, C = len(maze), len(maze[0])
    if maze[0][0] == "#" or maze[-1][-1] == "#":
        return -1
    dist = {(0, 0): 0}
    q = deque([(0, 0)])
    while q:
        r, c = q.popleft()
        if (r, c) == (R - 1, C - 1):
            return dist[r, c]
        for a, b in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= a < R and 0 <= b < C and maze[a][b] == "." and (a, b) not in dist:
                dist[a, b] = dist[r, c] + 1
                q.append((a, b))
    return -1
''',
  ["Every step costs 1, so BFS finds the shortest path. Check the start and end cells first."],
  "BFS reaches cells in order of distance. The first arrival at the exit is the best one.",
  gen="[['.' * 250 for _ in range(250)]]")
p("w7", "course_order", "Course Order", 2, "n, prereqs",
  "Courses are 0 to n - 1 and `[a, b]` means b must come before a. Return the order that always takes the smallest available course next, or `[]` if it is impossible.",
  [(2, [[1, 0]]), (2, [[1, 0], [0, 1]]), (4, [[1, 0], [2, 0], [3, 1], [3, 2]]), (3, []), (3, [[0, 2]])],
  '''
def course_order(n, prereqs):
    import heapq
    after = [[] for _ in range(n)]
    left = [0] * n
    for a, b in prereqs:
        after[b].append(a)
        left[a] += 1
    ready = [i for i in range(n) if left[i] == 0]
    heapq.heapify(ready)
    out = []
    while ready:
        u = heapq.heappop(ready)
        out.append(u)
        for v in after[u]:
            left[v] -= 1
            if left[v] == 0:
                heapq.heappush(ready, v)
    return out if len(out) == n else []
''',
  ["Which courses can you take right now? What changes after you take one?", "Count the unmet prerequisites of each course. 'Smallest available' means a heap."],
  "Kahn's algorithm. If some courses are never ready, they are waiting on each other in a cycle.",
  gen="[40000, [[i, R.randint(0, i - 1)] for i in range(1, 40000)]]")
p("w7", "is_bipartite", "Two Teams", 2, "n, edges",
  "People 0 to n - 1; each edge `[a, b]` is a pair who refuse to share a team. Return True if everyone fits into two teams.",
  [(4, [[0, 1], [1, 2], [2, 3], [3, 0]]), (3, [[0, 1], [1, 2], [2, 0]]), (3, []), (5, [[0, 1], [2, 3], [3, 4], [4, 2]])],
  '''
def is_bipartite(n, edges):
    g = [[] for _ in range(n)]
    for a, b in edges:
        g[a].append(b)
        g[b].append(a)
    team = [None] * n
    for s in range(n):
        if team[s] is not None:
            continue
        team[s] = 0
        stack = [s]
        while stack:
            u = stack.pop()
            for v in g[u]:
                if team[v] is None:
                    team[v] = 1 - team[u]
                    stack.append(v)
                elif team[v] == team[u]:
                    return False
    return True
''',
  ["Put one person in team 0. Everyone they refuse is forced. Keep going until something clashes.", "The graph can be in several pieces, so start again from every uncoloured person."],
  "It works exactly when there is no odd cycle. Forgetting the separate pieces is the usual wrong answer.",
  gen="[40000, [[i, i + 1] for i in range(39999)]]")
p("w7", "word_ladder", "Word Ladder", 3, "start, goal, words",
  "Change one letter at a time, and every step (including `goal`) must be in `words`. Return how many words are in the shortest chain from `start` to `goal`, counting both, or 0.",
  [("hit", "cog", ["hot", "dot", "dog", "lot", "log", "cog"]), ("hit", "cog", ["hot", "dot", "dog", "lot", "log"]), ("a", "c", ["a", "b", "c"])],
  '''
def word_ladder(start, goal, words):
    from collections import deque
    left = set(words)
    left.discard(start)
    q = deque([(start, 1)])
    while q:
        w, d = q.popleft()
        if w == goal:
            return d
        for i in range(len(w)):
            for ch in "abcdefghijklmnopqrstuvwxyz":
                v = w[:i] + ch + w[i + 1:]
                if v in left:
                    left.remove(v)
                    q.append((v, d + 1))
    return 0
''',
  ["Words are nodes and one-letter changes are edges. So what gives the shortest chain?", "Comparing all pairs of words is slow. Generate the 26 x length neighbours instead."],
  "Removing a word from the set the moment it is queued doubles as the visited check.",
  gen="['aaaa', 'zzzz', [a + b + c + 'a' for a in 'abcdefghijklmz' for b in 'abcdefghijklmz' for c in 'abcdefghijklmz'] + ['zzzz']]")

# ── week 8 ───────────────────────────────────────────────────────────────────
p("w8", "dijkstra", "Dijkstra", 2, "n, edges, src",
  "Undirected graph with nodes 0 to n - 1 and edges `[a, b, w]`, w >= 0. Return the list of shortest distances from `src`, with -1 for unreachable nodes.",
  [(4, [[0, 1, 1], [1, 2, 2], [0, 2, 5]], 0), (1, [], 0), (3, [[0, 1, 4], [1, 2, 0]], 2), (3, [[0, 1, 9], [0, 1, 3]], 0)],
  '''
def dijkstra(n, edges, src):
    import heapq
    g = [[] for _ in range(n)]
    for a, b, w in edges:
        g[a].append((b, w))
        g[b].append((a, w))
    INF = float("inf")
    dist = [INF] * n
    dist[src] = 0
    heap = [(0, src)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for v, w in g[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(heap, (d + w, v))
    return [-1 if d == INF else d for d in dist]
''',
  ["BFS, but always expand the closest node. Which structure hands you the smallest?", "Push (distance, node). A node can be in the heap several times: skip the stale ones."],
  "With no negative weights, nothing you find later can beat the closest node, so its distance is final.",
  gen="[20000, [[R.randint(0, 19999), R.randint(0, 19999), R.randint(0, 1000)] for _ in range(60000)], 0]",
  brute='''
def dijkstra(n, edges, src):
    d = [10**18] * n; d[src] = 0
    for _ in range(n):
        for a, b, w in edges:
            d[b] = min(d[b], d[a] + w); d[a] = min(d[a], d[b] + w)
    return [-1 if x >= 10**17 else x for x in d]
''', fuzz="[6, [[R.randint(0, 5), R.randint(0, 5), R.randint(0, 9)] for _ in range(R.randint(0, 9))], R.randint(0, 5)]")
p("w8", "min_spanning", "Cheapest Network", 2, "n, edges",
  "Edges are `[a, b, cost]`. Return the smallest total cost that connects all n nodes, or -1 if that is impossible.",
  [(4, [[0, 1, 1], [1, 2, 2], [2, 3, 3], [0, 3, 10]]), (3, [[0, 1, 5]]), (1, []), (3, [[0, 1, 1], [1, 2, 1], [0, 2, 1]])],
  '''
def min_spanning(n, edges):
    parent = list(range(n))
    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    total = used = 0
    for a, b, w in sorted(edges, key=lambda e: e[2]):
        a, b = find(a), find(b)
        if a != b:
            parent[a] = b
            total += w
            used += 1
    return total if used == n - 1 else -1
''',
  ["Take the cheapest edge first. When should you skip one?", "Skip it if both ends are already connected. Union-find answers that almost instantly."],
  "Kruskal's algorithm. A finished tree has exactly n - 1 edges, which is also your check for 'impossible'.",
  gen="[20000, [[i, R.randint(0, i - 1), R.randint(1, 10**6)] for i in range(1, 20000)] + [[R.randint(0, 19999), R.randint(0, 19999), R.randint(1, 10**6)] for _ in range(40000)]]",
  brute='''
def min_spanning(n, edges):
    from itertools import combinations
    best = -1
    for c in combinations(edges, n - 1):
        s = list(range(n))
        for a, b, _ in c:
            x, y = s[a], s[b]; s = [y if v == x else v for v in s]
        if len(set(s)) == 1:
            t = sum(e[2] for e in c); best = t if best < 0 else min(best, t)
    return best
''', fuzz="[4, [[R.randint(0, 3), R.randint(0, 3), R.randint(1, 9)] for _ in range(R.randint(0, 7))]]")
p("w8", "cheapest_flight", "Cheapest Flight, Few Stops", 2, "n, flights, src, dst, k",
  "Flights are one-way `[from, to, price]`. Return the cheapest price from `src` to `dst` with at most `k` stops in between, or -1.",
  [(4, [[0, 1, 100], [1, 2, 100], [2, 0, 100], [1, 3, 600], [2, 3, 200]], 0, 3, 1), (3, [[0, 1, 100], [1, 2, 100], [0, 2, 500]], 0, 2, 1),
   (3, [[0, 1, 100], [1, 2, 100], [0, 2, 500]], 0, 2, 0), (2, [], 0, 1, 3)],
  '''
def cheapest_flight(n, flights, src, dst, k):
    INF = float("inf")
    cost = [INF] * n
    cost[src] = 0
    for _ in range(k + 1):
        nxt = cost[:]
        for a, b, w in flights:
            if cost[a] + w < nxt[b]:
                nxt[b] = cost[a] + w
        cost = nxt
    return -1 if cost[dst] == INF else cost[dst]
''',
  ["At most k stops means at most k + 1 flights. What is the best price using 1 flight? 2 flights?", "Read from the old list and write to a copy, or one round will use several flights."],
  "Bellman-Ford stopped early. Copying the list is the entire trick.",
  gen="[200, [[R.randint(0, 199), R.randint(0, 199), R.randint(1, 1000)] for _ in range(5000)], 0, 199, 60]")
p("w8", "negative_cycle", "Free Money", 3, "n, edges",
  "Directed edges `[a, b, w]`, and w can be negative. Return True if some cycle has a negative total (you could go around it forever for profit).",
  [(3, [[0, 1, 1], [1, 2, -3], [2, 0, 1]]), (3, [[0, 1, 1], [1, 2, -1], [2, 0, 1]]), (2, []), (4, [[0, 1, 5], [2, 3, -2], [3, 2, 1]]), (1, [[0, 0, -1]])],
  '''
def negative_cycle(n, edges):
    dist = [0] * n              # as if a free edge reached every node
    for _ in range(n):
        changed = False
        for a, b, w in edges:
            if dist[a] + w < dist[b]:
                dist[b] = dist[a] + w
                changed = True
        if not changed:
            return False
    return True
''',
  ["The shortest path visits each node at most once, so it has at most n - 1 edges. What if round n still improves something?", "The cycle may not be reachable from node 0. Start with every distance at 0."],
  "Starting everything at 0 is like adding one extra source with a free edge to each node.",
  gen="[600, [[i, (i + 1) % 600, 1] for i in range(600)] + [[R.randint(0, 599), R.randint(0, 599), 700] for _ in range(1500)]]",
  brute='''
def negative_cycle(n, edges):
    d = [[10**9] * n for _ in range(n)]
    for i in range(n): d[i][i] = 0
    for a, b, w in edges: d[a][b] = min(d[a][b], w)
    for k in range(n):
        for i in range(n):
            for j in range(n): d[i][j] = min(d[i][j], d[i][k] + d[k][j])
    return any(d[i][i] < 0 for i in range(n))
''', fuzz="[4, [[R.randint(0, 3), R.randint(0, 3), R.randint(-3, 6)] for _ in range(R.randint(0, 7))]]")
p("w8", "bridges", "Critical Connections", 3, "n, edges",
  "Undirected, connected, no repeated edges. Return every edge whose removal disconnects the graph, as `[small, big]` pairs in any order.",
  [(4, [[0, 1], [1, 2], [2, 0], [1, 3]]), (2, [[0, 1]]), (3, [[0, 1], [1, 2], [2, 0]]), (5, [[0, 1], [1, 2], [2, 3], [3, 4]])],
  '''
def bridges(n, edges):
    g = [[] for _ in range(n)]
    for a, b in edges:
        g[a].append(b)
        g[b].append(a)
    order = [-1] * n
    low = [0] * n
    out = []
    order[0] = 0
    clock = 1
    stack = [(0, -1, iter(g[0]))]
    while stack:
        u, par, it = stack[-1]
        for v in it:
            if v == par:
                continue
            if order[v] == -1:
                order[v] = low[v] = clock
                clock += 1
                stack.append((v, u, iter(g[v])))
                break
            low[u] = min(low[u], order[v])
        else:
            stack.pop()
            if par != -1:
                low[par] = min(low[par], low[u])
                if low[u] > order[par]:
                    out.append([min(u, par), max(u, par)])
    return out
''',
  ["In a DFS tree, an edge is safe if something below it can climb back above it another way.", "Track low[u]: the earliest node reachable from u's subtree. Edge par-u is a bridge if low[u] > order[par]."],
  "One DFS, O(n + m). The recursive version is shorter; this one survives a path of 100,000 nodes.",
  gen="[30000, [[i, i + 1] for i in range(29999)] + [[i, i + 5] for i in range(0, 29000, 50)]]", norm="groups",
  brute='''
def bridges(n, edges):
    out = []
    for e in edges:
        s = {0}; ch = True
        while ch:
            ch = False
            for f in edges:
                if f != e and (f[0] in s) != (f[1] in s): s |= set(f); ch = True
        if len(s) < n: out.append([min(e), max(e)])
    return out
''', fuzz="[6, [list(x) for x in {(R.randint(0, i - 1), i) for i in range(1, 6)} | {tuple(sorted(R.sample(range(6), 2))) for _ in range(R.randint(0, 3))}]]")

# ── week 9 ───────────────────────────────────────────────────────────────────
p("w9", "max_subarray", "Maximum Subarray", 1, "nums",
  "Return the largest sum of any non-empty contiguous subarray.",
  [([-2, 1, -3, 4, -1, 2, 1, -5, 4],), ([1],), ([-3, -1, -2],), ([5, 4, -1, 7, 8],)],
  '''
def max_subarray(nums):
    best = cur = nums[0]
    for x in nums[1:]:
        cur = max(x, cur + x)
        best = max(best, cur)
    return best
''',
  ["Let cur be the best sum that ends exactly here. You either extend the last one or start fresh."],
  "Kadane's algorithm: a DP that only needs its last value. Starting from nums[0] handles all-negative lists.",
  gen="[[R.randint(-1000, 1000) for _ in range(200000)]]",
  brute="def max_subarray(nums):\n    n = len(nums)\n    return max(sum(nums[i:j]) for i in range(n) for j in range(i + 1, n + 1))",
  fuzz="[[R.randint(-9, 9) for _ in range(R.randint(1, 10))]]")
p("w9", "rob", "House Robber", 1, "nums",
  "Pick numbers with the largest total, but never two neighbours. Return that total (0 for an empty list).",
  [([1, 2, 3, 1],), ([2, 7, 9, 3, 1],), ([],), ([5],), ([2, 1, 1, 2],)],
  '''
def rob(nums):
    skip = take = 0
    for x in nums:
        skip, take = max(skip, take), skip + x
    return max(skip, take)
''',
  ["At each house there are two options: skip it, or take it and skip the one before."],
  "Two states, updated at the same time. The tuple assignment is what keeps it correct.",
  gen="[[R.randint(0, 1000) for _ in range(150000)]]",
  brute='''
def rob(nums):
    n = len(nums)
    return max(sum(nums[i] for i in range(n) if m >> i & 1) for m in range(1 << n) if not m & m >> 1)
''', fuzz="[[R.randint(0, 9) for _ in range(R.randint(0, 10))]]")
p("w9", "coin_change", "Coin Change", 2, "coins, amount",
  "Return the fewest coins that add up to `amount` (each coin can be reused), or -1 if it is impossible.",
  [([1, 2, 5], 11), ([2], 3), ([1], 0), ([1, 3, 4], 6), ([9, 6, 5, 1], 11)],
  '''
def coin_change(coins, amount):
    INF = float("inf")
    dp = [0] + [INF] * amount
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a and dp[a - c] + 1 < dp[a]:
                dp[a] = dp[a - c] + 1
    return -1 if dp[amount] == INF else dp[amount]
''',
  ["Greedy (biggest coin first) fails on [1, 3, 4] for 6. Try it.", "dp[a] = fewest coins that make exactly a. What was the last coin?"],
  "Trying every last coin is all a DP is. O(amount x coins).",
  gen="[[7, 13, 29, 101, 250], 30000]")
p("w9", "decode_ways", "Decode Ways", 2, "s",
  "A=1, B=2 ... Z=26. Return how many ways the digit string `s` can be decoded. '12' is 'AB' or 'L', so 2. '06' is not valid.",
  [("12",), ("226",), ("06",), ("10",), ("2101",), ("0",), ("100",)],
  '''
def decode_ways(s):
    prev, cur = 0, 1
    for i, ch in enumerate(s):
        ways = cur if ch != "0" else 0
        if i and "10" <= s[i - 1:i + 1] <= "26":
            ways += prev
        prev, cur = cur, ways
    return cur
''',
  ["The last letter used either one digit or two. When is each one allowed?"],
  "It is climbing stairs with rules. Zeros are where every wrong solution breaks, so test '10', '06' and '100'.",
  gen="[''.join(R.choice('12') for _ in range(5000))]",
  brute='''
def decode_ways(s):
    if not s: return 1
    if s[0] == "0": return 0
    return decode_ways(s[1:]) + (decode_ways(s[2:]) if len(s) > 1 and int(s[:2]) <= 26 else 0)
''', fuzz="[''.join(R.choice('01236') for _ in range(R.randint(1, 9)))]")
p("w9", "lis", "Longest Increasing Subsequence", 3, "nums",
  "Return the length of the longest strictly increasing subsequence (keep the order, you may skip elements). The O(n²) DP is too slow here: aim for O(n log n).",
  [([10, 9, 2, 5, 3, 7, 101, 18],), ([0, 1, 0, 3, 2, 3],), ([7, 7, 7],), ([],), ([4, 5, 1, 2, 3],)],
  '''
def lis(nums):
    from bisect import bisect_left
    tails = []
    for x in nums:
        i = bisect_left(tails, x)
        if i == len(tails):
            tails.append(x)
        else:
            tails[i] = x
    return len(tails)
''',
  ["Write the O(n²) DP first: dp[i] = the longest one ending at i.", "For each length, keep only the smallest possible last value. That list stays sorted, so you can binary search it."],
  "tails is not the subsequence itself, only the best endings. bisect_left makes it strict; bisect_right would allow equal values.",
  gen="[[R.randint(0, 10**6) for _ in range(60000)]]",
  brute='''
def lis(nums):
    d = []
    for i, x in enumerate(nums): d.append(1 + max([d[j] for j in range(i) if nums[j] < x] or [0]))
    return max(d or [0])
''', fuzz="[[R.randint(0, 9) for _ in range(R.randint(0, 11))]]")

# ── week 10 ──────────────────────────────────────────────────────────────────
p("w10", "knapsack", "0/1 Knapsack", 2, "weights, values, cap",
  "Item i has a weight and a value, and can be taken at most once. Return the largest total value with total weight <= `cap`.",
  [([1, 3, 4, 5], [1, 4, 5, 7], 7), ([2], [9], 1), ([1, 1, 1], [5, 6, 7], 2), ([], [], 10)],
  '''
def knapsack(weights, values, cap):
    dp = [0] * (cap + 1)
    for w, v in zip(weights, values):
        for c in range(cap, w - 1, -1):
            if dp[c - w] + v > dp[c]:
                dp[c] = dp[c - w] + v
    return dp[cap]
''',
  ["dp[c] = the best value with capacity c, using the items so far.", "Which direction should c go so that an item cannot be used twice?"],
  "Going down, dp[c - w] is still from before this item. Going up, the same code solves the version with unlimited items.",
  gen="[[R.randint(1, 100) for _ in range(100)], [R.randint(1, 1000) for _ in range(100)], 5000]",
  brute='''
def knapsack(weights, values, cap):
    n = len(weights); best = 0
    for m in range(1 << n):
        if sum(weights[i] for i in range(n) if m >> i & 1) <= cap:
            best = max(best, sum(values[i] for i in range(n) if m >> i & 1))
    return best
''', fuzz="(lambda n: [[R.randint(1, 6) for _ in range(n)], [R.randint(1, 9) for _ in range(n)], R.randint(0, 15)])(R.randint(0, 8))")
p("w10", "lcs", "Longest Common Subsequence", 2, "a, b",
  "Return the length of the longest subsequence that appears in both strings.",
  [("abcde", "ace"), ("abc", "abc"), ("abc", "xyz"), ("", "a"), ("bsbininm", "jmjkbkjkv")],
  '''
def lcs(a, b):
    prev = [0] * (len(b) + 1)
    for x in a:
        cur = [0]
        for j, y in enumerate(b):
            cur.append(prev[j] + 1 if x == y else max(prev[j + 1], cur[j]))
        prev = cur
    return prev[-1]
''',
  ["Compare the last letters. If they match, use both. If not, at least one is useless."],
  "Every two-string DP has this shape. Keeping only two rows saves a lot of memory.",
  gen="[''.join(R.choice('abcd') for _ in range(1200)), ''.join(R.choice('abcd') for _ in range(1200))]",
  brute='''
def lcs(a, b):
    if not a or not b: return 0
    if a[-1] == b[-1]: return 1 + lcs(a[:-1], b[:-1])
    return max(lcs(a[:-1], b), lcs(a, b[:-1]))
''', fuzz="[''.join(R.choice('abc') for _ in range(R.randint(0, 6))), ''.join(R.choice('abc') for _ in range(R.randint(0, 6)))]")
p("w10", "edit_distance", "Edit Distance", 2, "a, b",
  "One move inserts, deletes or replaces one character. Return the fewest moves that turn `a` into `b`.",
  [("horse", "ros"), ("intention", "execution"), ("", "abc"), ("same", "same"), ("a", "b")],
  '''
def edit_distance(a, b):
    prev = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        cur = [i]
        for j, y in enumerate(b, 1):
            if x == y:
                cur.append(prev[j - 1])
            else:
                cur.append(1 + min(prev[j - 1], prev[j], cur[j - 1]))
        prev = cur
    return prev[-1]
''',
  ["dp[i][j] = the cost to turn the first i letters of a into the first j letters of b.", "Replace, delete and insert each point at one neighbouring cell. Which is which?"],
  "Diagonal is replace, above is delete, left is insert. This is how spell-checkers and `diff` think.",
  gen="[''.join(R.choice('abcd') for _ in range(1000)), ''.join(R.choice('abcd') for _ in range(1000))]",
  brute='''
def edit_distance(a, b):
    if not a or not b: return len(a) + len(b)
    if a[-1] == b[-1]: return edit_distance(a[:-1], b[:-1])
    return 1 + min(edit_distance(a[:-1], b[:-1]), edit_distance(a[:-1], b), edit_distance(a, b[:-1]))
''', fuzz="[''.join(R.choice('ab') for _ in range(R.randint(0, 5))), ''.join(R.choice('ab') for _ in range(R.randint(0, 5)))]")
p("w10", "burst", "Burst Balloons", 3, "nums",
  "Bursting balloon i earns left x nums[i] x right, using its current neighbours (a missing one counts as 1). Return the most coins from bursting them all.",
  [([3, 1, 5, 8],), ([1, 5],), ([7],), ([2, 3, 4],)],
  '''
def burst(nums):
    a = [1] + nums + [1]
    n = len(a)
    dp = [[0] * n for _ in range(n)]
    for gap in range(2, n):
        for l in range(n - gap):
            r = l + gap
            row, edge = dp[l], a[l] * a[r]
            dp[l][r] = max(row[k] + dp[k][r] + edge * a[k] for k in range(l + 1, r))
    return dp[0][n - 1]
''',
  ["Choosing the first balloon to burst is a mess, because the two sides affect each other.", "Choose the LAST one to burst between l and r. Its neighbours are then exactly l and r."],
  "Thinking about the last action splits the problem into two independent halves. That is the heart of interval DP.",
  gen="[[R.randint(1, 100) for _ in range(120)]]",
  brute='''
def burst(nums):
    best = 0
    for i, x in enumerate(nums):
        g = (nums[i - 1] if i else 1) * x * (nums[i + 1] if i + 1 < len(nums) else 1)
        best = max(best, g + burst(nums[:i] + nums[i + 1:]))
    return best
''', fuzz="[[R.randint(1, 6) for _ in range(R.randint(1, 6))]]")
p("w10", "tsp", "Travelling Salesman", 3, "d",
  "`d[i][j]` is the cost from city i to city j. Start at city 0, visit every city exactly once and return to 0. Return the cheapest total.",
  [([[0, 10, 15, 20], [10, 0, 35, 25], [15, 35, 0, 30], [20, 25, 30, 0]],), ([[0]],), ([[0, 3], [4, 0]],), ([[0, 1, 9], [9, 0, 1], [1, 9, 0]],)],
  '''
def tsp(d):
    n = len(d)
    if n == 1:
        return 0
    INF = float("inf")
    full = 1 << n
    dp = [[INF] * n for _ in range(full)]
    dp[1][0] = 0
    for mask in range(1, full, 2):
        for u in range(n):
            cur = dp[mask][u]
            if cur == INF:
                continue
            for v in range(1, n):
                if not mask >> v & 1:
                    m = mask | 1 << v
                    if cur + d[u][v] < dp[m][v]:
                        dp[m][v] = cur + d[u][v]
    return min(dp[full - 1][u] + d[u][0] for u in range(1, n))
''',
  ["Two half-finished trips with the same visited set and the same last city: do you need both?", "State = (set of visited cities as a bitmask, last city)."],
  "2^n x n² instead of n!. For 12 cities that is about 600,000 steps instead of 40 million tours.",
  gen="[[[0 if i == j else R.randint(1, 100) for j in range(12)] for i in range(12)]]",
  brute='''
def tsp(d):
    from itertools import permutations
    n = len(d)
    return min(sum(d[a][b] for a, b in zip((0,) + q, q + (0,))) for q in permutations(range(1, n)))
''', fuzz="(lambda n: [[[0 if i == j else R.randint(1, 9) for j in range(n)] for i in range(n)]])(R.randint(2, 6))")

# ── week 11 ──────────────────────────────────────────────────────────────────
p("w11", "count_primes", "Count Primes", 1, "n",
  "Return how many primes are strictly less than `n`.",
  [(10,), (0,), (2,), (3,), (100,)],
  '''
def count_primes(n):
    if n < 3:
        return 0
    prime = bytearray([1]) * n
    prime[0] = prime[1] = 0
    i = 2
    while i * i < n:
        if prime[i]:
            prime[i * i::i] = bytes(len(range(i * i, n, i)))
        i += 1
    return sum(prime)
''',
  ["Do not test each number. Cross out the multiples of each prime instead.", "Start crossing out at i * i. Smaller multiples are already gone."],
  "The Sieve of Eratosthenes. Slice assignment moves the inner loop into C, which matters a lot in Python.",
  gen="[2000000]",
  brute="def count_primes(n):\n    return sum(all(x % d for d in range(2, x)) for x in range(2, n))", fuzz="[R.randint(0, 80)]")
p("w11", "find_all", "Find Every Match (KMP)", 2, "text, pat",
  "Return the start index of every place where `pat` appears in `text`, overlaps included. `pat` is not empty. Aim for O(n + m).",
  [("aaaa", "aa"), ("abcabcabc", "abc"), ("abc", "z"), ("a", "abc"), ("ababcababa", "aba")],
  '''
def find_all(text, pat):
    fail = [0] * len(pat)
    k = 0
    for i in range(1, len(pat)):
        while k and pat[i] != pat[k]:
            k = fail[k - 1]
        if pat[i] == pat[k]:
            k += 1
        fail[i] = k
    out, k = [], 0
    for i, ch in enumerate(text):
        while k and ch != pat[k]:
            k = fail[k - 1]
        if ch == pat[k]:
            k += 1
        if k == len(pat):
            out.append(i - k + 1)
            k = fail[k - 1]
    return out
''',
  ["After matching 'abab' and then failing, you already know the text ends in 'abab'. How much can you reuse?", "fail[i] = length of the longest proper prefix of pat[:i+1] that is also its suffix."],
  "The text pointer never goes back. After a full match, fall back the same way so overlaps are found too.",
  gen="['a' * 60000, 'a' * 3000 + 'b']",
  brute="def find_all(text, pat):\n    return [i for i in range(len(text)) if text.startswith(pat, i)]",
  fuzz="[''.join(R.choice('ab') for _ in range(R.randint(1, 14))), ''.join(R.choice('ab') for _ in range(R.randint(1, 4)))]")
p("w11", "grid_paths", "Paths on a Huge Grid", 2, "queries",
  "For each `[r, c]`, count the ways to walk from the top-left to the bottom-right of an r x c grid, moving only right or down. Return the answers modulo 1000000007. r and c go up to 50,000.",
  [([[3, 7], [3, 2], [1, 1]],), ([[1, 100]],), ([[10, 10], [2, 2]],)],
  '''
def grid_paths(queries):
    MOD = 10**9 + 7
    top = max(r + c for r, c in queries)
    fact = [1] * (top + 1)
    for i in range(1, top + 1):
        fact[i] = fact[i - 1] * i % MOD
    return [fact[r + c - 2] * pow(fact[r - 1] * fact[c - 1], MOD - 2, MOD) % MOD for r, c in queries]
''',
  ["Every path is r - 1 downs and c - 1 rights in some order. That is one nCr.", "Dividing mod a prime p means multiplying by pow(x, p - 2, p)."],
  "Fermat's little theorem gives you division. Precompute factorials once, then each query is O(log p).",
  gen="[[[R.randint(1, 50000), R.randint(1, 50000)] for _ in range(5000)]]",
  brute='''
def grid_paths(queries):
    from math import comb
    return [comb(r + c - 2, r - 1) % (10**9 + 7) for r, c in queries]
''', fuzz="[[[R.randint(1, 30), R.randint(1, 30)] for _ in range(3)]]")
p("w11", "big_fib", "Fibonacci of a Billion Billion", 3, "n",
  "F(0) = 0 and F(1) = 1. Return F(n) modulo 1000000007 for n up to 10^18.",
  [(0,), (1,), (2,), (10,), (100,), (10**18,)],
  '''
def big_fib(n):
    MOD = 10**9 + 7
    def mul(a, b):
        return [(a[0] * b[0] + a[1] * b[2]) % MOD, (a[0] * b[1] + a[1] * b[3]) % MOD,
                (a[2] * b[0] + a[3] * b[2]) % MOD, (a[2] * b[1] + a[3] * b[3]) % MOD]
    result, base = [1, 0, 0, 1], [1, 1, 1, 0]
    while n:
        if n & 1:
            result = mul(result, base)
        base = mul(base, base)
        n >>= 1
    return result[1]
''',
  ["Going from (F(n+1), F(n)) to the next pair is one multiplication by a fixed 2 x 2 matrix.", "Raise that matrix to the power n by repeated squaring."],
  "About 60 squarings reach 10^18. The same trick works for any fixed linear recurrence.",
  brute="def big_fib(n):\n    a, b = 0, 1\n    for _ in range(n): a, b = b, (a + b) % (10**9 + 7)\n    return a", fuzz="[R.randint(0, 300)]")
p("w11", "max_xor", "Maximum XOR Pair", 3, "nums",
  "Return the largest value of `nums[i] ^ nums[j]` (i and j may be equal). Numbers are below 2^20. O(n²) is too slow.",
  [([3, 10, 5, 25, 2, 8],), ([0],), ([14, 70, 53, 83, 49, 91, 36, 80, 92, 51, 66, 70],), ([7, 7],)],
  '''
def max_xor(nums):
    best = 0
    for bit in range(19, -1, -1):
        best <<= 1
        tops = {x >> bit for x in nums}
        want = best | 1
        if any(want ^ t in tops for t in tops):
            best = want
    return best
''',
  ["The highest bit matters more than all the others together. Can you get a 1 there?", "Build the answer bit by bit. If a ^ b = want, then b = want ^ a, which is Two Sum again."],
  "A bit trie does the same job by walking to the opposite bit. The set version is shorter and quick in Python.",
  gen="[[R.randint(0, 2**20 - 1) for _ in range(20000)]]",
  brute="def max_xor(nums):\n    return max(a ^ b for a in nums for b in nums)", fuzz="[[R.randint(0, 40) for _ in range(R.randint(1, 8))]]")

# ── week 12 ──────────────────────────────────────────────────────────────────
p("w12", "count_inversions", "Count Inversions", 2, "nums",
  "Return how many pairs i < j have `nums[i] > nums[j]`. O(n²) is too slow.",
  [([2, 4, 1, 3, 5],), ([5, 4, 3, 2, 1],), ([1, 2, 3],), ([],), ([1, 1, 1],)],
  '''
def count_inversions(nums):
    rank = {v: i + 1 for i, v in enumerate(sorted(set(nums)))}
    n = len(rank)
    tree = [0] * (n + 1)
    total = 0
    for seen, x in enumerate(nums):
        i = rank[x]
        smaller_or_equal = 0
        while i:
            smaller_or_equal += tree[i]
            i -= i & -i
        total += seen - smaller_or_equal
        i = rank[x]
        while i <= n:
            tree[i] += 1
            i += i & -i
    return total
''',
  ["Going left to right: how many earlier numbers are bigger than this one?", "Keep counts by value in a Fenwick tree. Squash the values to ranks 1..n first."],
  "Squashing values to ranks (coordinate compression) comes up in half of all range problems. Merge sort can count this too.",
  gen="[[R.randint(0, 10**9) for _ in range(50000)]]",
  brute="def count_inversions(nums):\n    n = len(nums)\n    return sum(nums[i] > nums[j] for i in range(n) for j in range(i + 1, n))",
  fuzz="[[R.randint(0, 6) for _ in range(R.randint(0, 10))]]")
p("w12", "range_sum", "Range Sum with Updates", 2, "nums, ops",
  "`ops` contains `['set', i, v]` (set nums[i] = v) and `['sum', l, r]` (sum of nums[l..r], both ends included). Return the answers to the sums, in order.",
  [([1, 3, 5], [["sum", 0, 2], ["set", 1, 2], ["sum", 0, 2]]), ([7], [["sum", 0, 0], ["set", 0, -1], ["sum", 0, 0]]), ([1, 2, 3, 4], [["sum", 1, 2], ["set", 3, 0], ["sum", 2, 3]])],
  '''
def range_sum(nums, ops):
    a = nums[:]
    n = len(a)
    tree = [0] * (n + 1)
    def add(i, v):
        i += 1
        while i <= n:
            tree[i] += v
            i += i & -i
    def prefix(i):
        s = 0
        while i:
            s += tree[i]
            i -= i & -i
        return s
    for i, x in enumerate(a):
        add(i, x)
    out = []
    for kind, x, y in ops:
        if kind == "set":
            add(x, y - a[x])
            a[x] = y
        else:
            out.append(prefix(y + 1) - prefix(x))
    return out
''',
  ["Prefix sums make updates slow, a plain list makes sums slow. You want both at log n.", "A Fenwick tree adds a difference, so remember the current value to turn 'set' into 'add'."],
  "i & -i is the lowest set bit: the size of the block that each tree slot covers.",
  gen="[[R.randint(-100, 100) for _ in range(30000)], [['set', R.randint(0, 29999), R.randint(-100, 100)] if i % 2 else ['sum', *sorted((R.randint(0, 29999), R.randint(0, 29999)))] for i in range(30000)]]",
  brute='''
def range_sum(nums, ops):
    a = nums[:]; out = []
    for k, x, y in ops:
        if k == "set": a[x] = y
        else: out.append(sum(a[x:y + 1]))
    return out
''', fuzz="[[R.randint(-5, 5) for _ in range(6)], [['set', R.randint(0, 5), R.randint(-5, 5)] if R.random() < .5 else ['sum', *sorted((R.randint(0, 5), R.randint(0, 5)))] for _ in range(8)]]")
p("w12", "range_min", "Range Minimum with Updates", 3, "nums, ops",
  "`ops` contains `['set', i, v]` and `['min', l, r]` (both ends included). Return the answers to the mins, in order. Fenwick will not help here: build a segment tree.",
  [([5, 2, 8, 1], [["min", 0, 2], ["set", 1, 9], ["min", 0, 2], ["min", 3, 3]]), ([4], [["min", 0, 0]]), ([3, 3, 3], [["set", 2, 1], ["min", 0, 1], ["min", 0, 2]])],
  '''
def range_min(nums, ops):
    n = len(nums)
    INF = float("inf")
    t = [INF] * n + nums
    for i in range(n - 1, 0, -1):
        t[i] = min(t[2 * i], t[2 * i + 1])
    out = []
    for kind, x, y in ops:
        if kind == "set":
            i = x + n
            t[i] = y
            while i > 1:
                i //= 2
                t[i] = min(t[2 * i], t[2 * i + 1])
        else:
            l, r, best = x + n, y + n + 1, INF
            while l < r:
                if l & 1:
                    best = min(best, t[l])
                    l += 1
                if r & 1:
                    r -= 1
                    best = min(best, t[r])
                l //= 2
                r //= 2
            out.append(best)
    return out
''',
  ["Store the min of each pair, then of each pair of pairs, up to the root. An update only touches its ancestors.", "Bottom-up layout: the leaves sit at n..2n-1, and the parent of i is i // 2."],
  "Swap min for max, gcd or anything else you can combine and the same code still works.",
  gen="[[R.randint(0, 10**6) for _ in range(30000)], [['set', R.randint(0, 29999), R.randint(0, 10**6)] if i % 2 else ['min', *sorted((R.randint(0, 29999), R.randint(0, 29999)))] for i in range(20000)]]",
  brute='''
def range_min(nums, ops):
    a = nums[:]; out = []
    for k, x, y in ops:
        if k == "set": a[x] = y
        else: out.append(min(a[x:y + 1]))
    return out
''', fuzz="(lambda n: [[R.randint(0, 9) for _ in range(n)], [['set', R.randint(0, n - 1), R.randint(0, 9)] if R.random() < .5 else ['min', *sorted((R.randint(0, n - 1), R.randint(0, n - 1)))] for _ in range(8)]])(R.randint(1, 7))")
p("w12", "distinct_ranges", "Distinct Values in a Range", 3, "nums, queries",
  "For each `[l, r]` (both ends included), return how many different values are in nums[l..r]. The array never changes.",
  [([1, 1, 2, 1, 3], [[0, 4], [1, 3], [2, 4]]), ([5], [[0, 0]]), ([1, 2, 1, 2], [[0, 3], [0, 1], [1, 2]])],
  '''
def distinct_ranges(nums, queries):
    n = len(nums)
    tree = [0] * (n + 1)
    def add(i, v):
        i += 1
        while i <= n:
            tree[i] += v
            i += i & -i
    def prefix(i):
        s = 0
        while i:
            s += tree[i]
            i -= i & -i
        return s
    ends = [[] for _ in range(n)]
    for q, (l, r) in enumerate(queries):
        ends[r].append((l, q))
    ans = [0] * len(queries)
    last = {}
    for r, x in enumerate(nums):
        if x in last:
            add(last[x], -1)
        last[x] = r
        add(r, 1)
        for l, q in ends[r]:
            ans[q] = prefix(r + 1) - prefix(l)
    return ans
''',
  ["You may answer the queries in any order. Try sorting them by their right end.", "While sweeping right, keep a 1 only at the latest position of each value."],
  "An offline sweep. For a fixed right end, a value is inside the range exactly when its latest copy is at or after l.",
  gen="[[R.randint(0, 3000) for _ in range(30000)], [sorted((R.randint(0, 29999), R.randint(0, 29999))) for _ in range(20000)]]",
  brute="def distinct_ranges(nums, queries):\n    return [len(set(nums[l:r + 1])) for l, r in queries]",
  fuzz="[[R.randint(0, 4) for _ in range(8)], [sorted((R.randint(0, 7), R.randint(0, 7))) for _ in range(4)]]")
p("w12", "lca", "Lowest Common Ancestor", 3, "parent, queries",
  "`parent[i]` is the parent of node i in a tree; node 0 is the root with parent -1, and `parent[i] < i`. For each `[a, b]`, return the deepest node that is an ancestor of both (a node counts as its own ancestor).",
  [([-1, 0, 0, 1, 1, 2], [[3, 4], [3, 5], [1, 3], [0, 5]]), ([-1], [[0, 0]]), ([-1, 0, 1, 2], [[3, 1], [2, 3]])],
  '''
def lca(parent, queries):
    n = len(parent)
    depth = [0] * n
    for i in range(1, n):
        depth[i] = depth[parent[i]] + 1
    up = [[max(p, 0) for p in parent]]
    while 1 << len(up) < n:
        prev = up[-1]
        up.append([prev[x] for x in prev])
    out = []
    for a, b in queries:
        if depth[a] < depth[b]:
            a, b = b, a
        gap, k = depth[a] - depth[b], 0
        while gap:
            if gap & 1:
                a = up[k][a]
            gap >>= 1
            k += 1
        if a != b:
            for row in reversed(up):
                if row[a] != row[b]:
                    a, b = row[a], row[b]
            a = parent[a]
        out.append(a)
    return out
''',
  ["Bring both nodes to the same depth, then climb together. Climbing one step at a time is too slow on a long chain.", "Store the 1st, 2nd, 4th, 8th ... ancestor of every node."],
  "Jump big, then small, but only while the two are still different. You stop just below the answer.",
  gen="[[-1] + [max(0, i - R.randint(1, 3)) for i in range(1, 40000)], [[R.randint(0, 39999), R.randint(0, 39999)] for _ in range(20000)]]",
  brute='''
def lca(parent, queries):
    out = []
    for a, b in queries:
        while a != b:
            if a > b: a = parent[a]
            else: b = parent[b]
        out.append(a)
    return out
''', fuzz="[[-1] + [R.randint(0, i - 1) for i in range(1, 9)], [[R.randint(0, 8), R.randint(0, 8)] for _ in range(4)]]")
