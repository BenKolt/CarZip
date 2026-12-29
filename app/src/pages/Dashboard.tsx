import { FuelTile } from "../components/FuelPrices";
import {
  ChartNoAxesCombined,
  Heart,
  Gauge,
  ClipboardList,
  Plus,
  Pencil,
  Fuel,
  ChevronRight,
} from "lucide-react";
import { Mileage } from "../components/Mileage";
import { money, spent, kinds } from "../domain/garage";
import { Studio } from "../components/Studio";
import { ExpenseCurve, ServiceMeter } from "../components/DashboardCharts";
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
    monthRows,
    days,
  } = props;

  return (
    <>
      <Studio photo={cover ? d.photos[0] : undefined} gallery={() => nav(3)} />
      <div className="instruments">
        <button
          className="mileage"
          aria-label="Изменить пробег"
          onClick={() => show("Пробег")}
        >
          {d.km ? (
            <>
              <Mileage km={d.km} /> <small>км</small>
            </>
          ) : (
            <span className="text-2xl">Указать пробег</span>
          )}
          <Pencil />
        </button>
        <div className="ruler" aria-hidden="true">
          {Array.from({ length: 41 }, (_, i) => (
            <i key={i} />
          ))}
        </div>
        <div className="shortcuts">
          <button className="fillFuel" onClick={() => record()}>
            <Fuel />
            Заправка
          </button>
          <button onClick={() => record(undefined, "Ремонт")}>
            <ClipboardList />
            Заказ-наряд
          </button>
        </div>

        <div className="overviewTiles">
          <ServiceMeter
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
            <span className="metricTitle">
              <ChartNoAxesCombined />
              За месяц
              <ChevronRight />
            </span>
            <strong className={spent(monthRows) >= 100000 ? "dense" : ""}>
              {money(spent(monthRows))}
            </strong>
            <ExpenseCurve days={days} />
          </button>

          <div className="fuelPanel">
            <FuelTile {...props} />
            <button
              className="fuelRate average"
              onClick={() => {
                nav(1);
                choose(kinds[0]);
              }}
            >
              <Gauge />
              <span>Средний расход</span>
              {avg ? (
                <b>{avg} л/100 км</b>
              ) : (
                <small>Нужны две заправки до отсечки</small>
              )}
              <ChevronRight />
            </button>
          </div>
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
