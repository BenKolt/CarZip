import { X, Check } from "lucide-react";
import { today, kinds } from "../domain/garage";
import { Pump } from "./Pump";
import { Scan } from "./Scan";
import { ChangeFields } from "./ChangeFields";
import { type AppModel } from "../hooks/useCarZip";

export function EntryForm(
  props: Pick<
    AppModel,
    | "d"
    | "popup"
    | "show"
    | "edit"
    | "type"
    | "kind"
    | "busy"
    | "files"
    | "attach"
    | "kept"
    | "keep"
    | "uploading"
    | "pump"
    | "mod"
    | "coding"
    | "service"
    | "openDoc"
    | "deleteRow"
    | "submit"
  >,
) {
  const {
    d,
    popup,
    show,
    edit,
    type,
    kind,
    busy,
    files,
    attach,
    kept,
    keep,
    uploading,
    pump,
    mod,
    coding,
    service,
    openDoc,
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
                if (popup === "Заправка") show("Новая запись");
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
            <Pump d={d} r={edit?.type === kinds[0] ? edit : undefined} />
          )}
          {(!pump || edit) && (
            <label>
              {service ? "Проблема или повод обращения" : "Название"}
              <input
                required={service || mod}
                name="title"
                placeholder={
                  service
                    ? "Течь антифриза"
                    : mod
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
          {service && (
            <>
              <label>
                Причина
                <textarea
                  name="cause"
                  placeholder="Что выяснили при диагностике"
                  defaultValue={edit?.order?.cause}
                />
              </label>
              <label>
                Что сделали
                <textarea
                  name="work"
                  placeholder="Работы и заменённые детали"
                  defaultValue={edit?.order?.work}
                />
              </label>
              <div className="orderFields">
                <label>
                  № заказ-наряда
                  <input name="number" defaultValue={edit?.order?.number} />
                </label>
                <label>
                  Автосервис
                  <input name="shop" defaultValue={edit?.order?.shop} />
                </label>
              </div>
              <label className="upload">
                ＋ Фото или PDF до 10 МБ каждый
                <input
                  type="file"
                  multiple
                  hidden
                  accept="application/pdf,image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const batch = Array.from(e.target.files || []);
                    e.target.value = "";
                    if (
                      batch.some(
                        (f) =>
                          !f.size ||
                          f.size > 10485760 ||
                          ![
                            "application/pdf",
                            "image/jpeg",
                            "image/webp",
                            "image/png",
                          ].includes(f.type),
                      )
                    )
                      return alert(
                        "Подойдут PDF, JPG, PNG или WebP до 10 МБ каждый",
                      );
                    attach([...files, ...batch]);
                  }}
                />
              </label>
              <Scan files={files} />
              {kept.map((doc) => (
                <div className="fileLine" key={doc.path}>
                  <button
                    type="button"
                    className="doc"
                    onClick={() => openDoc(doc)}
                  >
                    {doc.name}
                  </button>
                  <button
                    type="button"
                    aria-label="Убрать документ"
                    onClick={() =>
                      confirm(
                        "При сохранении файл будет удалён. Продолжить?",
                      ) && keep(kept.filter((d) => d !== doc))
                    }
                  >
                    <X />
                  </button>
                </div>
              ))}
              {files.map((file, i) => (
                <div className="fileLine" key={i}>
                  <span>{file.name}</span>
                  <button
                    type="button"
                    aria-label="Убрать файл"
                    onClick={() => attach(files.filter((_, j) => i !== j))}
                  >
                    <X />
                  </button>
                </div>
              ))}
            </>
          )}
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
              {type === "План"
                ? "Бюджет"
                : service
                  ? "Итого по заказ-наряду"
                  : "Стоимость"}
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
