"""One YouTube video per CP50 problem: (video id, channel, minutes, note or "").

Picked for: same problem or same method as our solution, clear English, then views.
The note says where the video differs from the problem on the page.
Check them all again with:  python scripts/cp50/videos.py
"""
from __future__ import annotations

V = {
    "two_sum": ("KLlXCFG5TnA", "NeetCode", 8, ""),
    "group_anagrams": ("vzdNOK2oB2E", "NeetCode", 8, "It uses letter counts as the key. Sorted letters work too."),
    "longest_consecutive": ("P6RZZMu_maU", "NeetCode", 9, ""),
    "subarray_sum": ("fFVZt-6sgyo", "NeetCode", 15, ""),
    "first_missing_positive": ("8g78yfzMlao", "NeetCode", 21, ""),
    "two_sum_sorted": ("cQ1Oz4ckceM", "NeetCode", 8, ""),
    "longest_unique": ("wiGpQwVHdE0", "NeetCode", 7, ""),
    "three_sum": ("jzZsG8n2R9A", "NeetCode", 13, ""),
    "min_window": ("jSto0O4AJbM", "NeetCode", 26, "It returns the substring. Here you return its length."),
    "trap": ("ZI2z5pq0TqA", "NeetCode", 23, ""),
    "is_valid": ("WTzjTskDFMg", "NeetCode", 11, ""),
    "daily_temperatures": ("cTBiBSnjO3c", "NeetCode", 12, ""),
    "largest_rectangle": ("zx5Sw9130L0", "NeetCode", 17, ""),
    "window_max": ("DfljaUwZsOk", "NeetCode", 16, ""),
    "subarray_mins": ("aX1F2-DrBkQ", "NeetCodeIO", 19, ""),
    "lower_bound": ("6zhGS79oQ4k", "take U forward", 32, "Code is in C++ and Java, the idea is the same."),
    "search_rotated": ("U8XENwh8Oy8", "NeetCode", 13, ""),
    "min_speed": ("U2SozAs9RzA", "NeetCode", 15, ""),
    "split_array": ("YUF3_eBdzsk", "NeetCode", 17, ""),
    "median_two": ("q6IEA26hvXc", "NeetCode", 22, ""),
    "subsets": ("REOH22Xwdkk", "NeetCode", 9, ""),
    "combination_sum": ("GBKI9VSKdGg", "NeetCode", 15, ""),
    "word_search": ("pfiQ_PS1g8E", "NeetCode", 10, ""),
    "n_queens": ("Ph95IHmRp5M", "NeetCode", 18, "It returns the boards. Here you only count them."),
    "sudoku": ("G_UYXzGuqvM", "Computerphile", 11, "It tries cells in order. The fewest-options trick in the hint is your upgrade."),
    "merge_intervals": ("44H3cEC2fFM", "NeetCode", 10, ""),
    "max_meetings": ("nONCGxWoUfM", "NeetCode", 13, "It counts meetings to remove. Yours is the total minus that."),
    "min_jumps": ("dJ7sWiOoK7g", "NeetCode", 12, ""),
    "running_median": ("itmhHWaHupI", "NeetCode", 24, ""),
    "schedule_courses": ("ey8FxYsFAMU", "Algorithms Made Easy", 14, ""),
    "count_islands": ("pV2kpPD66nE", "NeetCode", 12, ""),
    "maze": ("KiCBXu4P-2Y", "WilliamFiset", 17, ""),
    "course_order": ("73sneFXuTEg", "take U forward", 14, "It uses a plain queue. Use a heap to get the smallest course first."),
    "is_bipartite": ("mev55LTubBY", "NeetCodeIO", 11, ""),
    "word_ladder": ("h9iTnkgv05E", "NeetCode", 17, ""),
    "dijkstra": ("XEb7_z5dG3c", "NeetCodeIO", 7, ""),
    "min_spanning": ("JZBQLXgSGfs", "WilliamFiset", 6, ""),
    "cheapest_flight": ("5eIK3zUdYmE", "NeetCode", 20, ""),
    "negative_cycle": ("lyw4FaxrwHg", "WilliamFiset", 15, ""),
    "bridges": ("qrAub5z8FeA", "take U forward", 23, "Code is in C++ and Java, the idea is the same."),
    "max_subarray": ("5WZl3MMT0Eg", "NeetCode", 8, ""),
    "rob": ("73r3KWiEvyk", "NeetCode", 11, ""),
    "coin_change": ("H9bfqozjoqs", "NeetCode", 19, ""),
    "decode_ways": ("6aEyTjOwlJU", "NeetCode", 15, ""),
    "lis": ("on2hvxBXJH4", "take U forward", 16, "Code is in C++, the idea is the same."),
    "knapsack": ("cJ21moQpofY", "WilliamFiset", 13, ""),
    "lcs": ("Ua0GhsJSlWM", "NeetCode", 18, ""),
    "edit_distance": ("XYi2-LPrwm4", "NeetCode", 21, ""),
    "burst": ("VFskby7lUbw", "NeetCode", 21, ""),
    "tsp": ("cY4HiiFHO1o", "WilliamFiset", 20, ""),
    "count_primes": ("g5Fuxn_AvSk", "take U forward", 18, "Code is in C++, the idea is the same."),
    "find_all": ("JoF0Z7nVSrA", "NeetCode", 36, "It stops at the first match. Here you keep going and collect them all."),
    "grid_paths": ("I8H6DoBeoGc", "School of Programming", 9, ""),
    "big_fib": ("EEb6JP3NXBI", "Gaurav Sen", 20, ""),
    "max_xor": ("EIhAwfHubE8", "take U forward", 36, "It uses a trie. The hash set in our hint gives the same speed."),
    "count_inversions": ("AseUmwVNaoY", "take U forward", 24, "It uses merge sort, our solution uses a Fenwick tree. Both are O(n log n)."),
    "range_sum": ("uSFzHCZ4E-8", "Stable Sort", 9, ""),
    "range_min": ("ZBHKZF5w4YU", "Tushar Roy - Coding Made Simple", 28, "It builds the tree top-down. Our solution is the shorter bottom-up version."),
    "distinct_ranges": ("hqaRYgsLpUI", "Gaurav Sen", 19, "It uses Mo's algorithm, which is a little slower. Our solution sweeps right with a Fenwick tree."),
    "lca": ("dOAxrhAUIhA", "Errichto Algorithms", 16, ""),
    "tree_distances": ("gmEsErNo84g", "Coding Decoded", 15, ""),
    "digit_sum_count": ("heUFId6Qd1A", "Kartik Arora", 31, ""),
    "frog_hull": ("HnZKQJtGeHs", "Algorithms Conquered", 30, ""),
    "distinct_substrings": ("m2lZRmMjebw", "WilliamFiset", 5, "It solves this with a suffix array. Our solution uses a suffix automaton."),
    "max_flow": ("M6cm8UeeziI", "WilliamFiset", 12, ""),
    "two_sat": ("Ku-jJ0G4tIc", "Inside code", 16, ""),
}


def info(vid: str):
    """Title, channel; None when YouTube refuses to embed it or it is gone."""
    import json
    import urllib.error
    import urllib.request

    url = f"https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v={vid}"
    try:
        with urllib.request.urlopen(url, timeout=20) as r:
            d = json.load(r)
            return d["title"], d["author_name"]
    except (urllib.error.URLError, ValueError, KeyError) as e:
        print(f"  {vid}: {e}")
        return None


if __name__ == "__main__":
    import sys
    from concurrent.futures import ThreadPoolExecutor

    sys.stdout.reconfigure(encoding="utf-8")
    with ThreadPoolExecutor(8) as ex:
        got = list(ex.map(lambda v: info(v[0]), V.values()))
    for k, g in zip(V, got):
        print(f"{'ok ' if g else 'BAD'} {k:<24} {g[1] + ' | ' + g[0] if g else ''}")
    sys.exit(0 if all(got) else 1)
