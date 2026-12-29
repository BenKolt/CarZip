import { useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import { changeText, kinds, spent, money } from "../domain/garage";
import { isOrder } from "../domain/orders";
import type { Entry } from "../domain/types";
import type { AppModel } from "../hooks/useCarZip";
import { EntryList } from "../components/EntryList";

const month = new Intl.DateTimeFormat("ru-RU", {
  month: "long",
  year: "numeric",
});
const categories = ["Все", "Заказ-наряды", ...kinds];
function matches(r: Entry, query: string) {
  const o = r.order;
  return [
    r.title,
    r.note,
    r.type,
    r.date,
    r.km,
    r.sum,
    changeText(r),
    o?.cause,
    o?.work,
    o?.shop,
    o?.number,
    ...(o?.docs || []).map((d) => d.name),
  ]
    .join(" ")
    .toLowerCase()
    .includes(query);
}

export function Journal(props: AppModel) {
  const { filter, choose, search, query, rows } = props;
  const [all, toggle] = useState(false);

  const text = search.trim().toLowerCase();
  const groups = new Map<string, Entry[]>();
  for (const r of rows) {
    if (
      filter !== "Все" &&
      filter !== r.type &&
      !(filter === "Заказ-наряды" && isOrder(r))
    )
      continue;
    if (text && !matches(r, text)) continue;
    const period = r.date.slice(0, 7);
    if (!groups.has(period)) groups.set(period, []);
    groups.get(period)!.push(r);
  }
  const visible = categories.slice(0, 3);
  if (!visible.includes(filter)) visible[2] = filter;
  return (
    <>
      <div className="journalTools">
        <Search size={18} />
        <input
          aria-label="Поиск по бортжурналу"
          type="search"
          value={search}
          placeholder="Проблема, сервис, номер или деталь"
          onChange={(e) => query(e.target.value)}
        />
        {search && (
          <button aria-label="Очистить поиск" onClick={() => query("")}>
            <X size={18} />
          </button>
        )}
      </div>
      <div className="journalFilter">
        <div
          id="journalCategories"
          className={"filters" + (all ? " expanded" : "")}
        >
          {categories.map((k) => (
            <button
              key={k}
              className={
                (filter === k ? "active " : "") +
                (visible.includes(k) ? "primaryFilter" : "")
              }
              aria-pressed={filter === k}
              onClick={() => {
                choose(k);
                toggle(false);
              }}
            >
              {k}
            </button>
          ))}
        </div>
        <button
          className="allFilters"
          aria-controls="journalCategories"
          aria-expanded={all}
          aria-label="Все категории"
          onClick={() => toggle(!all)}
        >
          <ChevronDown size={18} />
        </button>
      </div>
      {!groups.size &&
        (text ? (
          <div className="journalEmpty">
            По этому запросу нет записей
            <button
              onClick={() => {
                query("");
                choose("Все");
              }}
            >
              Сбросить поиск и фильтр
            </button>
          </div>
        ) : (
          <EntryList {...props} entries={[]} />
        ))}
      {Array.from(groups, ([period, items]) => {
        const actual = items.filter((r) => r.type !== "План");
        const date = new Date(period + "-01T12:00:00");
        return (
          <section className="monthGroup" key={filter + period}>
            <div className="monthHeading">
              <h3>
                {isNaN(date.valueOf())
                  ? period
                  : month.format(date).replace(/ г\.$/, "")}
              </h3>
              {actual.length > 0 && <span>{money(spent(actual))}</span>}
            </div>
            <EntryList {...props} entries={items} />
          </section>
        );
      })}
    </>
  );
}
