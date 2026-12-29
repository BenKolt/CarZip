import { money, spent, kinds } from "../domain/garage";
import { Stats, Ownership } from "../components/Stats";
import { type AppModel } from "../hooks/useCarZip";
import { EntryList } from "../components/EntryList";

const periods = ["Этот месяц", "Этот год", "Всё время"];

export function Finance(props: AppModel) {
  const { d, period, range, actual, subset, show } = props;
  const total = spent(subset);
  const categories = kinds
    .slice(0, -1)
    .map((label) => {
      const rows = subset.filter((r) => r.type === label);
      return { label, amount: spent(rows), count: rows.length };
    })
    .filter((item) => item.count > 0);
  return (
    <>
      <div
        className="filters financePeriod"
        role="group"
        aria-label="Период расходов"
      >
        {periods.map((k, i) => (
          <button
            key={k}
            className={period === i ? "active" : ""}
            aria-pressed={period === i}
            onClick={() => range(i)}
          >
            {k}
          </button>
        ))}
      </div>
      <div className="financeLayout">
        <div className="financeOverview">
          <section className="box totals">
            <div role="status" aria-atomic="true" className="currentTotal">
              <span className="sr-only">{periods[period]}</span>
              <strong className="periodTotal" key={period}>
                {money(total)}
              </strong>
            </div>
            <Ownership
              d={d}
              all={actual}
              period={period}
              edit={() => show("Автомобиль")}
            />
            {categories.length ? (
              <div className="categoryTotals">
                {categories.map(({ label, amount }) => (
                  <div key={label}>
                    <div className="sumLine">
                      <span>{label}</span>
                      <b>{money(amount)}</b>
                    </div>
                    <div className="track" aria-hidden="true">
                      <div
                        style={{ width: (100 * amount) / (total || 1) + "%" }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="nothingSpent">За этот период расходов пока нет</p>
            )}
          </section>
          <Stats key={period} rs={subset} />
        </div>
        <div className="financeRecords">
          {!!subset.length && <h3>Записи за период</h3>}
          <EntryList {...props} entries={subset} />
        </div>
      </div>
    </>
  );
}
