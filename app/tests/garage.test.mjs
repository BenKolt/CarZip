import { test } from "node:test";
import assert from "node:assert/strict";
import {
  summarize,
  pricesOf,
  spent,
  start,
  decimal,
  grades,
  key,
  validChange,
} from "../src/domain/garage.ts";
import { parseOrder } from "../src/domain/orders.ts";
test("Existing local storage, default fuel and custom prices", () => {
  assert.equal(key, "f20-os-v1");
  assert.deepEqual(grades, ["95+", "92", "95", "100"]);
  assert.equal(pricesOf(start)["95+"], undefined);
  assert.equal(decimal("10,0"), 10);
  assert.equal(pricesOf({ ...start, prices: { "95+": 78 } })["95+"], 78);
});
test("Legacy records, plans, full tank intervals and next service", () => {
  const fuel = (km, litres, full) => ({
    km,
    litres,
    full,
    date: "2025-01-01",
    type: "Заправка",
    sum: 1,
  });
  const data = {
    ...start,
    target: 1000,
    km: 600,
    items: [{ last: 400, interval: 400 }],
    rows: [
      fuel(100, 50, true),
      fuel(400, 20, false),
      fuel(600, 25, true),
      { date: "2025-01-01", type: "План", sum: 999 },
      { date: "2025-01-01", type: "Кодировка", sum: 10 },
    ],
  };
  const original = structuredClone(data);
  const s = summarize(data, 2);
  assert.equal(s.avg, "9");
  assert.equal(spent(s.subset), 13);
  assert.equal(s.mods.length, 1);
  assert.ok(validChange(s.mods[0].change));
  assert.equal(s.left, 200);
  assert.deepEqual(data, original);
});
test("Russian order fields and comma decimal", () => {
  const o = parseOrder(
    "Заказ-наряд № 1234\n20.12.2025\nПробег 123 000\nЗамена фильтра\nИтого 3 400,50",
  );
  assert.equal(o.number, "1234");
  assert.equal(o.date, "2025-12-20");
  assert.equal(o.sum, "3400.50");
  assert.equal(o.km, "123000");
});
