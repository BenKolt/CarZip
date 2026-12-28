import { Check } from "lucide-react";
import { today, kinds } from "../domain/garage";
import { Pump } from "./Pump";
import { ChangeFields } from "./ChangeFields";
import { type AppModel } from "../hooks/useCarZip";
export function EntryForm(
  props: Pick<
    AppModel,
    | "d"
    | "popup"
    | "edit"
    | "type"
    | "kind"
    | "busy"
    | "uploading"
    | "pump"
    | "feed"
    | "mod"
    | "coding"
    | "deleteRow"
    | "submit"
  >,
) {
  const {
    d,
    popup,
    edit,
    type,
    kind,
    busy,
    uploading,
    pump,
    mod,
    coding,
    deleteRow,
    submit,
  } = props;
  return (
    <form onSubmit={submit}>
      {(popup.includes("запись") || popup === "Заправка") && (
        <>
          {popup !== "Заправка" && (
            <select
              aria-label="Тип записи"
              value={type}
              onChange={(e) => {
                kind(e.target.value);
              }}
            >
              {kinds.map((k) => (
                <option
                  disabled={
                    !!edit?.order && !["Ремонт", "Обслуживание"].includes(k)
                  }
                  key={k}
                >
                  {k}
                </option>
              ))}
            </select>
          )}
          {pump && (
            <Pump
              feed={props.feed}
              d={d}
              r={edit?.type === kinds[0] ? edit : undefined}
            />
          )}
          {(!pump || edit) && (
            <label>
              Название
              <input
                required={mod}
                name="title"
                placeholder={
                  mod
                    ? coding
                      ? "Складывание зеркал с ключа"
                      : "Жёлтые ДХО"
                    : type
                }
                defaultValue={edit?.title}
              />
            </label>
          )}
          {mod && <ChangeFields coding={coding} value={edit?.change} />}
          {mod && (
            <div className="orderFields modDate">
              <label>
                Дата
                <input
                  type="date"
                  name="date"
                  max={today()}
                  required
                  defaultValue={edit?.date || today()}
                />
              </label>
              <label>
                Пробег, км
                <input
                  required
                  name="km"
                  type="number"
                  min="0"
                  max="9999999"
                  defaultValue={edit?.km ?? d.km}
                />
              </label>
            </div>
          )}
          {!pump && !mod && (
            <label>
              Дата
              <input
                required
                type="date"
                name="date"
                max={type === "План" ? undefined : today()}
                defaultValue={edit?.date || today()}
              />
            </label>
          )}
          {pump && (
            <label>
              Дата
              <input
                type="date"
                required
                name="date"
                max={today()}
                defaultValue={edit?.date || today()}
              />
            </label>
          )}
          {!pump && (
            <label>
              {type === "План" ? "Бюджет" : "Стоимость"}
              , ₽
              <input
                type="number"
                step=".01"
                min="0"
                name="sum"
                defaultValue={edit?.sum}
              />
            </label>
          )}
          {(!pump || edit) && (
            <label>
              Заметка
              <textarea
                name="note"
                placeholder={
                  mod
                    ? coding
                      ? "Программа и нюансы настройки"
                      : "Где ставил и как работает"
                    : "Детали, артикулы, работы"
                }
                defaultValue={edit?.note}
              />
            </label>
          )}
        </>
      )}
      {popup === "Ближайшее ТО" && (
        <label>
          Вид работ
          <input name="title" defaultValue={d.task} />
        </label>
      )}
      {!(mod && popup.includes("запись")) && (
        <label>
          {popup === "Ближайшее ТО" ? "Пробег для ТО" : "Пробег"}, км
          <input
            required
            name="km"
            type="number"
            min="0"
            max="9999999"
            defaultValue={
              popup === "Ближайшее ТО" ? d.target || "" : (edit?.km ?? d.km)
            }
          />
        </label>
      )}
      <button disabled={busy || uploading} className="yellow stickySave">
        <Check />
        {uploading || busy ? "Сохраняю…" : "Сохранить"}
      </button>
      {edit && popup.includes("запись") && (
        <button
          type="button"
          disabled={busy || uploading}
          onClick={() => deleteRow(edit)}
        >
          Удалить запись
        </button>
      )}
    </form>
  );
}
