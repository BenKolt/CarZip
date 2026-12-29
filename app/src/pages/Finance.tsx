import { money, spent, kinds } from "../domain/garage";
import { Stats } from "../components/Stats";
import { type AppModel } from "../hooks/useCarZip";
import { EntryList } from "../components/EntryList";

export function Finance(props: AppModel) {
  const { d, period, range, actual, subset } = props;

  return (
    <>
      <div className="filters">
        {["Этот месяц", "Этот год", "Всё время"].map((k, i) => (
          <button
            key={k}
            className={period === i ? "active" : ""}
            onClick={() => range(i)}
          >
            {k}
          </button>
        ))}
      </div>
      <Stats key={period} d={d} all={actual} rs={subset} />
      <section className="box">
        <p>За выбранный период</p>
        <strong className="periodTotal" key={period}>
          {money(spent(subset))}
        </strong>
        {kinds.slice(0, -1).map((k) => {
          const n = spent(subset.filter((r) => r.type === k));
          return (
            <section className="mt-5" key={k}>
              {k}
              <span className="float-right">{money(n)}</span>
              <div className="track">
                <div
                  style={{ width: (100 * n) / (spent(subset) || 1) + "%" }}
                />
              </div>
            </section>
          );
        })}
      </section>
      <EntryList {...props} entries={subset} />
    </>
  );
}
