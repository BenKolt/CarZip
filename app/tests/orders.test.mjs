import { fileIssue } from "../src/domain/files.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addCosts,
  amount,
  parseOrder,
  initialOrder,
  mergeOrder,
  isOrder,
} from "../src/domain/orders.ts";

const raw =
  "Заказ-наряд № A-125 от 12.02.2025\nСТО Гараж\nПробег 143\u202f002 км\nПроблема: Течь антифриза\nПричина: Лопнул патрубок\nЗамена патрубка\nИтого: 4 325,63\nК оплате: 4 001,01 ₽\nВ т. ч. НДС 12,39";
const order = parseOrder(raw);
test("Read Russian order fields, prefer final total, ignore invalid dates", () => {
  assert.equal(order.date, "2025-02-12");
  assert.equal(order.number, "A-125");
  assert.equal(order.title, "Течь антифриза");
  assert.equal(order.cause, "Лопнул патрубок");
  assert.equal(order.work, "Замена патрубка");
  assert.equal(order.shop, "Гараж");
  assert.equal(order.km, "143002");
  assert.equal(order.sum, "4001.01");
  assert.equal(parseOrder("Стоимость ремонта 5000").shop, "");
  assert.equal(parseOrder("31.02.2024").date, "");
});
test("Preserve manual changes, existing totals and mileage on edit", () => {
  const now = "2026-03-01";
  const fields = {
    ...initialOrder(undefined, 150000, now),
    title: "Другое",
    note: "Сохранить",
  };
  const added = mergeOrder(fields, order, new Set(["sum", "date"]), false, now);
  assert.equal(added.fields.title, "Другое");
  assert.equal(added.fields.date, now);
  assert.equal(added.fields.km, order.km);
  assert.equal(added.fields.sum, "");
  assert.equal(added.fields.note, "Сохранить");
  assert.equal(added.fields.work, order.work);
  assert.equal(fields.km, "150000");
  const old = mergeOrder({ ...fields, sum: "0" }, order, new Set(), true, now);
  assert.equal(old.fields.date, now);
  assert.equal(old.fields.km, "150000");
  assert.equal(old.fields.sum, "0");
  assert.equal(
    mergeOrder(fields, order, new Set(), false, "2024-01-01").fields.date,
    now,
  );
});
test("Kopeck arithmetic and formats", () => {
  assert.equal(addCosts("1 000,10", "2000.20"), 3000.3);
  assert.equal(amount("123\u00a0456,02"), 123456.02);
  assert.equal(amount(""), 0);
  assert.equal(addCosts("0,1", "0.2"), 0.3);
  for (const s of ["-10", "1e10", "12,345", "три"])
    assert.ok(Number.isNaN(amount(s)));
});
test("Attachment boundaries and orders without scans", () => {
  assert.ok(isOrder({ order: { number: "", docs: [] } }));
  assert.ok(!isOrder({ type: "Заправка" }));
  assert.equal(fileIssue({ type: "image/jpeg", size: 10485760 }), "");
  assert.ok(fileIssue({ type: "image/png", size: 10485761 }));
  assert.ok(fileIssue({ type: "text/html", size: 42 }));
  assert.ok(fileIssue({ type: "application/pdf", size: 0 }));
});
