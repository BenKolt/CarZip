import type { Entry } from "./types";

const orderKeys = [
  "title",
  "cause",
  "work",
  "note",
  "shop",
  "number",
  "sum",
  "km",
  "date",
] as const;
export type OrderKey = (typeof orderKeys)[number];
export type OrderFields = Record<OrderKey, string>;
export function initialOrder(
  edit: Entry | undefined,
  mileage: number,
  today: string,
): OrderFields {
  const o = edit?.order;
  return {
    title: edit?.title ?? "",
    cause: o?.cause ?? "",
    work: o?.work ?? "",
    note: edit?.note ?? "",
    shop: o?.shop ?? "",
    number: o?.number ?? "",
    sum: edit ? String(edit.sum) : "",
    km: String(edit?.km ?? mileage),
    date: edit?.date ?? today,
  };
}

// Accept ruble amounts from Russian keyboards and pasted receipts. Empty is optional.
export function amount(value: string) {
  const n = value
    .trim()
    .replace(/[\s\u202f]/g, "")
    .replace(",", ".");
  return !n ? 0 : /^\d{1,10}(?:\.\d{0,2})?$/.test(n) ? Number(n) : NaN;
}
export function addCosts(labor: string, parts: string) {
  return (
    (Math.round(amount(labor) * 100) + Math.round(amount(parts) * 100)) / 100
  );
}

export function parseOrder(text: string): OrderFields {
  const raw = text
    .replace(/[\u00A0\u202F\t]/g, " ")
    .replace(/\r\n?/g, "\n")
    .replace(/ +/g, " ");
  const match = (re: RegExp) => raw.match(re)?.[1]?.trim() || "";
  const date =
    match(
      /(?:дата(?: выдачи| открытия| заказа)?|от)[ :]*(\d{2}[./-]\d{2}[./-]20\d\d)/i,
    ) || match(/(\d{2}[./-]\d{2}[./-]20\d\d)/);
  const iso = date.split(/[./-]/).reverse().join("-");
  const day = new Date(iso);
  const lines = raw
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const totals = Array.from(
    raw.matchAll(
      /(?:итого(?: к оплате)?|всего к оплате|к оплате|общая стоимость|сумма заказа|всего по заказ[у-]*)[^\d\n]{0,20}\n? *(\d(?:[\d ]*\d)?(?:[.,]\d{1,2})?)(?![.,]\d|\d)/gi,
    ),
  ).filter(([s]) => !/скидк|налог|ндс|запчаст|работ/i.test(s.split(/\d/)[0]));
  const total =
    totals.filter(([s]) => /к оплате/i.test(s)).at(-1) ?? totals.at(-1);
  const sum = total?.[1].replaceAll(" ", "").replace(",", ".") ?? "";
  const km = match(
    /(?:пробег|одометр)[^\d\n]{0,12}(\d{1,3}(?: \d{3}){1,2}|\d{1,7})(?!\d)/i,
  ).replaceAll(" ", "");
  const title = match(
    /(?:причина обращения|заявка клиента|жалобы? клиента|неисправность|проблема|повод обращения) *[:—-] *([^\n]+)/i,
  );
  const work = lines.filter(
    (l) =>
      /замен|ремонт|сняти|установ|диагност|промыв|^работ[аы] *:/i.test(l) &&
      !/к оплате|итого|итоговая|сумма|^причина|^проблема|жалоб|^ооо|^ип |^автосервис/i.test(
        l,
      ),
  );
  const number = match(
    /(?:заказ[ -–—]*наряд|з[ /-]н|наряд-заказ) *(?:№|N[oо°]?\.?|#)? *:? *([\wа-яё/-]*\d[\wа-яё/-]*)/i,
  );
  return {
    date:
      Number.isFinite(day.valueOf()) && day.toISOString().slice(0, 10) === iso
        ? iso
        : "",
    sum: Number.isFinite(amount(sum)) ? sum : "",
    km,
    number,
    shop:
      match(
        /(?:^|\n) *(?:автосервис|исполнитель|сто)(?: *[:—-] *| +)([^\n]+)/i,
      ) ||
      lines.find((l) => /^(ООО|ИП) /i.test(l)) ||
      "",
    title:
      title || work[0]?.replace(/^работ[аы] *: */i, "").slice(0, 100) || "",
    cause: match(
      /(?:выявленная причина|причина неисправности|причина|диагноз) *[:—-] *([^\n]+)/i,
    ),
    work: work.join("\n"),
    note: lines
      .filter(
        (l) =>
          /артикул|запчаст|фильтр|масло|антифриз|\b[A-Z0-9-]{6,}\b/i.test(l) &&
          !work.includes(l) &&
          !/заказ[ -]*наряд|итого|^проблема|^причина/i.test(l),
      )
      .join("\n"),
  };
}

export function mergeOrder(
  current: OrderFields,
  parsed: OrderFields,
  touched: Set<OrderKey>,
  editing: boolean,
  today: string,
) {
  const fields = { ...current };
  const keys = orderKeys.filter((k) => {
    if (!parsed[k] || touched.has(k) || current[k] === parsed[k]) return false;
    if (k === "date" && parsed.date > today) return false;
    return !current[k] || (!editing && (k === "km" || k === "date"));
  });
  for (const key of keys) fields[key] = parsed[key];
  return { fields, keys };
}
export const isOrder = (r: Entry) => Boolean(r.order);
export const orderFileTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];
export function fileIssue(f: File) {
  if (!orderFileTypes.includes(f.type))
    return "Подойдут PDF, JPG, PNG или WebP.";
  if (!f.size || f.size > 10485760) return "Выбери непустой файл до 10 МБ.";
  return "";
}
