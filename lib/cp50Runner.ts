// Runs CP50 answers: real Python (Pyodide) in a Web Worker, so an endless loop
// can be killed without freezing the page. First use downloads about 10 MB from
// the jsDelivr CDN; the browser caches it after that.

export interface CheckSpec {
  id: string; // the function he has to write
  tests: string; // JSON text, parsed by Python: some answers are too big for JS numbers
  gen: string | null; // Python expression for one big input, R = random.Random(1)
  norm: string | null;
  sol: string;
}

export interface TestResult {
  kind: "small" | "big";
  ok: boolean;
  call: string;
  want?: string;
  got?: string;
  err?: string;
  out?: string; // whatever he printed
  ms?: number;
  slow?: boolean;
}

export interface CheckResult {
  results: TestResult[];
  error?: string; // nothing could run: syntax error, missing function, no internet
  passed: boolean;
}

type Msg =
  | { type: "ready" }
  | { type: "start"; kind: "small" | "big"; call: string }
  | { type: "limit"; ms: number }
  | { type: "result"; result: TestResult }
  | { type: "error"; msg: string }
  | { type: "done" }
  | { type: "fatal"; msg: string };

const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.29.1/full/";
const LOAD_MS = 240_000; // about 10 MB, and hostel wifi can be slow
const SMALL_MS = 5_000;
const PREP_MS = 45_000; // building the big input and timing the model answer
const BIG_MIN_MS = 6_000;
const BIG_FACTOR = 8; // he gets 8x the model answer's time

const HARNESS = String.raw`
import contextlib, copy, io, json, random, time, traceback

def _norm(x, kind=None):
    if isinstance(x, (list, tuple)):
        x = [_norm(v) for v in x]
        if kind == "groups":
            try:
                x = sorted(sorted(g) for g in x)
            except TypeError:
                pass
    return x

def _same(got, want, kind):
    a, b = _norm(got, kind), _norm(want, kind)
    if isinstance(a, float) or isinstance(b, float):
        try:
            return abs(a - b) <= 1e-6 * max(1.0, abs(b))
        except TypeError:
            return False
    return a == b

def _short(x, n=240):
    s = x if isinstance(x, str) else repr(x)
    return s if len(s) <= n else s[:n] + " ..."

def _explain(e):
    line = next((f.lineno for f in reversed(traceback.extract_tb(e.__traceback__)) if f.filename == "solution.py"), None)
    if isinstance(e, SyntaxError) and e.filename == "solution.py":
        line = e.lineno
        return f"{type(e).__name__}: {e.msg}" + (f" (line {line})" if line else "")
    text = f"{type(e).__name__}: {e}" if str(e) else type(e).__name__
    return _short(text) + (f" (line {line})" if line else "")

def _check(code, spec_json, post):
    send = lambda **m: post(json.dumps(m))
    spec = json.loads(spec_json)
    name = spec["id"]
    ns = {"__name__": "solution"}
    log = io.StringIO()
    try:
        with contextlib.redirect_stdout(log):
            exec(compile(code, "solution.py", "exec"), ns)
    except BaseException as e:
        return send(type="error", msg=_explain(e))
    fn = ns.get(name)
    if not callable(fn):
        return send(type="error", msg=f"Your code needs a function called {name}.")

    def run(args, want, kind, call):
        log = io.StringIO()
        r = {"kind": kind, "ok": False, "call": call}
        t = time.perf_counter()
        try:
            with contextlib.redirect_stdout(log):
                got = fn(*args)
            r["ms"] = round((time.perf_counter() - t) * 1000)
            r["ok"] = bool(_same(got, want, spec["norm"]))
            if not r["ok"]:
                r["got"], r["want"] = _short(got), _short(want)
        except BaseException as e:
            r["err"] = _explain(e)
            r["want"] = _short(want)
        if log.getvalue():
            r["out"] = _short(log.getvalue(), 1500)
        send(type="result", result=r)
        return r["ok"]

    good = True
    for t in json.loads(spec["tests"]):
        call = _short(f"{name}({', '.join(map(repr, t['args']))})")
        send(type="start", kind="small", call=call)
        good = run(copy.deepcopy(t["args"]), t["want"], "small", call) and good

    if good and spec["gen"]:
        call = "a big input, against the clock"
        send(type="start", kind="big", call=call)
        args = eval(spec["gen"], {"R": random.Random(1)})
        model = {}
        exec(spec["sol"], model)
        mine = copy.deepcopy(args)
        t = time.perf_counter()
        want = model[name](*args)
        send(type="limit", ms=round((time.perf_counter() - t) * 1000))
        run(mine, want, "big", call)
    send(type="done")
`;

const WORKER = `
const ready = (async () => {
  importScripts(${JSON.stringify(PYODIDE)} + "pyodide.js");
  const py = await loadPyodide({ indexURL: ${JSON.stringify(PYODIDE)} });
  py.runPython(${JSON.stringify(HARNESS)});
  return py;
})();
ready.then(() => postMessage({ type: "ready" }), (e) => postMessage({ type: "fatal", msg: String(e) }));
onmessage = async (e) => {
  try {
    const py = await ready;
    const check = py.globals.get("_check");
    check(e.data.code, e.data.spec, (s) => postMessage(JSON.parse(s)));
    check.destroy();
  } catch (err) {
    postMessage({ type: "fatal", msg: String(err) });
  }
};
`;

export class Runner {
  private worker: Worker | null = null;
  private isReady = false;
  private failed = false;
  private listener: ((m: Msg) => void) | null = null;

  /** Start loading Python early, while he is still reading the problem. */
  warm(): void {
    if (this.worker) return;
    const url = URL.createObjectURL(new Blob([WORKER], { type: "text/javascript" }));
    const w = new Worker(url);
    this.worker = w;
    this.isReady = false;
    this.failed = false;
    const on = (m: Msg) => {
      if (this.worker !== w) return; // a killed worker's last words
      if (m.type === "ready") {
        this.isReady = true;
        URL.revokeObjectURL(url);
      }
      if (m.type === "fatal") this.failed = true;
      this.listener?.(m);
    };
    w.onmessage = (e: MessageEvent<Msg>) => on(e.data);
    w.onerror = (e) => {
      e.preventDefault();
      on({ type: "fatal", msg: e.message || "Python stopped" });
    };
  }

  stop(): void {
    this.worker?.terminate();
    this.worker = null;
    this.isReady = false;
    this.listener = null;
  }

  check(code: string, spec: CheckSpec, onUpdate: (results: TestResult[], running: string) => void): Promise<CheckResult> {
    if (this.failed) this.stop(); // a failed download gets a fresh try
    this.warm();
    const results: TestResult[] = [];
    return new Promise((resolve) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      let current: { kind: "small" | "big"; call: string } | null = null;
      let limit = 0;

      const finish = (error?: string) => {
        clearTimeout(timer);
        this.listener = null;
        resolve({ results, error, passed: !error && results.length > 0 && results.every((r) => r.ok) });
      };
      const watch = (ms: number, onTimeout: () => void) => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          this.stop();
          onTimeout();
          this.warm(); // ready for the next attempt
        }, ms);
      };
      const tooSlow = () => {
        if (current) {
          results.push({
            kind: current.kind,
            ok: false,
            call: current.call,
            slow: true,
            err:
              current.kind === "big"
                ? `Too slow. Your answers are right, but this took over ${Math.round(Math.max(BIG_MIN_MS, limit) / 1000)} seconds.`
                : `Still running after ${SMALL_MS / 1000} seconds. Probably an endless loop.`,
          });
        }
        finish();
      };
      const send = () => {
        onUpdate([...results], "Running your code…");
        watch(SMALL_MS, tooSlow);
        this.worker?.postMessage({ code, spec: JSON.stringify(spec) });
      };

      this.listener = (m) => {
        if (m.type === "ready") send();
        else if (m.type === "start") {
          current = { kind: m.kind, call: m.call };
          onUpdate([...results], m.kind === "big" ? "Trying a big input…" : "Running your code…");
          watch(m.kind === "big" ? PREP_MS : SMALL_MS, tooSlow);
        } else if (m.type === "limit") {
          limit = m.ms * BIG_FACTOR;
          watch(Math.max(BIG_MIN_MS, limit), tooSlow);
        } else if (m.type === "result") {
          results.push(m.result);
          onUpdate([...results], "Running your code…");
        } else if (m.type === "error") finish(m.msg);
        else if (m.type === "done") finish();
        else {
          const loading = !this.isReady;
          this.stop();
          finish(
            loading
              ? "Couldn't download Python. Check your internet and try again."
              : "Python crashed. This is usually recursion that goes too deep: use a loop or your own stack.",
          );
        }
      };
      if (this.isReady) send();
      else {
        onUpdate([], "Downloading Python, about 10 MB. This can take a minute or two, but only the first time…");
        watch(LOAD_MS, () => finish("Python took too long to load. Check your internet and try again."));
      }
    });
  }
}
