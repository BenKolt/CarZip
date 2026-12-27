import { useState } from "react";
import { type Entry, type Data } from "../domain/types";
import { grades, pricesOf, decimal } from "../domain/garage";

export function Pump({ d, r }: { d: Data; r?: Entry }) {
  const [grade, setGrade] = useState(r?.grade || "95+"),
    [lit, L] = useState(String(r?.litres || "")),
    [sum, S] = useState(String(r?.sum || "")),
    [price, P] = useState(
      String(
        r?.rate || (r?.litres ? r.sum / r.litres : pricesOf(d)[grade]) || "",
      ),
    );
  const [source, from] = useState("litres");
  function calc(src: string, value: string, p: string) {
    const v = decimal(value),
      rate = decimal(p);
    if (!(rate > 0)) {
      if (src === "litres") S("");
      else L("");
      return;
    }
    const result =
      v > 0
        ? (src === "litres"
            ? Math.round(v * rate * 100 + 1e-7) / 100
            : v / rate
          ).toFixed(src === "litres" ? 2 : 3)
        : "";
    if (src === "litres") S(result);
    else L(result ? String(Number(result)) : "");
  }
  function rate(p: string) {
    P(p);
    calc(source, source === "litres" ? lit : sum, p);
  }
  return (
    <>
      <div className="grade">
        {grades.map((g) => (
          <button
            type="button"
            className={grade === g ? "chosenFuel" : ""}
            key={g}
            onClick={() => {
              setGrade(g);
              rate(String(pricesOf(d)[g] || ""));
            }}
          >
            {g}
          </button>
        ))}
      </div>
      <input type="hidden" name="grade" value={grade} />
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
            onChange={(e) => {
              L(e.target.value);
              from("litres");
              calc("litres", e.target.value, price);
            }}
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
            onChange={(e) => {
              S(e.target.value);
              from("sum");
              calc("sum", e.target.value, price);
            }}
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
          onChange={(e) => rate(e.target.value)}
        />
      </label>
      <label className="rate">
        <span>До полного бака</span>
        <input type="checkbox" name="full" defaultChecked={r?.full} />
      </label>
    </>
  );
}
