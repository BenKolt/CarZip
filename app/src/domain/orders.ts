export function parseOrder(text: string) {
  const match = (re: RegExp) => text.match(re)?.[1]?.trim() || "";
  const date = match(/(\d{2}[./-]\d{2}[./-]20\d\d)/);
  const total =
    Array.from(
      text.matchAll(
        /(?:итого(?: к оплате)?|всего к оплате|к оплате|общая стоимость)[^\d\n]*([\d ]+(?:[.,]\d{1,2})?)/gi,
      ),
    ).pop()?.[1] || "";
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  return {
    date: date.split(/[./-]/).reverse().join("-"),
    sum: total.replaceAll(" ", "").replace(",", "."),
    km: match(/(?:пробег|одометр)\D{0,8}([\d ]{3,10})/i).replaceAll(" ", ""),
    number: match(/заказ[ -]*наряд\s*(?:№|N|#)?\s*([\wа-яё/-]*\d[\wа-яё/-]*)/i),
    shop:
      match(/(?:автосервис|исполнитель|СТО)\s*[:—-]?\s*([^\n]+)/i) ||
      lines.find((l) => /^(ООО|ИП)\s/i.test(l)) ||
      "",
    work: lines
      .filter((l) =>
        /замен|ремонт|сняти|установ|диагност|работа|промыв/i.test(l),
      )
      .join("\n"),
    note: lines
      .filter((l) =>
        /артикул|запчаст|фильтр|масло|антифриз|\b[A-Z0-9-]{6,}\b/i.test(l),
      )
      .join("\n"),
  };
}
