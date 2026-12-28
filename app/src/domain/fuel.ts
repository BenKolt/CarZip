import type { Data } from "./types";
import { grades } from "./garage.ts";

export type Station = {
  id: number;
  number: string;
  address: string;
  prices: Record<string, number>;
};
export type Catalog = {
  source_date: string;
  checked_at: string;
  stations: Station[];
};
export type FuelChoice =
  | { mode: "manual" }
  | { mode: "region"; region: 23 }
  | ({ mode: "station"; region: 23 } & Pick<
      Station,
      "id" | "number" | "address"
    >);
export const byRegion: FuelChoice = { mode: "region", region: 23 };
export const stationChoice = ({
  id,
  number,
  address,
}: Station): FuelChoice => ({
  mode: "station",
  region: 23,
  id,
  number,
  address,
});
export const labelOf = (g: string) => (g === "95+" ? "Пульсар-95" : "АИ-" + g);
export const perLitre = (price?: number) =>
  price ? price.toFixed(2).replace(".", ",") + " ₽/л" : "—";
export const dateOf = (s: string) => s.split("-").reverse().join(".");
export const shortSource = (s: FuelChoice) =>
  s.mode === "manual"
    ? "Вручную"
    : s.mode === "station"
      ? "АЗС №" + s.number
      : "Краснодарский край";
export const displayStation = (
  v: unknown,
): v is Pick<Station, "id" | "number" | "address"> => {
  if (!v || typeof v !== "object") return false;
  const s = v as Station;
  return (
    Number.isSafeInteger(s.id) &&
    s.id > 0 &&
    typeof s.address === "string" &&
    s.address.length > 0 &&
    s.address.length <= 500 &&
    typeof s.number === "string" &&
    s.number.length > 0 &&
    s.number.length < 24
  );
};
export function validChoice(v?: FuelChoice) {
  return (
    v === undefined ||
    (!!v &&
      (v.mode === "manual" ||
        (v.region === 23 &&
          (v.mode === "region" ||
            (v.mode === "station" && displayStation(v))))))
  );
}
export function isCatalog(v: unknown): v is Catalog {
  const c = v as Catalog;
  return (
    !!c &&
    typeof c.source_date === "string" &&
    /^\d{4}-\d\d-\d\d$/.test(c.source_date) &&
    Number.isFinite(Date.parse(c.source_date)) &&
    typeof c.checked_at === "string" &&
    Number.isFinite(Date.parse(c.checked_at)) &&
    Array.isArray(c.stations) &&
    c.stations.length > 0 &&
    c.stations.every(
      (s: Station) =>
        displayStation(s) &&
        s.prices &&
        typeof s.prices === "object" &&
        Object.entries(s.prices).every(
          ([g, p]) =>
            grades.includes(g) && Number.isFinite(p) && p >= 20 && p <= 250,
        ),
    )
  );
}
export function expired(c: Catalog, now = Date.now()) {
  const age = now - Date.parse(c.source_date + "T00:00:00+03:00");
  return age >= 3 * 86400000 || age < 0;
}
export function commonPrice(stations: Station[], grade: string) {
  const frequencies = new Map<number, number>();
  let total = 0;
  for (const s of stations) {
    const price = s.prices[grade];
    if (!price) continue;
    total++;
    frequencies.set(price, (frequencies.get(price) || 0) + 1);
  }
  const [first, second] = [...frequencies].sort((a, b) => b[1] - a[1]);
  if (!first || first[1] === second?.[1])
    return { price: undefined, count: 0, total };
  return { price: first[0], count: first[1], total };
}
export function pricesFor(
  d: Pick<Data, "prices">,
  choice: FuelChoice,
  c?: Catalog,
): Record<string, number> {
  if (choice.mode === "manual") return d.prices || {};
  if (!c || expired(c)) return {};
  if (choice.mode === "station")
    return c.stations.find((s) => s.id === choice.id)?.prices || {};
  const result: Record<string, number> = {};
  for (const grade of grades) {
    const { price } = commonPrice(c.stations, grade);
    if (price) result[grade] = price;
  }
  return result;
}
function words(s: string) {
  return s
    .toLowerCase()
    .replaceAll("ё", "е")
    .replace(/[^а-яa-z0-9]+/g, " ")
    .trim();
}
export function findStations(list: Station[], query: string) {
  const terms = words(query).split(" ");
  return list
    .filter((s) => {
      const haystack = words("АЗС " + s.number + " " + s.address);
      return terms.every((t) => haystack.includes(t));
    })
    .sort((a, b) => {
      const priority = (s: Station) =>
        s.number === query.trim().replace(/^№\s*/, "")
          ? 0
          : /г\.\s*Сочи(?=,|\s|$)/u.test(s.address)
            ? 1
            : 2;
      return (
        priority(a) - priority(b) || a.address.localeCompare(b.address, "ru")
      );
    });
}
