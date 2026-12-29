import {
  Plus,
  ChevronRight,
  BookOpen,
  Paperclip,
  ArrowUpRight,
  FileText,
} from "lucide-react";
import type { Entry } from "../domain/types";
import { fmt, money, kinds } from "../domain/garage";
import { marks } from "../navigation";
import type { AppModel } from "../hooks/useCarZip";

type Props = Pick<AppModel, "filter" | "openDoc" | "record"> & {
  entries: Entry[];
};
export function EntryList({ entries, filter, openDoc, record }: Props) {
  if (!entries.length)
    return (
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
        {filter === "Заказ-наряды" ? "Добавить заказ-наряд" : "Добавить запись"}
      </button>
    );
  return (
    <>
      {entries.map((r) => {
        const Icon = marks[kinds.indexOf(r.type)] || BookOpen;
        const o = r.order;
        const date = r.date.split("-").reverse().join(".");
        const extra =
          o &&
          [
            ["Причина", o.cause],
            ["Что сделали", o.work],
            ["Заметка", r.note],
          ].filter(([, v]) => v && v !== r.title);
        return (
          <section key={r.id} className={o ? "orderCard" : ""}>
            <button className="row" onClick={() => record(r)}>
              <i>
                <Icon />
              </i>
              <span className="flex-1 truncate">
                {r.title}
                <small>
                  {date} · {fmt(r.km)}&nbsp;км
                  {r.litres ? (
                    <span className="whitespace-nowrap">
                      {" "}
                      · {fmt(r.litres)}&nbsp;л
                    </span>
                  ) : null}
                </small>
              </span>
              <span className="entryPrice">
                {r.type === "План" ? "В планах" : money(r.sum)}
              </span>
              <ChevronRight size={16} />
            </button>
            {o && (
              <>
                <div className="serviceMeta">
                  <FileText size={15} />
                  <span>
                    {o.number ? "Заказ-наряд" : r.type}
                    {o.number ? " № " + o.number : ""}
                    {o.shop ? " · " + o.shop : ""}
                  </span>
                </div>
                {!!extra?.length && (
                  <div className="serviceNotes">
                    {extra.map(([key, value]) => (
                      <div key={key}>
                        <b>{key}</b>
                        <span>{value}</span>
                      </div>
                    ))}
                  </div>
                )}
                {o.costs && (
                  <div className="costLines">
                    <span>
                      Работы <b>{money(o.costs.labor)}</b>
                    </span>
                    <span>
                      Запчасти <b>{money(o.costs.parts)}</b>
                    </span>
                  </div>
                )}
                {!!o.docs.length && (
                  <div className="orderDocs">
                    {o.docs.map((doc) => (
                      <button
                        key={doc.path}
                        className="doc"
                        onClick={() => openDoc(doc)}
                      >
                        <Paperclip size={15} />
                        <span>{doc.name}</span>
                        <ArrowUpRight size={15} />
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        );
      })}
    </>
  );
}
