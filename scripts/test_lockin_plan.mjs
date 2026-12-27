// Unit tests for lib/lockinPlan.ts.
// Run: node --experimental-strip-types --test scripts/test_lockin_plan.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { needsOf, planDay, urgencyFor } from "../lib/lockinPlan.ts";

const it = (key, track, minutes, title = key) => ({ key, track, minutes, title, how: [], score: 5, rank: 5, scoreKey: key });
const none = () => false;
const base = { budget: 120, phoneOpen: false, choice: { skip: [], pin: null } };
const keys = (l) => l.map((x) => x.key);

test("picks fit the time, and at least one always shows", () => {
  const list = [it("a", "t20", 90), it("b", "brand", 60), it("c", "systems", 30)];
  assert.deepEqual(keys(planDay(list, none, base).picks), ["a", "c"]);
  assert.deepEqual(keys(planDay(list, none, { ...base, budget: 30 }).picks), ["a"]);
});

test("one track cannot fill the day", () => {
  const list = [it("a", "t20", 10), it("b", "t20", 10), it("c", "t20", 10), it("d", "brand", 10)];
  const p = planDay(list, none, base);
  assert.deepEqual(keys(p.picks), ["a", "b", "d"]);
  assert.deepEqual(keys(p.later), ["c"]);
});

test("walk-ins wait in Later unless pinned", () => {
  const list = [it("clinic:x", "clinic", 45), it("a", "t20", 10)];
  assert.equal(planDay(list, none, base).focus.key, "a");
  assert.equal(planDay(list, none, { ...base, choice: { skip: [], pin: "clinic:x" } }).focus.key, "clinic:x");
});

test("calls lead only while the phone is around", () => {
  const list = [it("home:x", "seniors", 10), it("a", "t20", 10)];
  assert.equal(planDay(list, none, base).focus.key, "a");
  assert.equal(planDay(list, none, { ...base, phoneOpen: true }).focus.key, "home:x");
});

test("ticking keeps the same picks; skipping swaps one in", () => {
  const list = [it("a", "t20", 60), it("b", "brand", 60), it("c", "systems", 60)];
  const ticked = planDay(list, (x) => x.key === "a", base);
  assert.deepEqual(keys(ticked.picks), ["a", "b"]);
  assert.equal(ticked.focus.key, "b");
  const skipped = planDay(list, none, { ...base, choice: { skip: ["a"], pin: null } });
  assert.deepEqual(keys(skipped.picks), ["b", "c"]);
  assert.deepEqual(keys(skipped.later), ["a"]);
});

test("urgency: due today up, a day late higher, weeks late sinks", () => {
  assert.equal(urgencyFor(undefined, "2026-12-27"), 0);
  assert.equal(urgencyFor("2026-12-28", "2026-12-27"), 0);
  assert.equal(urgencyFor("2026-12-27", "2026-12-27"), 2);
  assert.equal(urgencyFor("2026-12-26", "2026-12-27"), 3);
  assert.equal(urgencyFor("2026-11-23", "2026-12-27"), -3);
});

test("needsOf reads the key first, then the title", () => {
  assert.equal(needsOf(it("d-auto-1", "clinic", 45, "Walk to New Delhi Dental Centre")), "outside");
  assert.equal(needsOf(it("d-auto-2", "seniors", 30, "Call Dua Care Homes")), "phone");
  assert.equal(needsOf(it("h", "handoff", 15, "Callback URL needs fixing")), null);
});
