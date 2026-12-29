import { fmt } from "../domain/garage";
import { type AppModel } from "../hooks/useCarZip";

export function Diagnostics(
  props: Pick<
    AppModel,
    "csv" | "parse" | "cols" | "headers" | "col" | "channel"
  >,
) {
  const { csv, parse, cols, headers, col, channel } = props;
  const vals = csv.map((a) => a[col]).filter(Number.isFinite),
    min = Math.min(...vals),
    max = Math.max(...vals);
  return (
    <section className="box">
      <h3>Логи BimmerLink</h3>
      <p>
        Выбери CSV с названиями параметров в первой строке. График покажет
        первые 50 000 измерений по порядку.
      </p>
      <input
        type="file"
        aria-label="Загрузить CSV из BimmerLink"
        accept=".csv"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const [h, ...lines] = (await f.text()).trim().split(/\r?\n/),
            sep = h.includes(";") ? ";" : h.includes("\t") ? "\t" : ",";
          const a = lines.slice(0, 50000).map((l) =>
            l.split(sep).map((x) => {
              const y = x.replaceAll('"', "").trim().replace(",", ".");
              return y ? Number(y) : NaN;
            }),
          );
          const names = h.split(sep),
            idx = names.findIndex((_, i) =>
              a.some((row) => Number.isFinite(row[i])),
            );
          if (idx < 0) return alert("Нет числовых данных");
          headers(names);
          channel(idx);
          parse(a);
        }}
      />
      {cols.length > 0 && (
        <>
          <select
            aria-label="Параметр лога"
            value={col}
            onChange={(e) => channel(+e.target.value)}
          >
            {cols.map((c, i) => (
              <option value={i} key={i}>
                {c}
              </option>
            ))}
          </select>
          {vals.length > 1 ? (
            <>
              <svg
                role="img"
                aria-label={cols[col]}
                viewBox="0 0 800 220"
                className="w-full"
              >
                <polyline
                  stroke="var(--y)"
                  strokeWidth="2"
                  fill="none"
                  points={vals
                    .map(
                      (n, i) =>
                        (i * 800) / (vals.length - 1) +
                        "," +
                        (210 - (200 * (n - min)) / (max - min || 1)),
                    )
                    .join(" ")}
                />
              </svg>
              Мин. {fmt(min)} · Макс. {fmt(max)}
            </>
          ) : (
            "Недостаточно данных"
          )}
        </>
      )}
    </section>
  );
}
