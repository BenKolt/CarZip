import { validChoice } from "../domain/fuel";
import { PhotoUpload } from "./PhotoUpload";

import { type Doc, type Entry } from "../domain/types";
import { today, validChange, kinds } from "../domain/garage";
import { db } from "../services/supabase";
import { Updates } from "./Updates";
import { type AppModel } from "../hooks/useCarZip";

export function Preferences(
  props: Pick<AppModel, "d" | "show" | "save" | "valid" | "upload">,
) {
  const { d, show, save, valid, upload } = props;
  const validDoc = (doc: Doc) =>
    doc &&
    valid(doc.path) &&
    typeof doc.name === "string" &&
    (doc.size === undefined || Number.isFinite(doc.size)) &&
    (doc.added === undefined || typeof doc.added === "string");
  return (
    <>
      <button className="yellow" onClick={() => show("АЗС и цены")}>
        АЗС, цены и владение
      </button>
      <p>BMW F20 · 2017 · B38 · 136 л.с. в стоке · АКПП</p>
      <p>
        {db
          ? "Supabase · обнови страницу для загрузки изменений"
          : "Данные хранятся только в этом браузере. Скачай копию перед переносом или очисткой данных."}
      </p>
      <PhotoUpload upload={upload} />
      <Updates manual />
      <a
        className="upload"
        download={"F20-" + today() + ".json"}
        href={
          "data:application/json;charset=utf-8," +
          encodeURIComponent(JSON.stringify(d))
        }
      >
        Скачать копию
      </a>
      <p>Копия содержит ссылки на документы. Сами файлы остаются в Supabase.</p>
      <label className="upload">
        Восстановить из копии
        <input
          hidden
          type="file"
          accept=".json"
          onChange={async (e) => {
            try {
              const v = JSON.parse(await e.target.files![0].text());
              if (
                !Number.isInteger(v.km) ||
                !validChoice(v.fuelSource) ||
                (v.documents !== undefined &&
                  (!Array.isArray(v.documents) ||
                    !v.documents.every(validDoc))) ||
                !Number.isInteger(v.target) ||
                typeof v.task !== "string" ||
                !v.photos.every((s: string) =>
                  s.startsWith("data:image/jpeg;base64,"),
                ) ||
                !v.rows.every(
                  (r: Entry) =>
                    validChange(r.change) &&
                    (!r.order ||
                      ([
                        r.order.cause,
                        r.order.work,
                        r.order.number,
                        r.order.shop,
                      ].every((x) => typeof x === "string") &&
                        (!r.order.costs ||
                          [r.order.costs.labor, r.order.costs.parts].every(
                            (v) => Number.isFinite(v) && v >= 0,
                          )) &&
                        r.order.docs.every(validDoc))) &&
                    kinds.includes(r.type) &&
                    [r.sum, r.km, r.litres].every(Number.isFinite) &&
                    [r.date, r.title, r.note, r.id].every(
                      (x) => typeof x === "string",
                    ),
                )
              )
                throw Error();
              if (confirm("Заменить текущие данные копией?")) save(v);
            } catch {
              alert("Не удалось прочитать копию");
            }
          }}
        />
      </label>
      {db && (
        <button
          onClick={async () => {
            await db!.auth.signOut();
            location.reload();
          }}
        >
          Выйти
        </button>
      )}
    </>
  );
}
