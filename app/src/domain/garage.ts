import type { Entry, Data, Change } from "./types";

export const kinds = [
  "Заправка",
  "Обслуживание",
  "Ремонт",
  "Тюнинг",
  "Кодировка",
  "Прочее",
  "План",
];
export const fmt = (n: number) =>
    n.toLocaleString("ru-RU", { maximumFractionDigits: 2 }),
  money = (n: number) =>
    (Math.round(n * 100) % 100
      ? n.toLocaleString("ru-RU", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : fmt(n)) + " ₽";
export const today = () => new Date().toLocaleDateString("sv-SE"),
  key = "f20-os-v1";
export const start: Data = {
  km: 0,
  rows: [],
  photos: [],
  target: 0,
  task: "Замена масла",
};
export const grades = ["95+", "92", "95", "100"];
export const pricesOf = (d: Data): Record<string, number> => ({
  "95+": 75.09,
  ...d.prices,
});
export const decimal = (s: string) => Number(s.replace(",", "."));
export const isMod = (type: string) =>
  type === "Тюнинг" || type === "Кодировка";
export const validChange = (m?: Change) =>
  m === undefined ||
  (!!m &&
    typeof m.retired === "boolean" &&
    [m.area, m.code, m.before, m.after].every((x) => typeof x === "string"));
export const changeText = (r: Entry) =>
  [r.change?.area, r.change?.code, r.change?.before, r.change?.after].join(" ");
export const spent = (rs: Entry[]) => rs.reduce((a, b) => a + b.sum, 0);
export function summarize(d: Data, period: number) {
  const rows = [...d.rows].sort(
    (a, b) => b.date.localeCompare(a.date) || b.km - a.km,
  );
  const actual = rows.filter((r) => r.type !== "План"),
    fuel = actual
      .filter((r) => r.type === kinds[0])
      .sort((a, b) => b.km - a.km);
  const first = fuel.findIndex((r) => r.full),
    last = fuel.findIndex((r, i) => i > first && r.full);
  const avg =
    last > first && fuel[first].km > fuel[last].km
      ? fmt(
          (fuel.slice(first, last).reduce((s, r) => s + r.litres, 0) * 100) /
            (fuel[first].km - fuel[last].km),
        )
      : null;
  const subset = actual.filter((r) =>
    r.date.startsWith(today().slice(0, [7, 4, 0][period])),
  );
  const items = [...(d.items || [])].sort(
      (a, b) => a.last + a.interval - b.last - b.interval,
    ),
    wishes = d.wishes || [];
  const firstItem = items[0],
    near = firstItem ? firstItem.last + firstItem.interval : 0;
  const closest = near && (!d.target || near < d.target) ? near : d.target;
  const left = closest - d.km;
  const prices = pricesOf(d);
  const mods = rows.filter((r) => isMod(r.type));
  const monthRows = actual.filter((r) =>
    r.date.startsWith(today().slice(0, 7)),
  );
  const days = Array.from({ length: new Date().getDate() }, (_, i) =>
    spent(monthRows.filter((r) => Number(r.date.slice(-2)) === i + 1)),
  );
  return {
    rows,
    actual,
    avg,
    subset,
    items,
    wishes,
    firstItem,
    near,
    closest,
    left,
    prices,
    mods,
    monthRows,
    days,
  };
}
