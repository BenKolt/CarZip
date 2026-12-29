import { useEffect, useRef, useState } from "react";
import {
  Wrench,
  Settings2,
  Ellipsis,
  ChevronDown,
  X,
  Check,
  Calculator,
  ListChecks,
  Trash2,
  LoaderCircle,
} from "lucide-react";
import { money, today, kinds } from "../domain/garage";
import {
  addCosts,
  amount,
  initialOrder,
  mergeOrder,
  parseOrder,
  type OrderFields,
  type OrderKey,
} from "../domain/orders";
import type { AppModel } from "../hooks/useCarZip";
import { useIsPresent } from "framer-motion";
import { Panel } from "./Panel";
import { Scan } from "./Scan";

const presets = {
  Обслуживание: ["Замена масла", "Фильтры", "Свечи", "Колодки"],
  Ремонт: ["Течь антифриза", "Подвеска", "Диагностика"],
};

export function OrderEditor(app: AppModel) {
  const { d, edit, show, kind, type, rows, submit, deleteRow } = app;
  const dialog = useRef<HTMLDialogElement>(null);
  const visible = useIsPresent();
  const dirty = useRef(false);
  const touched = useRef(new Set<OrderKey>());
  const [fields, setFields] = useState(() => initialOrder(edit, d.km, today()));
  const [previous, setPrevious] = useState<{
    fields: OrderFields;
    keys: OrderKey[];
  }>();
  const [expanded, expand] = useState(
    Boolean(fields.cause || fields.work || fields.note),
  );
  const [split, splitCosts] = useState(Boolean(edit?.order?.costs));
  const [labor, setLabor] = useState(String(edit?.order?.costs?.labor ?? ""));
  const [parts, setParts] = useState(String(edit?.order?.costs?.parts ?? ""));
  const total = split ? addCosts(labor, parts) : amount(fields.sum);
  const saving = app.busy || app.uploading;
  const service = type === "Обслуживание";
  const shops = Array.from(
    new Set(
      rows.map((r) => r.order?.shop.trim()).filter((s): s is string => !!s),
    ),
  );
  const duplicate =
    fields.number.trim() &&
    rows.find(
      (r) =>
        r.id !== edit?.id &&
        r.order?.number.trim().toLowerCase() ===
          fields.number.trim().toLowerCase() &&
        (!fields.shop.trim() ||
          !r.order?.shop ||
          r.order.shop.toLowerCase() === fields.shop.trim().toLowerCase()),
    );
  const caption = edit ? "Изменить заказ-наряд" : "Заказ-наряд";
  function markDirty() {
    dirty.current = true;
  }
  function mayClose() {
    return (
      !saving &&
      (!dirty.current ||
        confirm("Закрыть заказ-наряд и потерять несохранённые изменения?"))
    );
  }
  function close() {
    if (visible && mayClose()) show("");
  }
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const viewport = window.visualViewport;
    const resize = () => {
      if (viewport) {
        el.style.setProperty("--visible", viewport.height + "px");
        el.style.setProperty("--top", viewport.offsetTop + "px");
      }
    };
    resize();
    viewport?.addEventListener("resize", resize);
    viewport?.addEventListener("scroll", resize);
    const leaving = (e: BeforeUnloadEvent) => {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    window.addEventListener("beforeunload", leaving);
    return () => {
      el.close();
      viewport?.removeEventListener("resize", resize);
      viewport?.removeEventListener("scroll", resize);
      window.removeEventListener("beforeunload", leaving);
    };
  }, []);
  function change(key: OrderKey, value: string) {
    markDirty();
    touched.current.add(key);
    setFields((f) => ({ ...f, [key]: value }));
    if (previous?.keys.includes(key)) {
      const remaining = previous.keys.filter((k) => k !== key);
      setPrevious(
        remaining.length ? { ...previous, keys: remaining } : undefined,
      );
    }
  }
  function bind(key: OrderKey) {
    return {
      name: key,
      "data-filled": previous?.keys.includes(key) || undefined,
      value: fields[key],
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => change(key, e.target.value),
    };
  }
  function apply(raw: string) {
    const parsed = parseOrder(raw);
    if (split) parsed.sum = "";
    const merged = mergeOrder(fields, parsed, touched.current, !!edit, today());
    if (!merged.keys.length) return "Новых данных для пустых полей не найдено.";
    markDirty();
    setPrevious({ fields, keys: merged.keys });
    setFields(merged.fields);
    if (merged.keys.some((k) => ["cause", "work", "note"].includes(k)))
      expand(true);
    return "Заполнено полей — " + merged.keys.length + ". Проверь данные.";
  }
  function undo() {
    if (!previous) return;
    const updated = { ...fields };
    for (const k of previous.keys) updated[k] = previous.fields[k];
    setFields(updated);
    setPrevious(undefined);
  }
  function toggleCosts() {
    if (split)
      change("sum", Number.isFinite(total) ? String(total) : fields.sum);
    else {
      if (addCosts(labor, parts) !== amount(fields.sum)) {
        setLabor(fields.sum);
        setParts("");
      }
      change("sum", fields.sum);
    }
    splitCosts(!split);
  }
  const reasons = service ? presets.Обслуживание : presets.Ремонт;
  const costProps = {
    inputMode: "decimal" as const,
    placeholder: "0",
    pattern: "[0-9\\s]+([.,][0-9]{0,2})?",
    title: "Укажи сумму в рублях, например 2500,50",
  };
  return (
    <dialog
      className="orderShade"
      data-closing={!visible || undefined}
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      aria-labelledby="orderTitle"
    >
      <Panel sheet className="box orderSheet" aria-busy={saving}>
        <div className="orderHead">
          <div>
            <span className="orderKicker">
              <span aria-hidden="true" />
              BMW F20
            </span>
            <h2 id="orderTitle">{caption}</h2>
          </div>
          <button
            type="button"
            className="orderClose"
            aria-label="Закрыть"
            onClick={close}
            disabled={saving}
          >
            <X size={20} />
          </button>
        </div>
        <form
          onSubmit={(e) => {
            if (
              e.currentTarget.querySelector(".scanInfo .spinning") &&
              !confirm(
                "Распознавание ещё идёт. Сохранить только те данные, которые уже есть в форме?",
              )
            ) {
              e.preventDefault();
              return;
            }
            return submit(e);
          }}
          autoComplete="off"
        >
          <div
            className="orderScroll"
            onFocus={(e) => {
              const el = e.target;
              if (el.matches("input,textarea"))
                window.setTimeout(() => {
                  if (document.activeElement === el)
                    el.scrollIntoView({ block: "nearest" });
                }, 320);
            }}
          >
            <div className="orderGrid">
              <div className="orderColumn">
                <div className="orderModes">
                  <div role="group" aria-label="Вид обращения">
                    {(["Ремонт", "Обслуживание"] as const).map((label, i) => (
                      <button
                        type="button"
                        key={label}
                        aria-pressed={type === label}
                        onClick={() => {
                          if (label !== type) {
                            markDirty();
                            kind(label);
                          }
                        }}
                      >
                        {i ? <Settings2 size={17} /> : <Wrench size={17} />}
                        {label}
                      </button>
                    ))}
                  </div>
                  {!edit?.order && (
                    <label className="otherKinds" title="Другой тип записи">
                      <Ellipsis size={19} />
                      <select
                        aria-label="Тип записи"
                        value={type}
                        onChange={(e) => {
                          const next = e.target.value;
                          if (next === "Ремонт" || next === "Обслуживание") {
                            markDirty();
                            kind(next);
                            return;
                          }
                          if (mayClose()) {
                            app.attach([]);
                            app.keep([]);
                            kind(next);
                          }
                        }}
                      >
                        {kinds.map((k) => (
                          <option key={k}>{k}</option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
                <Scan
                  {...app}
                  markDirty={markDirty}
                  apply={apply}
                  undo={previous ? undo : undefined}
                  disabled={saving}
                />
                <div className="reasonBlock">
                  <label>
                    {service
                      ? "Что обслужили?"
                      : "Проблема или повод обращения"}
                    <input
                      {...bind("title")}
                      placeholder={
                        service
                          ? "Например, замена масла"
                          : "Например, стук при торможении"
                      }
                      enterKeyHint="next"
                    />
                  </label>
                  {!edit && !previous && (
                    <div className="orderChips">
                      {reasons.map((reason) => (
                        <button
                          type="button"
                          key={reason}
                          aria-pressed={fields.title === reason}
                          onClick={() => {
                            if (
                              !fields.title ||
                              reasons.includes(fields.title) ||
                              confirm("Заменить введённый повод обращения?")
                            )
                              change("title", reason);
                          }}
                        >
                          {reason}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="orderColumn">
                <div className="orderPair">
                  <div className="sumBlock">
                    <div className="costHeading">
                      <label htmlFor="orderSum">Итого, ₽</label>
                      <button
                        type="button"
                        className="toggleCosts"
                        aria-expanded={split}
                        aria-label="Разделить на работы и запчасти"
                        title="Работы и запчасти"
                        onClick={toggleCosts}
                      >
                        <Calculator size={15} />
                        <span>{split ? "Общая" : "Разбить"}</span>
                      </button>
                    </div>
                    <input
                      {...costProps}
                      id="orderSum"
                      {...bind("sum")}
                      value={
                        split
                          ? Number.isFinite(total)
                            ? String(total)
                            : ""
                          : fields.sum
                      }
                      readOnly={split}
                    />
                  </div>
                  <label>
                    № заказ-наряда
                    <input {...bind("number")} placeholder="Если есть" />
                  </label>
                </div>
                {split && (
                  <div className="orderPair breakdown">
                    <label>
                      Работы, ₽
                      <input
                        {...costProps}
                        name="labor"
                        value={labor}
                        onChange={(e) => {
                          markDirty();
                          setLabor(e.target.value);
                        }}
                      />
                    </label>
                    <label>
                      Запчасти, ₽
                      <input
                        {...costProps}
                        name="parts"
                        value={parts}
                        onChange={(e) => {
                          markDirty();
                          setParts(e.target.value);
                        }}
                      />
                    </label>
                  </div>
                )}
                {duplicate && (
                  <div className="duplicate" role="status">
                    Такой номер уже есть в журнале за{" "}
                    {duplicate.date.split("-").reverse().join(".")}. Проверь,
                    нет ли дубликата.
                  </div>
                )}
                <div className="orderPair">
                  <label>
                    Пробег, км
                    <input
                      {...bind("km")}
                      type="number"
                      inputMode="numeric"
                      min="0"
                      max="9999999"
                      required
                    />
                  </label>
                  <label>
                    Дата
                    <input
                      {...bind("date")}
                      type="date"
                      max={today()}
                      required
                    />
                  </label>
                </div>
                <div>
                  <label>
                    Автосервис
                    <input
                      {...bind("shop")}
                      placeholder="Название сервиса"
                      list={shops.length ? "lastShops" : undefined}
                    />
                  </label>
                  <datalist id="lastShops">
                    {shops.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                  {!edit && shops.length > 0 && (
                    <div className="orderChips shopChips">
                      {shops.slice(0, 3).map((s) => (
                        <button
                          type="button"
                          key={s}
                          aria-pressed={fields.shop === s}
                          onClick={() => change("shop", s)}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="orderDetails">
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls="serviceDetails"
                onClick={(e) => {
                  const el = e.currentTarget;
                  expand(!expanded);
                  if (!expanded)
                    requestAnimationFrame(() =>
                      el.parentElement?.scrollIntoView({ block: "nearest" }),
                    );
                }}
              >
                <ListChecks size={19} />
                Причина, работы и заметки
                <ChevronDown size={18} />
              </button>
              <div id="serviceDetails" hidden={!expanded}>
                <label>
                  Причина
                  <textarea
                    {...bind("cause")}
                    placeholder="Что выяснили при диагностике"
                  />
                </label>
                <label>
                  Что сделали
                  <textarea
                    {...bind("work")}
                    placeholder="Работы и заменённые детали"
                  />
                </label>
                <label>
                  Заметка
                  <textarea
                    {...bind("note")}
                    placeholder="Артикулы, гарантия, рекомендации"
                  />
                </label>
              </div>
            </div>
          </div>
          <div className="orderFooter">
            {edit && (
              <button
                type="button"
                className="deleteOrder"
                aria-label="Удалить запись"
                disabled={saving}
                onClick={() => deleteRow(edit)}
              >
                <Trash2 size={19} />
              </button>
            )}
            <button
              type="submit"
              className="yellow stickySave"
              disabled={saving}
            >
              {saving ? (
                <>
                  <LoaderCircle className="spinning" size={19} />
                  Сохраняю…
                </>
              ) : (
                <>
                  <Check />
                  Сохранить
                  {Number.isFinite(total) && total > 0 && " · " + money(total)}
                </>
              )}
            </button>
          </div>
        </form>
      </Panel>
    </dialog>
  );
}
