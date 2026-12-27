import { useState } from "react";
import {
  CodeXml,
  Search,
  ArrowRight,
  Plus,
  Pencil,
  SlidersHorizontal,
} from "lucide-react";
import { type Entry } from "../domain/types";
import { fmt, money, changeText } from "../domain/garage";

export function Modifications({
  rows,
  record,
}: {
  rows: Entry[];
  record: (r?: Entry, k?: string) => void;
}) {
  const [group, pickGroup] = useState("Все"),
    [term, find] = useState("");
  const all = rows;
  const needle = term.trim().toLowerCase();
  const visible = all.filter(
    (r) =>
      (group === "Все" || r.type === group) &&
      [r.title, r.note, changeText(r)].join(" ").toLowerCase().includes(needle),
  );
  return (
    <section className="changes">
      <div className="changeActions">
        <button onClick={() => record(undefined, "Тюнинг")}>
          <SlidersHorizontal />
          <span>Тюнинг</span>
          <Plus />
        </button>
        <button onClick={() => record(undefined, "Кодировка")}>
          <CodeXml />
          <span>Кодировка</span>
          <Plus />
        </button>
      </div>
      {!all.length ? (
        <div className="changeEmpty">
          <p>Выбери, что добавишь первым</p>
          <span>
            В тюнинге можно записать замену дисков или установку ДХО. В
            кодировках — изменённые функции и их исходные значения.
          </span>
        </div>
      ) : (
        <>
          <div className="changeTools">
            <div className="filters">
              {["Все", "Тюнинг", "Кодировка"].map((g) => (
                <button
                  key={g}
                  aria-pressed={group === g}
                  className={group === g ? "active" : ""}
                  onClick={() => pickGroup(g)}
                >
                  {g === "Кодировка" ? "Кодировки" : g}
                  <span>
                    {g === "Все"
                      ? all.length
                      : all.filter((r) => r.type === g).length}
                  </span>
                </button>
              ))}
            </div>
            <label>
              <Search size={16} />
              <input
                aria-label="Поиск доработок"
                type="search"
                value={term}
                onChange={(e) => find(e.target.value)}
                placeholder="Название, блок или артикул"
              />
            </label>
          </div>
          <div className="changeList">
            {visible.map((r) => {
              const m = r.change,
                coding = r.type === "Кодировка",
                Icon = coding ? CodeXml : SlidersHorizontal;
              return (
                <button
                  className="changeCard"
                  key={r.id}
                  onClick={() => record(r)}
                >
                  <span className="changeTop">
                    <Icon size={16} />
                    {r.type}
                    <span className={m?.retired ? "off" : ""}>
                      {m?.retired
                        ? coding
                          ? "Отменена"
                          : "Снято"
                        : coding
                          ? "Активна"
                          : "Установлено"}
                    </span>
                    <Pencil size={15} />
                  </span>
                  <b>{r.title}</b>
                  {(m?.area || m?.code) && (
                    <span className="changeArea">
                      {[m.area, m.code].filter(Boolean).join(" · ")}
                    </span>
                  )}
                  {(m?.before || m?.after) && (
                    <span className="changeValues">
                      {m.before && (
                        <span>
                          <small>Было</small>
                          {m.before}
                        </span>
                      )}
                      {m.before && m.after && <ArrowRight size={17} />}
                      {m.after && (
                        <span>
                          <small>Стало</small>
                          {m.after}
                        </span>
                      )}
                    </span>
                  )}
                  {r.note && <span className="changeNote">{r.note}</span>}
                  <span className="changeFoot">
                    {r.date.split("-").reverse().join(".")} · {fmt(r.km)} км
                    {r.sum > 0 && <b>{money(r.sum)}</b>}
                  </span>
                </button>
              );
            })}
          </div>
          {!visible.length && (
            <div className="changeEmpty">
              <p>{needle ? "Ничего не найдено" : "Здесь пока нет записей"}</p>
              <button
                onClick={() => {
                  find("");
                  pickGroup("Все");
                }}
              >
                Показать все
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
