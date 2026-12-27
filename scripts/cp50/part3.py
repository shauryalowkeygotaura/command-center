"""CP50 week 13, the final problem set. See build.py for the record format."""

WEEKS = [
    dict(
        id="w13", n=13, title="Final problem set", tag="the hardest stuff",
        notes="""Six problems at the level that decides national finals. Each one uses a named technique that is worth knowing on its own. Expect to spend hours, not minutes, on each.

**Rerooting:** solve a tree for one root, then slide the root along an edge in O(1).
**Digit DP:** count the numbers up to N with some property by building them digit by digit.
**Convex hull trick:** when a DP asks for the minimum of many lines at x, keep only the lines that can ever win.
**Suffix automaton:** every substring of a string, packed into at most 2n states.
**Max flow (Dinic):** pushing as much as possible through a network. Matching, scheduling and "minimum cut" problems all turn into it.
**Strongly connected components + 2-SAT:** yes/no choices with rules like "a or b", solved in linear time.

**How to work on these:** attempt it for 45 minutes, read hint 1, try again, read hint 2, try again. Then read the solution, close it, and write it from memory the next day.""",
        template="""# Before you code a hard problem, write down:
# 1. the constraints -> which big-O is allowed?
#    n <= 20: 2^n    n <= 500: n^3    n <= 5000: n^2
#    n <= 200000: n log n             n <= 10^18: log n
# 2. the brute force, in one sentence
# 3. what the brute force computes twice""",
    ),
]

P = []


def p(week, id, title, diff, args, ask, tests, sol, hints, why, gen=None, brute=None, norm=None, fuzz=None):
    P.append(dict(week=week, id=id, title=title, diff=diff, args=args, ask=ask, tests=tests, sol=sol,
                  hints=hints, why=why, gen=gen, brute=brute, norm=norm, fuzz=fuzz))


p("w13", "tree_distances", "Sum of Distances in a Tree", 4, "n, edges",
  "A tree with nodes 0 to n - 1. For every node, return the sum of its distances to all the other nodes. BFS from every node is too slow.",
  [(6, [[0, 1], [0, 2], [2, 3], [2, 4], [2, 5]]), (1, []), (2, [[1, 0]]), (4, [[0, 1], [1, 2], [2, 3]])],
  '''
def tree_distances(n, edges):
    g = [[] for _ in range(n)]
    for a, b in edges:
        g[a].append(b)
        g[b].append(a)
    par = [-1] * n
    order = [0]
    for u in order:
        for v in g[u]:
            if v != par[u]:
                par[v] = u
                order.append(v)
    size = [1] * n
    ans = [0] * n
    for u in reversed(order[1:]):
        size[par[u]] += size[u]
        ans[0] += size[u]
    for u in order[1:]:
        ans[u] = ans[par[u]] + n - 2 * size[u]
    return ans
''',
  ["Get the answer for node 0 first. Now step to a child: who gets closer, and who gets further away?", "size[child] nodes get 1 closer and the other n - size[child] get 1 further."],
  "Rerooting: ans[child] = ans[parent] + n - 2 x size[child]. Two passes give all n answers.",
  gen="[50000, [[i, max(0, i - R.randint(1, 5))] for i in range(1, 50000)]]",
  brute='''
def tree_distances(n, edges):
    d = [[0 if i == j else 10**6 for j in range(n)] for i in range(n)]
    for a, b in edges: d[a][b] = d[b][a] = 1
    for k in range(n):
        for i in range(n):
            for j in range(n): d[i][j] = min(d[i][j], d[i][k] + d[k][j])
    return [sum(r) for r in d]
''', fuzz="(lambda n: [n, [[i, R.randint(0, i - 1)] for i in range(1, n)]])(R.randint(1, 8))")
p("w13", "digit_sum_count", "Digit DP: Digit Sum Divisible", 4, "n, k",
  "Return how many integers from 1 to `n` have a digit sum divisible by `k`. n goes up to 10^18 and k up to 100.",
  [(20, 5), (9, 10), (100, 1), (10**18, 7), (999, 9)],
  '''
def digit_sum_count(n, k):
    free = [0] * k              # numbers already smaller than n's prefix, by digit sum mod k
    tight = 0                   # digit sum mod k of n's own prefix
    started = False
    for ch in str(n):
        d = int(ch)
        nxt = [0] * k
        for r, ways in enumerate(free):
            if ways:
                for x in range(10):
                    nxt[(r + x) % k] += ways
        for x in range(d):
            nxt[(tight + x) % k] += 1
        free = nxt
        tight = (tight + d) % k
    return free[0] + (tight == 0) - 1       # -1 removes the number 0
''',
  ["Build the number digit by digit. Once it is smaller than n's prefix, the remaining digits are completely free.", "State: (digit sum mod k, still equal to n's prefix or already smaller)."],
  "19 digits x 100 remainders x 10 choices instead of 10^18 numbers. Only one number at a time is still 'tight'.",
  brute="def digit_sum_count(n, k):\n    return sum(sum(map(int, str(x))) % k == 0 for x in range(1, n + 1))",
  fuzz="[R.randint(1, 400), R.randint(1, 12)]")
p("w13", "frog_hull", "Frog Jumps (Convex Hull Trick)", 4, "h, c",
  "Stones have strictly increasing heights `h`. Jumping from i to any later j costs `(h[j] - h[i])**2 + c`. Return the cheapest cost from the first stone to the last. n goes up to 50,000.",
  [([1, 2, 3, 4, 5], 6), ([500000, 1000000], 1000000000000), ([1, 3, 4, 5, 10, 11, 12, 13], 5), ([7], 3)],
  '''
def frog_hull(h, c):
    lines = [(-2 * h[0], h[0] * h[0])]      # slope, intercept
    head = 0
    best = 0
    for x in h[1:]:
        while head + 1 < len(lines) and lines[head + 1][0] * x + lines[head + 1][1] <= lines[head][0] * x + lines[head][1]:
            head += 1
        m, b = lines[head]
        best = m * x + b + x * x + c
        m, b = -2 * x, best + x * x
        while len(lines) - head >= 2:
            (m1, b1), (m2, b2) = lines[-2], lines[-1]
            if (b - b1) * (m1 - m2) <= (b2 - b1) * (m1 - m):
                lines.pop()
            else:
                break
        lines.append((m, b))
    return best
''',
  ["Write the O(n²) DP and expand the square. For a fixed i, everything that involves h[j] is a straight line in h[j].", "Slopes only fall and x only grows, so a pointer that moves forward finds the best line. Drop lines that can never win."],
  "dp[j] = h[j]² + c + min over i of (-2h[i] x h[j] + dp[i] + h[i]²). Finding the lowest line at x is the whole problem.",
  gen="[sorted(R.sample(range(1, 10**6), 50000)), 10**7]",
  brute='''
def frog_hull(h, c):
    d = [0]
    for j in range(1, len(h)): d.append(min(d[i] + (h[j] - h[i]) ** 2 + c for i in range(j)))
    return d[-1]
''', fuzz="[sorted(R.sample(range(1, 40), R.randint(1, 9))), R.randint(0, 60)]")
p("w13", "distinct_substrings", "Distinct Substrings", 4, "s",
  "Return how many different non-empty substrings `s` has. n goes up to 50,000, so you cannot list them.",
  [("aab",), ("aaaa",), ("abc",), ("",), ("banana",)],
  '''
def distinct_substrings(s):
    nxt, link, length = [{}], [-1], [0]
    last = 0
    total = 0
    for ch in s:
        cur = len(nxt)
        nxt.append({})
        length.append(length[last] + 1)
        link.append(0)
        p = last
        while p != -1 and ch not in nxt[p]:
            nxt[p][ch] = cur
            p = link[p]
        if p != -1:
            q = nxt[p][ch]
            if length[p] + 1 == length[q]:
                link[cur] = q
            else:
                clone = len(nxt)
                nxt.append(dict(nxt[q]))
                length.append(length[p] + 1)
                link.append(link[q])
                while p != -1 and nxt[p].get(ch) == q:
                    nxt[p][ch] = clone
                    p = link[p]
                link[q] = link[cur] = clone
        total += length[cur] - length[link[cur]]
        last = cur
    return total
''',
  ["When you append a letter, the new substrings are exactly the suffixes that never appeared before.", "Look up the suffix automaton: each state is a group of substrings with the same end positions. Suffix array + LCP also works."],
  "Each new letter adds length[cur] - length[link[cur]] new substrings. Learn to build it once; it solves dozens of string problems.",
  gen="[''.join(R.choice('ab') for _ in range(50000))]",
  brute="def distinct_substrings(s):\n    return len({s[i:j] for i in range(len(s)) for j in range(i + 1, len(s) + 1)})",
  fuzz="[''.join(R.choice('ab') for _ in range(R.randint(0, 11)))]")
p("w13", "max_flow", "Maximum Flow (Dinic)", 4, "n, pipes, s, t",
  "Pipes are one-way `[a, b, capacity]`. Return the most that can flow from node `s` to node `t`.",
  [(4, [[0, 1, 3], [0, 2, 2], [1, 2, 1], [1, 3, 2], [2, 3, 3]], 0, 3), (2, [], 0, 1), (4, [[0, 1, 1000], [0, 2, 1000], [1, 2, 1], [1, 3, 1000], [2, 3, 1000]], 0, 3), (3, [[0, 1, 5], [1, 2, 4], [0, 2, 1]], 0, 2)],
  '''
def max_flow(n, pipes, s, t):
    g = [[] for _ in range(n)]
    to, cap = [], []
    for a, b, c in pipes:
        g[a].append(len(to)); to.append(b); cap.append(c)
        g[b].append(len(to)); to.append(a); cap.append(0)
    flow = 0
    while True:
        level = [-1] * n
        level[s] = 0
        q = [s]
        for u in q:
            for e in g[u]:
                if cap[e] and level[to[e]] < 0:
                    level[to[e]] = level[u] + 1
                    q.append(to[e])
        if level[t] < 0:
            return flow
        it = [0] * n
        path = []
        u = s
        while True:
            if u == t:
                push = min(cap[e] for e in path)
                flow += push
                for e in path:
                    cap[e] -= push
                    cap[e ^ 1] += push
                path = []
                u = s
                continue
            moved = False
            while it[u] < len(g[u]):
                e = g[u][it[u]]
                if cap[e] and level[to[e]] == level[u] + 1:
                    path.append(e)
                    u = to[e]
                    moved = True
                    break
                it[u] += 1
            if not moved:
                if u == s:
                    break
                e = path.pop()
                u = to[e ^ 1]
                it[u] += 1
''',
  ["Push flow along any path, but add a backward pipe so that a later path can undo it.", "Dinic: BFS gives each node a level, then DFS only goes one level down and never retries a dead pipe."],
  "Storing pipe e and its reverse as e and e ^ 1 is the neat part. The answer also equals the smallest cut between s and t.",
  gen="[300, [[R.randint(0, 299), R.randint(0, 299), R.randint(1, 1000)] for _ in range(4000)], 0, 299]",
  brute='''
def max_flow(n, pipes, s, t):
    best = 10**18
    for m in range(1 << n):
        if m >> s & 1 and not m >> t & 1:
            best = min(best, sum(c for a, b, c in pipes if m >> a & 1 and not m >> b & 1))
    return best
''', fuzz="[5, [[R.randint(0, 4), R.randint(0, 4), R.randint(1, 9)] for _ in range(R.randint(0, 10))], 0, 4]")
p("w13", "two_sat", "2-SAT", 4, "n, rules",
  "There are n yes/no variables, numbered 1 to n. Each rule `[a, b]` means 'a or b must be true', and a negative number means NOT that variable. Return True if all rules can hold at once.",
  [(2, [[1, 2], [-1, 2], [1, -2]]), (1, [[1, 1], [-1, -1]]), (2, [[1, 2], [-1, 2], [1, -2], [-1, -2]]), (3, [])],
  '''
def two_sat(n, rules):
    def node(x):
        return 2 * (abs(x) - 1) + (x < 0)
    N = 2 * n
    g = [[] for _ in range(N)]
    back = [[] for _ in range(N)]
    for a, b in rules:
        for x, y in ((-a, b), (-b, a)):         # if x is true then y must be
            g[node(x)].append(node(y))
            back[node(y)].append(node(x))
    seen = [False] * N
    order = []
    for s in range(N):
        if seen[s]:
            continue
        seen[s] = True
        stack = [(s, iter(g[s]))]
        while stack:
            u, it = stack[-1]
            for v in it:
                if not seen[v]:
                    seen[v] = True
                    stack.append((v, iter(g[v])))
                    break
            else:
                order.append(u)
                stack.pop()
    comp = [-1] * N
    for c, s in enumerate(reversed(order)):
        if comp[s] >= 0:
            continue
        comp[s] = c
        stack = [s]
        while stack:
            u = stack.pop()
            for v in back[u]:
                if comp[v] < 0:
                    comp[v] = c
                    stack.append(v)
    return all(comp[2 * i] != comp[2 * i + 1] for i in range(n))
''',
  ["'a or b' is the same as two arrows: 'not a -> b' and 'not b -> a'. When do the arrows contradict each other?", "It is impossible exactly when x and NOT x sit in the same strongly connected component. Find them with Kosaraju or Tarjan."],
  "Turn the logic into a graph, then ask a graph question. 3-SAT looks almost the same and nobody knows a fast algorithm for it.",
  gen="[20000, [[R.choice((-1, 1)) * R.randint(1, 20000), R.choice((-1, 1)) * R.randint(1, 20000)] for _ in range(18000)]]",
  brute='''
def two_sat(n, rules):
    ok = lambda m, x: bool(m >> (abs(x) - 1) & 1) == (x > 0)
    return any(all(ok(m, a) or ok(m, b) for a, b in rules) for m in range(1 << n))
''', fuzz="[3, [[R.choice((-1, 1)) * R.randint(1, 3), R.choice((-1, 1)) * R.randint(1, 3)] for _ in range(R.randint(0, 8))]]")
