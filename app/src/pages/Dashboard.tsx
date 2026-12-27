import {
  Heart,
  ClipboardList,
  Plus,
  Pencil,
  Fuel,
  ChevronRight,
} from "lucide-react";
import { fmt, money, spent, kinds } from "../domain/garage";
import { Panorama, Identity } from "../components/Brand";
import { ExpenseCurve, ServiceRing } from "../components/DashboardCharts";
import { type AppModel } from "../hooks/useCarZip";
import { EntryList } from "../components/EntryList";

export function Dashboard(props: AppModel) {
  const {
    cover,
    d,
    show,
    choose,
    record,
    nav,
    rows,
    avg,
    wishes,
    firstItem,
    near,
    closest,
    left,
    prices,
    monthRows,
    days,
  } = props;

  return (
    <>
      <section className="alpineHero">
        <Panorama photo={cover ? d.photos[0] : undefined} />
        <div className="alpineBody">
          <Identity />
          <button
            className="openGallery"
            aria-label="Открыть галерею"
            onClick={() => nav(3)}
          />
          <button
            className="mileage"
            aria-label="Изменить пробег"
            onClick={() => show("Пробег")}
          >
            {d.km ? fmt(d.km) + " км" : "Указать пробег"}
            <Pencil />
          </button>
          <div className="alpineShortcuts">
            <button className="fillFuel" onClick={() => record()}>
              <Fuel />
              Заправка
            </button>
            <button onClick={() => record(undefined, "Ремонт")}>
              <ClipboardList />
              Заказ-наряд
            </button>
          </div>
        </div>
      </section>
      <div className="alpineBody">
        <div className="overviewTiles">
          <ServiceRing
            target={closest}
            left={left}
            interval={
              near && closest === near
                ? firstItem.interval
                : Math.max(0, closest - (d.targetStart ?? closest))
            }
            open={() => show("Карта ТО")}
          />
          <button className="glassTile outlays" onClick={() => nav(2)}>
            <span>За месяц</span>
            <strong className={spent(monthRows) >= 100000 ? "dense" : ""}>
              {money(spent(monthRows))}
            </strong>
            <ExpenseCurve days={days} />
          </button>
          <button
            className="glassTile fuelStat"
            onClick={() => {
              nav(1);
              choose(kinds[0]);
            }}
          >
            <span>
              <Fuel />
              Средний расход
            </span>
            <strong>{avg ? avg + " л / 100 км" : "—"}</strong>
            <span className="fuelHint">
              {avg ? "Между полными баками" : "Нужны две полные заправки"}
            </span>
            <span className="fuelRate">
              АИ-95+ <b>{prices["95+"].toFixed(2).replace(".", ",")} ₽/л</b>
            </span>
          </button>
        </div>
        <div className="extras">
          <button
            onClick={() => {
              record();
              show("Новая запись");
            }}
          >
            <Plus />
            Добавить запись
          </button>
          <button onClick={() => show("Желания")}>
            <Heart />
            Желания{wishes.length ? " · " + wishes.length : ""}
          </button>
        </div>
        <section className="journalHome">
          <div className="heading">
            <h2>Последние записи</h2>
            <button onClick={() => nav(1)}>
              Весь журнал <ChevronRight size={16} />
            </button>
          </div>
          <EntryList {...props} entries={rows.slice(0, 4)} />
        </section>
      </div>
    </>
  );
}
