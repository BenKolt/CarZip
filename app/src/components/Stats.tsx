import { useState } from "react";
import { type Entry, type Data } from "../domain/types";
import { money, today } from "../domain/garage";

export function Stats({ d, rs, all }: { d: Data; rs: Entry[]; all: Entry[] }) {
  const [focus, setFocus] = useState("");
  const since = all.filter((r) => !d.purchase || r.date >= d.purchase),
    cost = since.reduce((s, r) => s + r.sum, 0);
  const days = d.purchase
    ? Math.max(1, 1 + (Date.parse(today()) - Date.parse(d.purchase)) / 86400000)
    : 0;
  const km = d.initial === undefined ? 0 : d.km - d.initial;
  const groups: Record<string, number> = {};
  for (const r of rs) {
    const key = r.date.slice(0, 7);
    groups[key] = (groups[key] || 0) + r.sum;
  }
  const keys = Object.keys(groups).sort(),
    max = Math.max(1, ...Object.values(groups));
  const repairs = rs
    .filter((r) => r.type === "Ремонт")
    .sort((a, b) => b.sum - a.sum)
    .slice(0, 3);
  return (
    <section className="box stats">
      <p>
        {d.purchase
          ? "Владение с " + d.purchase.split("-").reverse().join(".")
          : "Все записи · укажи дату покупки в настройках"}
      </p>
      <strong>{money(cost)}</strong>
      <div className="grade">
        {[
          [km > 0 && days ? money(cost / km) : "—", "за км"],
          [days ? money(cost / days) : "—", "в день"],
          [days ? money(cost / Math.max(1, days / 30.44)) : "—", "в месяц"],
        ].map(([n, k]) => (
          <div key={k}>
            {n}
            <p>{k}</p>
          </div>
        ))}
      </div>
      {keys.length > 0 && (
        <>
          <h4>По месяцам</h4>
          <div className="bars">
            {keys.map((k) => (
              <button key={k} onClick={() => setFocus(k)}>
                <i
                  style={{
                    height: Math.max(3, (groups[k] * 90) / max),
                    background: k === focus ? "white" : "var(--y)",
                  }}
                />
                {k.slice(5)}.{k.slice(2, 4)}
              </button>
            ))}
          </div>
          <p>
            {groups[focus] != null
              ? focus + " · " + money(groups[focus])
              : "Нажми на столбец, чтобы увидеть сумму"}
          </p>
        </>
      )}
      {!!repairs.length && (
        <>
          <h4>Самые дорогие ремонты</h4>
          {repairs.map((r) => (
            <p className="rate" key={r.id}>
              {r.title}
              <b>{money(r.sum)}</b>
            </p>
          ))}
        </>
      )}
    </section>
  );
}
