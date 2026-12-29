import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { type Entry, type Data } from "../domain/types";
import { money, spent, today } from "../domain/garage";

export function Ownership({
  d,
  all,
  period,
  edit,
}: {
  d: Data;
  all: Entry[];
  period: number;
  edit: () => void;
}) {
  const { purchase } = d;
  const cost = spent(purchase ? all.filter((r) => r.date >= purchase) : all);
  const days = purchase
    ? Math.max(1, 1 + (Date.parse(today()) - Date.parse(purchase)) / 86400000)
    : 0;
  const km = d.initial === undefined ? 0 : d.km - d.initial;
  return (
    <details className="ownership">
      <summary>
        <span>
          {purchase
            ? "С покупки " + purchase.split("-").reverse().join(".")
            : period === 2
              ? "Стоимость владения"
              : "За всё время"}
        </span>
        {(period !== 2 || purchase) && <b>{money(cost)}</b>}
        <ChevronDown size={16} />
      </summary>
      {days > 0 && (
        <dl className="ownerRates">
          {km > 0 && (
            <div>
              <dt>За километр</dt>
              <dd>{money(cost / km)}</dd>
            </div>
          )}
          <div>
            <dt>В день</dt>
            <dd>{money(cost / days)}</dd>
          </div>
          <div>
            <dt>В месяц</dt>
            <dd>{money(cost / Math.max(1, days / 30.44))}</dd>
          </div>
        </dl>
      )}
      {(!days || km <= 0) && (
        <button className="setPurchase" onClick={edit}>
          Указать дату и пробег при покупке <ChevronRight size={16} />
        </button>
      )}
    </details>
  );
}

export function Stats({ rs }: { rs: Entry[] }) {
  const [focus, setFocus] = useState("");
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
  if (!rs.length) return null;
  return (
    <section className="box stats">
      <details open={keys.length > 1}>
        <summary>
          По месяцам <ChevronDown size={16} />
        </summary>
        <div className="bars">
          {keys.map((k) => (
            <button
              key={k}
              aria-label={k + " · " + money(groups[k])}
              aria-pressed={k === focus}
              onClick={() => setFocus(k)}
            >
              <i style={{ height: Math.max(3, (groups[k] * 90) / max) }} />
              {k.slice(5)}.{k.slice(2, 4)}
            </button>
          ))}
        </div>
        <p aria-live="polite">
          {groups[focus] != null
            ? focus.split("-").reverse().join(".") +
              " · " +
              money(groups[focus])
            : "Нажми на столбец, чтобы увидеть сумму"}
        </p>
      </details>
      {!!repairs.length && (
        <div className="topRepairs">
          <h4>Самые дорогие ремонты</h4>
          {repairs.map((r) => (
            <p className="sumLine" key={r.id}>
              <span>{r.title}</span>
              <b>{money(r.sum)}</b>
            </p>
          ))}
        </div>
      )}
    </section>
  );
}
