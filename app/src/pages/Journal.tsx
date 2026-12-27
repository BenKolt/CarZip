import { Plus } from "lucide-react";
import { changeText, kinds } from "../domain/garage";
import { type AppModel } from "../hooks/useCarZip";
import { EntryList } from "../components/EntryList";

export function Journal(props: AppModel) {
  const { filter, choose, search, query, record, rows } = props;

  return (
    <>
      <div className="journalTools">
        <input
          type="search"
          value={search}
          placeholder="Проблема, сервис или номер"
          onChange={(e) => query(e.target.value)}
        />
        <button className="yellow" onClick={() => record(undefined, "Ремонт")}>
          <Plus />
          Заказ-наряд
        </button>
      </div>
      <div className="filters">
        {["Все", "Заказ-наряды", ...kinds].map((k) => (
          <button
            key={k}
            className={filter === k ? "active" : ""}
            onClick={() => choose(k)}
          >
            {k}
          </button>
        ))}
      </div>
      <EntryList
        {...props}
        entries={rows.filter(
          (r) =>
            (filter === "Все" ||
              r.type === filter ||
              (filter === "Заказ-наряды" &&
                r.order &&
                (r.order.number || r.order.docs.length))) &&
            [
              r.title,
              r.note,
              changeText(r),
              r.order?.cause,
              r.order?.work,
              r.order?.shop,
              r.order?.number,
              ...(r.order?.docs || []).map((d) => d.name),
            ]
              .join(" ")
              .toLowerCase()
              .includes(search.trim().toLowerCase()),
        )}
      />
    </>
  );
}
