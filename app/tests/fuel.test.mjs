import { test } from "node:test";
import assert from "node:assert/strict";
import { parseStations } from "../server/rosneft/parser.ts";
import {
  byRegion,
  commonPrice,
  expired,
  findStations,
  isCatalog,
  pricesFor,
  stationChoice,
  validChoice,
} from "../src/domain/fuel.ts";

function page(count = 125) {
  const rows = Array.from(
    { length: count },
    (_, index) =>
      "{id:" +
      (100 + index) +
      ',title:"АЗС №' +
      (index + 1) +
      ' АО",address:"Краснодарский край, г. Сочи",brand:a,currency:b,type:t,region:c,coords:{lat:1},fuelsIds:new Set([d,e]),servicesIds:new Set([]),fuels:[{id:d,price:76.3,info:x},{id:e,price:f,info:y},{id:"ai92",price:70.1},{id:"ai100",price:101.3},{id:"diesel",price:80}],services:[]}',
  );
  for (const [a, b] of [
    ["region:c", "region:24"],
    ["brand:a", 'brand:"other"'],
    ["currency:b", 'currency:"EUR"'],
  ])
    rows.push(rows[0].replace(a, b));
  return (
    "<script>window.__NUXT__=(function(a,b,c,d,e,f){return {stations:{stations:[" +
    rows.join(",") +
    '],pricesUpdateDate:"27.12.2026"},training:{}}}("rosneft","RUB",23,"ai95","ai95_pulsar",79.4));</script>'
  );
}
test("Rosneft snapshot resolves aliases, only stores regional RUB prices, separates Pulsar from 95", () => {
  const parsed = parseStations(page());
  assert.equal(parsed.source_date, "2026-12-27");
  assert.equal(parsed.stations.length, 125);
  assert.deepEqual(parsed.stations[0], {
    id: 100,
    number: "1",
    address: "г. Сочи",
    prices: { "95+": 79.4, 95: 76.3, 92: 70.1, 100: 101.3 },
  });
});
test("Invalid source, duplicate IDs, missing Pulsar, short snapshots and unexpected scripts are rejected", () => {
  for (const html of [
    "<html></html>",
    page(11),
    page().replace("id:101,", "id:100,"),
    page().replace("ai95_pulsar", "ai95_other"),
    page().replace("27.12", "31.02"),
    page().replace("79.4));", "alert(42)));"),
  ])
    assert.throws(() => parseStations(html));
});
const a = {
  id: 1,
  number: "141",
  address: "г. Сочи, ул. Авиационная, 17/6",
  prices: { "95+": 79.4, 95: 76.3 },
};
const b = {
  id: 2,
  number: "269",
  address: "г. Сочи, п. Красная Поляна",
  prices: { "95+": 79.4 },
};
const c = {
  id: 3,
  number: "242",
  address: "г. Кропоткин, ул. Авиационная, 67",
  prices: { "95+": 75.9, 95: 77 },
};
const noPulsar = {
  id: 4,
  number: "901",
  address: "г. Краснодар",
  prices: { 95: 76.3 },
};
const catalog = {
  source_date: new Date().toISOString().slice(0, 10),
  checked_at: new Date().toISOString(),
  stations: [c, b, a, noPulsar],
};
const garage = { prices: { "95+": 82 } };
test("Find the right address in Sochi, including when a second town has the same street", () => {
  assert.deepEqual(findStations(catalog.stations, "авиационная"), [a, c]);
  assert.deepEqual(findStations(catalog.stations, "Сочи Авиац 17/6"), [a]);
  assert.deepEqual(findStations(catalog.stations, "№269"), [b]);
  assert.deepEqual(findStations(catalog.stations, "красная поляна"), [b]);
  assert.ok(validChoice(stationChoice(a)));
  assert.ok(validChoice(undefined));
  assert.equal(validChoice({ ...stationChoice(a), region: 77 }), false);
});
test("Regional mode counts the most frequent listed price per grade and skips ties", () => {
  assert.deepEqual(commonPrice(catalog.stations, "95+"), {
    price: 79.4,
    count: 2,
    total: 3,
  });
  assert.equal(commonPrice([c, a], "95+").price, undefined);
  assert.deepEqual(pricesFor(garage, byRegion, catalog), {
    "95+": 79.4,
    95: 76.3,
  });
  assert.equal(pricesFor(garage, stationChoice(c), catalog)["95+"], 75.9);
  assert.equal(
    pricesFor(garage, stationChoice(noPulsar), catalog)["95+"],
    undefined,
  );
  assert.deepEqual(
    pricesFor(garage, stationChoice(a), { ...catalog, stations: [b] }),
    {},
  );
  assert.deepEqual(pricesFor(garage, { mode: "manual" }), garage.prices);
  assert.deepEqual(pricesFor(garage, byRegion), {});
});
test("Age is measured in Moscow from publication, even after a successful refresh", () => {
  assert.ok(isCatalog(catalog));
  assert.equal(
    isCatalog({ ...catalog, stations: [{ ...a, prices: { "95+": 0 } }] }),
    false,
  );
  const old = { ...catalog, source_date: "2025-01-01" };
  assert.equal(expired(old, Date.parse("2025-01-03T20:59:59Z")), false);
  assert.equal(expired(old, Date.parse("2025-01-03T21:00:00Z")), true);
  assert.equal(expired(old, Date.parse("2024-12-31T20:59:59Z")), true);
  assert.deepEqual(pricesFor(garage, byRegion, old), {});
});
