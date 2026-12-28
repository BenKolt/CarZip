import { useState } from "react";
import {
  ChevronRight,
  MapPin,
  Search,
  RefreshCw,
  ArrowUpRight,
  Check,
  Fuel,
} from "lucide-react";
import type { AppModel } from "../hooks/useCarZip";
import type { Feed } from "../hooks/useFuelCatalog";
import { grades, today, decimal } from "../domain/garage";
import {
  byRegion,
  commonPrice,
  dateOf,
  expired,
  findStations,
  labelOf,
  perLitre,
  pricesFor,
  stationChoice,
  shortSource,
  type FuelChoice,
} from "../domain/fuel";

function FeedStatus({ feed }: { feed: Feed }) {
  const { catalog: c, status, reload } = feed;
  const time =
    c &&
    new Date(c.checked_at).toLocaleString("ru-RU", {
      timeZone: "Europe/Moscow",
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  return (
    <div className="feedStatus">
      <div>
        <a
          href="https://rosneft-azs.ru/stations"
          target="_blank"
          rel="noreferrer"
        >
          Карта Роснефти <ArrowUpRight size={14} />
        </a>
        {c && (
          <>
            {" "}
            · цены на {dateOf(c.source_date)}
            <br />
            Проверено {time} мск
          </>
        )}
        {status === "loading" && <span>Загружаем цены…</span>}
        {status === "offline" && (
          <span>
            {c
              ? "Нет связи с каталогом. Показана сохранённая версия."
              : "Цены недоступны. Можно ввести их вручную."}
          </span>
        )}
        {c && expired(c) && (
          <span>Цены устарели. Укажи стоимость по чеку.</span>
        )}
      </div>
      <button
        type="button"
        className="reloadPrices"
        disabled={status === "loading"}
        onClick={reload}
        aria-label="Обновить данные из каталога"
      >
        <RefreshCw size={17} />
      </button>
    </div>
  );
}

type SelectorProps = {
  choice: FuelChoice | null;
  choose: (selection: FuelChoice | null) => void;
  feed: Feed;
  grade?: string;
};
export function SourceSelector({
  choice,
  choose,
  feed,
  grade = "95+",
}: SelectorProps) {
  const [query, search] = useState("");
  const c = feed.catalog;
  const items = !choice && c ? findStations(c.stations, query) : [];
  return (
    <>
      <div className="fuelModes" role="group" aria-label="Откуда брать цену">
        <button
          type="button"
          aria-pressed={choice?.mode === "region"}
          onClick={() => choose(byRegion)}
        >
          По краю
        </button>
        <button
          type="button"
          aria-pressed={!choice || choice.mode === "station"}
          onClick={() => choose(null)}
        >
          Моя АЗС
        </button>
        <button
          type="button"
          aria-pressed={choice?.mode === "manual"}
          onClick={() => choose({ mode: "manual" })}
        >
          Вручную
        </button>
      </div>
      {!choice && (
        <div className="azsPicker">
          <label>
            <Search size={17} />
            <input
              aria-label="Найти АЗС"
              placeholder="Город, улица или номер АЗС"
              type="search"
              autoComplete="off"
              value={query}
              onChange={(e) => search(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.preventDefault();
              }}
            />
          </label>
          <div className="towns">
            {["Сочи", "Красная Поляна", "Краснодар"].map((city) => (
              <button type="button" key={city} onClick={() => search(city)}>
                {city}
              </button>
            ))}
          </div>
          {c && (
            <div
              className="azsList"
              key={query}
              role="group"
              aria-label="Станции Роснефти"
            >
              {items.map((s) => (
                <button
                  type="button"
                  className="stationOption"
                  key={s.id}
                  onClick={() => choose(stationChoice(s))}
                >
                  <span>
                    №{s.number}
                    <small>{s.address}</small>
                  </span>
                  <b>{expired(c) ? "—" : perLitre(s.prices[grade])}</b>
                  <ChevronRight size={15} />
                </button>
              ))}
              {!items.length && (
                <p>Ничего не найдено. Попробуй улицу или номер АЗС.</p>
              )}
            </div>
          )}
          <small>Краснодарский край · {labelOf(grade)} · цены за литр</small>
        </div>
      )}
      {choice?.mode === "station" && (
        <button
          className="stationOption selectedStation"
          type="button"
          onClick={() => choose(null)}
        >
          <MapPin size={19} />
          <span>
            Роснефть · №{choice.number}
            <small>{choice.address}</small>
          </span>
          <ChevronRight size={17} />
        </button>
      )}
    </>
  );
}

export function FuelPreferences({
  d,
  save,
  feed,
  busy,
}: Pick<AppModel, "d" | "save" | "feed" | "busy">) {
  const [choice, choose] = useState<FuelChoice | null>(
    d.fuelSource ?? byRegion,
  );
  const [manual, setManual] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      grades.map((g) => [g, String(d.prices?.[g] || "").replace(".", ",")]),
    ),
  );
  const c = feed.catalog;
  const prices = choice ? pricesFor(d, choice, c) : {};
  const region =
    choice?.mode === "region" && c ? commonPrice(c.stations, "95+") : null;
  const hand = choice?.mode === "manual";
  return (
    <form
      className="fuelSettings"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!choice) return;
        const f = new FormData(e.currentTarget);
        const next = { ...d, fuelSource: choice };
        if (hand) {
          const entered = { ...d.prices };
          for (const grade of grades) {
            const value = manual[grade].trim();
            if (!value) {
              delete entered[grade];
              continue;
            }
            const price = decimal(value);
            if (!(price > 0 && Number.isFinite(price)))
              return alert("Проверь цену " + labelOf(grade));
            entered[grade] = price;
          }
          if (!entered["95+"]) return alert("Укажи цену 95+");
          next.prices = entered;
        }
        const purchase = String(f.get("purchase") || "");
        const initial = String(f.get("initial") || "");
        if (purchase !== (d.purchase || "")) next.purchase = purchase;
        if (initial !== String(d.initial ?? ""))
          next.initial = initial ? Number(initial) : undefined;
        await save(next);
      }}
    >
      <div className="azsRegion">
        <MapPin size={16} />
        Краснодарский край · Роснефть
      </div>
      <SourceSelector choice={choice} choose={choose} feed={feed} />
      {hand ? (
        <>
          <p>Новые заправки будут запоминать цену из чека.</p>
          <div className="manualPrices">
            {grades.map((g) => (
              <label key={g}>
                АИ-{g}
                <input
                  inputMode="decimal"
                  name={g}
                  value={manual[g]}
                  onChange={(e) =>
                    setManual({ ...manual, [g]: e.target.value })
                  }
                  placeholder="₽/л"
                />
              </label>
            ))}
          </div>
        </>
      ) : (
        <>
          {choice && (
            <div className="priceBoard">
              <div className="mainQuote">
                <Fuel size={18} />
                <span>Пульсар-95</span>
                <strong>{perLitre(prices["95+"])}</strong>
              </div>
              {region && prices["95+"] && (
                <small>
                  Самая частая цена · {region.count} из {region.total} АЗС с
                  Пульсаром
                </small>
              )}
              {c && !expired(c) && !prices["95+"] && (
                <small>
                  {region
                    ? "Нет единой наиболее частой цены. Выбери АЗС."
                    : "Нет цены Пульсар-95. Введи её при заправке или выбери другую АЗС."}
                </small>
              )}
              <div className="otherQuotes">
                {grades.slice(1).map((g) => (
                  <span key={g}>
                    {labelOf(g)}
                    <b>{perLitre(prices[g])}</b>
                  </span>
                ))}
              </div>
            </div>
          )}
          <FeedStatus feed={feed} />
        </>
      )}
      <details className="ownerFields">
        <summary>Дата покупки и пробег</summary>
        <label>
          Дата покупки
          <input
            type="date"
            name="purchase"
            max={today()}
            defaultValue={d.purchase}
          />
        </label>
        <label>
          Пробег при покупке, км
          <input
            name="initial"
            type="number"
            min="0"
            max={d.km || 9999999}
            defaultValue={d.initial}
          />
        </label>
      </details>
      <button className="yellow stickySave" disabled={!choice || busy}>
        <Check size={18} />
        Сохранить
      </button>
    </form>
  );
}

export function FuelTile({
  d,
  feed,
  show,
}: Pick<AppModel, "d" | "feed" | "show">) {
  const choice = d.fuelSource ?? byRegion;
  const quote = pricesFor(d, choice, feed.catalog)["95+"];
  const auto = choice.mode !== "manual";
  const detail =
    auto && !quote
      ? feed.status === "loading"
        ? "Загрузка…"
        : feed.catalog && expired(feed.catalog)
          ? "Цены устарели"
          : "Нет цены"
      : shortSource(choice);
  return (
    <button className="fuelRate fuelTile" onClick={() => show("АЗС и цены")}>
      <Fuel />
      <span>
        {auto ? "Пульсар-95" : "АИ-95+"}
        <small>
          {detail}
          {auto && feed.catalog && quote
            ? " · " + dateOf(feed.catalog.source_date).slice(0, 5)
            : ""}
        </small>
      </span>
      <b>{perLitre(quote)}</b>
      <ChevronRight />
    </button>
  );
}
