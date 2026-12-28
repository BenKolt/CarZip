// Public station data is in the Nuxt SSR response. Read literals only; never execute page scripts.
const fuelTypes = new Map([
  ["ai92", "92"],
  ["ai95", "95"],
  ["ai95_pulsar", "95+"],
  ["ai100", "100"],
]);
export function parseStations(html: string) {
  const script = html
    .split("window.__NUXT__=")[1]
    ?.split("</script>")[0]
    ?.trim();
  if (!script) throw Error("Missing Rosneft state");
  const names = script.match(/^\(function\(([\w$,]+)\)\{/)?.[1].split(",");
  const at = script.lastIndexOf("}(");
  if (!names || at < 0 || !script.endsWith("));"))
    throw Error("Unknown state format");
  const literals: unknown[] = JSON.parse("[" + script.slice(at + 2, -3) + "]");
  if (names.length !== literals.length)
    throw Error("Incomplete price references");
  const dictionary = new Map(names.map((key, i) => [key, literals[i]]));
  function value(raw: string) {
    return dictionary.has(raw) ? dictionary.get(raw) : JSON.parse(raw);
  }
  const state = script
    .split("stations:{stations:[")[1]
    ?.split("},training:")[0];
  if (!state) throw Error("Missing station list");
  const rawDate = state.match(/pricesUpdateDate:("[^"]+"|[\w$]+)/)?.[1];
  const date =
    rawDate && String(value(rawDate)).match(/^(\d\d)\.(\d\d)\.(\d{4})$/);
  if (!date) throw Error("Missing publication date");
  const source_date = date[3] + "-" + date[2] + "-" + date[1];
  if (new Date(source_date).toISOString().slice(0, 10) !== source_date)
    throw Error("Invalid publication date");
  const stations = [];
  // Skip services, coordinates and all other regions. Keep only the four exact product codes.
  const row =
    /\{id:([\w$]+),title:("(?:[^"\\]|\\.)*"|[\w$]+),address:("(?:[^"\\]|\\.)*"|[\w$]+),brand:([^,]+),currency:([^,]+),type:[^,]+,region:([^,]+),coords:\{[^}]*\},fuelsIds:[^{}]*?,fuels:\[([^\]]*)\]/g;
  for (const [
    ,
    rawId,
    title,
    address,
    brand,
    currency,
    region,
    fuels,
  ] of state.matchAll(row)) {
    if (
      value(region) !== 23 ||
      value(brand) !== "rosneft" ||
      value(currency) !== "RUB"
    )
      continue;
    const id = Number(value(rawId));
    const addr = value(address);
    const number = String(value(title)).match(
      /^АЗ[СК]\s+№?\s*([\d/а-яА-Я-]+)/,
    )?.[1];
    if (
      !Number.isSafeInteger(id) ||
      id < 1 ||
      typeof addr !== "string" ||
      addr.length > 500 ||
      !number
    )
      continue;
    const prices: Record<string, number> = {};
    for (const [, key, p] of fuels.matchAll(/\{id:([^,]+),price:([^,}]+)/g)) {
      const grade = fuelTypes.get(String(value(key)));
      if (!grade) continue;
      const amount = value(p);
      if (typeof amount === "number" && amount >= 20 && amount <= 250)
        prices[grade] = amount;
    }
    if (Object.keys(prices).length) {
      stations.push({
        id,
        number,
        address: addr.replace(/^Краснодарский край,?\s*/i, "").trim(),
        prices,
      });
    }
  }
  if (
    stations.length < 120 ||
    stations.filter((s) => s.prices["95+"]).length < 30 ||
    new Set(stations.map((s) => s.id)).size !== stations.length
  )
    throw Error("Incomplete regional fuel data");
  return { source_date, stations };
}
