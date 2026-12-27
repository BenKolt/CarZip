import { Plus, ChevronRight, BookOpen } from "lucide-react";
import { type Entry } from "../domain/types";
import { fmt, money, kinds } from "../domain/garage";
import { marks } from "../navigation";
import { type AppModel } from "../hooks/useCarZip";

export function EntryList(
  props: Pick<AppModel, "filter" | "openDoc" | "record"> & { entries: Entry[] },
) {
  const { entries } = props;
  const { filter, openDoc, record } = props;
  function list(rs: Entry[]) {
    return rs.length ? (
      rs.map((r) => {
        const Icon = marks[kinds.indexOf(r.type)] || BookOpen,
          o = r.order;
        return (
          <section key={r.id} className={o ? "orderCard" : ""}>
            <button className="row" onClick={() => record(r)}>
              <i>
                <Icon />
              </i>
              <div className="flex-1 truncate">
                {r.title}
                <small>
                  {r.date.split("-").reverse().join(".")} · {fmt(r.km)} км
                  {r.litres ? " · " + fmt(r.litres) + " л" : ""}
                </small>
              </div>
              {r.type === "План" ? "В планах" : money(r.sum)}
              <ChevronRight size={16} />
            </button>
            {o && (
              <div className="summary">
                {o.cause && (
                  <p>
                    <b>Причина</b>
                    {o.cause}
                  </p>
                )}
                {o.work && (
                  <p>
                    <b>Что сделали</b>
                    {o.work}
                  </p>
                )}
                {r.note && (
                  <p>
                    <b>Детали</b>
                    {r.note}
                  </p>
                )}
                <div className="meta">
                  {o.number || o.docs.length ? "Заказ-наряд" : r.type}
                  {o.number ? " № " + o.number : ""}
                  {o.shop ? " · " + o.shop : ""}
                </div>
                {o.docs.map((doc) => (
                  <button
                    className="doc"
                    key={doc.path}
                    onClick={() => openDoc(doc)}
                  >
                    ↗ {doc.name}
                  </button>
                ))}
              </div>
            )}
          </section>
        );
      })
    ) : (
      <button
        className="empty"
        onClick={() =>
          record(
            undefined,
            filter === "Заказ-наряды"
              ? "Ремонт"
              : kinds.includes(filter)
                ? filter
                : kinds[0],
          )
        }
      >
        <Plus />
        Добавить запись
      </button>
    );
  }
  return <>{list(entries)}</>;
}
