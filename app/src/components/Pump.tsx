import { useState } from "react";
import { ChevronDown, MapPin } from "lucide-react";
import type { Entry, Data } from "../domain/types";
import { grades, decimal } from "../domain/garage";
import type { Feed } from "../hooks/useFuelCatalog";
import {
  byRegion,
  dateOf,
  expired,
  labelOf,
  pricesFor,
  shortSource,
  type FuelChoice,
} from "../domain/fuel";
import { SourceSelector } from "./FuelPrices";

function calculated(value: string, price: string, litres: boolean) {
  const v = decimal(value),
    rate = decimal(price);
  if (!(v > 0 && rate > 0)) return "";
  return litres
    ? (Math.round(v * rate * 100 + 1e-7) / 100).toFixed(2)
    : String(Number((v / rate).toFixed(3)));
}

export function Pump({ d, r, feed }: { d: Data; r?: Entry; feed: Feed }) {
  const [grade, setGrade] = useState(r?.grade || "95+");
  const [choice, choose] = useState<FuelChoice>(d.fuelSource ?? byRegion);
  const [picking, pick] = useState(false);
  const [finding, find] = useState(false);
  const [typed, edit] = useState<{ field: "litres" | "sum"; value: string }>();
  // Preserve a receipt's actual values, including the station's rounding.
  const [custom, setPrice] = useState<string | undefined>(() =>
    r ? String(r.rate || (r.litres ? r.sum / r.litres : "")) : undefined,
  );
  const [locked, lock] = useState<string>();
  const c = feed.catalog;
  const auto = !r && choice.mode !== "manual";
  const estimate = pricesFor(d, choice, c)[grade];
  const formatted =
    auto && estimate
      ? estimate.toFixed(2).replace(".", ",")
      : String(estimate || "");
  const price = custom ?? locked ?? formatted;
  const lit = typed
    ? typed.field === "litres"
      ? typed.value
      : calculated(typed.value, price, false)
    : String(r?.litres || "");
  const sum = typed
    ? typed.field === "sum"
      ? typed.value
      : calculated(typed.value, price, true)
    : String(r?.sum || "");
  function change(field: "litres" | "sum", value: string) {
    if (price && custom === undefined) lock(price);
    edit({ field, value });
  }
  function setRate(value: string | undefined) {
    if (!typed && lit) edit({ field: "litres", value: lit });
    lock(undefined);
    setPrice(value);
  }
  function select(next: FuelChoice | null) {
    find(!next);
    if (!next) return;
    choose(next);
    setRate(undefined);
    pick(false);
  }
  const detail = custom !== undefined && auto ? "По чеку" : shortSource(choice);
  return (
    <>
      <div className="grade fuelGrades" role="group" aria-label="Топливо">
        {grades.map((g) => (
          <button
            type="button"
            aria-pressed={grade === g}
            className={grade === g ? "chosenFuel" : ""}
            key={g}
            onClick={() => {
              if (g === grade) return;
              setGrade(g);
              // Changing a product on an old receipt must not import today's price.
              if (!r) setRate(undefined);
            }}
          >
            {g}
          </button>
        ))}
      </div>
      <input type="hidden" name="grade" value={grade} />
      <input type="hidden" name="priceMode" value={choice.mode} />
      {!r && (
        <div className="pumpSource">
          <button
            className="pumpToggle"
            type="button"
            aria-expanded={picking}
            aria-label={"Выбрать АЗС или цену, " + detail}
            onClick={() => {
              pick(!picking);
              find(false);
            }}
          >
            <MapPin size={18} />
            <span>
              <b>
                {choice.mode === "manual"
                  ? "Цена вручную"
                  : "Роснефть · " + shortSource(choice)}
              </b>
              <small>
                {auto ? labelOf(grade) : "АИ-" + grade}
                {auto && custom !== undefined
                  ? " · " + detail
                  : auto && c && estimate
                    ? " · " + dateOf(c.source_date).slice(0, 5)
                    : ""}
              </small>
            </span>
            <ChevronDown size={16} />
          </button>
          {picking && (
            <div className="pumpOptions">
              <small>Выбор только для этой заправки</small>
              <SourceSelector
                choice={finding ? null : choice}
                choose={select}
                feed={feed}
                grade={grade}
              />
            </div>
          )}
          {auto && !price && custom === undefined && (
            <small role="status">
              {feed.status === "loading"
                ? "Проверяем цену…"
                : c && expired(c)
                  ? "Цены устарели. Введи цену по чеку."
                  : "Нет цены на это топливо. Введи цену по чеку."}
            </small>
          )}
        </div>
      )}
      <div className="orderFields pump">
        <label>
          Литры
          <input
            name="litres"
            autoFocus={!r}
            required
            inputMode="decimal"
            placeholder="0"
            value={lit}
            onChange={(e) => change("litres", e.target.value)}
          />
        </label>
        <label>
          Сумма, ₽
          <input
            name="sum"
            required
            inputMode="decimal"
            placeholder="0,00"
            value={sum}
            onChange={(e) => change("sum", e.target.value)}
          />
        </label>
      </div>
      <label className="rate">
        Цена за литр, ₽
        <input
          name="rate"
          inputMode="decimal"
          required
          placeholder="Укажи цену"
          value={price}
          onChange={(e) => setRate(e.target.value)}
        />
      </label>
      <label className="rate fullTank">
        <span>До первой отсечки</span>
        <input
          type="checkbox"
          name="full"
          role="switch"
          defaultChecked={r?.full}
        />
      </label>
    </>
  );
}
