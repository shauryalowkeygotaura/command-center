"""Build data/cp50.json for the CP50 tab, proving every reference solution first.

    python scripts/cp50/build.py

Problem record (part1..3.py): id is the function name he writes; `tests` are argument
tuples whose expected answers are computed here from `sol`; `gen` is an expression
(R = seeded random) for one big speed test; `brute` + `fuzz` are only used here, to
check `sol` against a dumb but obviously right version on random small inputs.

norm="groups": the order of the outer list, and inside each group, does not matter.
"""
from __future__ import annotations

import copy
import json
import random
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import part1
import part2
import part3
from videos import V

OUT = Path(__file__).resolve().parents[2] / "data" / "cp50.json"
FUZZ_ROUNDS = 300


def norm(kind, x):
    return sorted(sorted(g) for g in x) if kind == "groups" and x is not None else x


def load(src: str, name: str):
    ns: dict = {}
    exec(src, ns)
    return ns[name]


def main() -> int:
    weeks = part1.WEEKS + part2.WEEKS + part3.WEEKS
    probs = part1.P + part2.P + part3.P
    bad = 0
    assert len({q["id"] for q in probs}) == len(probs), "duplicate problem id"
    assert {q["id"] for q in probs} == set(V), "every problem needs one video in videos.py"
    out = []
    for q in probs:
        sol = load(q["sol"], q["id"])
        brute = load(q["brute"], q["id"]) if q["brute"] else None
        tests = []
        for args in q["tests"]:
            want = sol(*copy.deepcopy(args))
            if brute and max((a for a in args if isinstance(a, int)), default=0) < 10**6:
                other = brute(*copy.deepcopy(args))
                if norm(q["norm"], other) != norm(q["norm"], want):
                    bad += 1
                    print(f"  MISMATCH {q['id']}{args}: sol {want} brute {other}")
            tests.append({"args": list(args), "want": want})
        if q["fuzz"] and brute:
            R = random.Random(7)
            for _ in range(FUZZ_ROUNDS):
                args = eval(q["fuzz"], {"R": R})
                a, b = sol(*copy.deepcopy(args)), brute(*copy.deepcopy(args))
                if norm(q["norm"], a) != norm(q["norm"], b):
                    bad += 1
                    print(f"  FUZZ {q['id']}{args}: sol {a} brute {b}")
                    break
        ms = 0.0
        if q["gen"]:
            args = eval(q["gen"], {"R": random.Random(1)})
            t = time.perf_counter()
            sol(*args)
            ms = (time.perf_counter() - t) * 1000
        checked = "fuzz" if q["fuzz"] and brute else "brute" if brute else "examples"
        print(f"{q['week']:>4} {q['id']:<24} {checked:<9} {ms:7.0f} ms")
        out.append({k: q[k] for k in ("id", "week", "title", "diff", "args", "ask", "hints", "why", "gen", "norm")}
                   | {"video": dict(zip(("id", "by", "min", "note"), V[q["id"]])),
                      "sol": q["sol"].strip(),
                      # JSON text, not a list: some answers are above 2^53 and the
                      # browser would round them. Python parses it in the worker.
                      "tests": json.dumps(tests, ensure_ascii=False, separators=(",", ":")),
                      "examples": [{"call": f"{q['id']}({', '.join(map(repr, t['args']))})", "want": repr(t["want"])}
                                   for t in tests[:2]]})
    if bad:
        print(f"{bad} problem(s) failed, nothing written")
        return 1
    OUT.write_text(json.dumps({"weeks": weeks, "problems": out}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(out)} problems, {len(weeks)} weeks -> {OUT.name} ({OUT.stat().st_size // 1024} KB)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
