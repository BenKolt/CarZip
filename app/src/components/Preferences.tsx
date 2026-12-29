import { useState } from "react";
import {
  CarFront,
  Check,
  ChevronRight,
  CircleUserRound,
  Database,
  Download,
  Fuel,
  LogOut,
  Upload,
} from "lucide-react";
import { validChoice, shortSource, byRegion } from "../domain/fuel";
import { PhotoUpload } from "./PhotoUpload";
import { type Doc, type Entry } from "../domain/types";
import { today, validChange, kinds } from "../domain/garage";
import { db } from "../services/supabase";
import { Updates } from "./Updates";
import { FuelPreferences } from "./FuelPrices";
import { type AppModel } from "../hooks/useCarZip";

const settings = [
  { title: "Автомобиль", Icon: CarFront },
  { title: "Топливо и АЗС", Icon: Fuel },
  { title: "Данные и резервные копии", Icon: Database },
  { title: "Аккаунт", Icon: CircleUserRound },
] as const;
export const isSettingsPage = (title: string) =>
  settings.some((item) => item.title === title);
type Props = Pick<
  AppModel,
  "d" | "popup" | "show" | "save" | "valid" | "upload" | "busy" | "feed"
>;

export function Preferences(props: Props) {
  const { popup, show, d } = props;
  if (popup === "Топливо и АЗС") return <FuelPreferences {...props} />;
  if (popup === "Автомобиль") return <Vehicle {...props} />;
  if (popup === "Данные и резервные копии") return <Backup {...props} />;
  if (popup === "Аккаунт") return <Account />;
  const source = d.fuelSource ?? byRegion;
  const details = {
    Автомобиль: "BMW F20 · 2017",
    "Топливо и АЗС":
      source.mode === "manual"
        ? "Цены вручную"
        : "Роснефть · " + shortSource(source),
    "Данные и резервные копии": "Скачать или восстановить",
    Аккаунт: db ? "Синхронизация и выход" : "Локальное хранение",
  };
  return (
    <div className="preferences">
      {settings.map(({ title, Icon }) => (
        <button
          key={title}
          aria-label={title}
          className="settingRow"
          onClick={() => show(title)}
        >
          <Icon size={20} aria-hidden="true" />
          <span>
            {title}
            <small>{details[title]}</small>
          </span>
          <ChevronRight size={17} aria-hidden="true" />
        </button>
      ))}
      <Updates manual />
    </div>
  );
}

function Vehicle({ d, save, busy, upload }: Props) {
  return (
    <div className="settingsDetail">
      <div className="vehicleInfo">
        <b>BMW F20 · 2017</b>
        <p>B38 · 136 л.с. в стоке · АКПП</p>
      </div>
      <PhotoUpload upload={upload} />
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const purchase = String(f.get("purchase") || "");
          const initial = String(f.get("initial") || "");
          const next = { ...d };
          if (purchase !== (d.purchase || "")) next.purchase = purchase;
          if (initial !== String(d.initial ?? ""))
            next.initial = initial ? Number(initial) : undefined;
          await save(next);
        }}
      >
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
            type="number"
            name="initial"
            min="0"
            max={d.km || 9999999}
            defaultValue={d.initial}
          />
        </label>
        <button className="yellow stickySave" disabled={busy}>
          <Check size={18} />
          Сохранить
        </button>
      </form>
    </div>
  );
}

function Backup({ d, save, valid }: Props) {
  const validDoc = (doc: Doc) =>
    doc &&
    valid(doc.path) &&
    typeof doc.name === "string" &&
    (doc.size === undefined || Number.isFinite(doc.size)) &&
    (doc.added === undefined || typeof doc.added === "string");

  return (
    <div className="settingsDetail">
      <p>В копию входят записи, настройки автомобиля и фотографии.</p>
      <a
        className="upload"
        download={"F20-" + today() + ".json"}
        href={
          "data:application/json;charset=utf-8," +
          encodeURIComponent(JSON.stringify(d))
        }
      >
        <Download size={18} /> Скачать копию
      </a>
      <p>Копия содержит ссылки на документы. Сами файлы остаются в Supabase.</p>
      <label className="upload">
        <Upload size={18} /> Восстановить из копии
        <input
          className="fileButtonInput"
          type="file"
          accept=".json"
          onChange={async (e) => {
            try {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              const v = JSON.parse(await file.text());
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
    </div>
  );
}

function Account() {
  const [leaving, setLeaving] = useState(false);
  if (!db)
    return (
      <p>
        Данные хранятся только в этом браузере. Скачай копию перед переносом или
        очисткой данных.
      </p>
    );
  return (
    <div className="settingsDetail">
      <p>
        Данные сохраняются в Supabase. Обнови страницу, чтобы увидеть изменения
        с других устройств.
      </p>
      <button
        className="upload"
        disabled={leaving}
        onClick={async () => {
          setLeaving(true);
          try {
            const { error } = await db!.auth.signOut();
            if (error) throw error;
            location.reload();
          } catch {
            setLeaving(false);
            alert("Не удалось выйти. Проверь соединение и попробуй снова.");
          }
        }}
      >
        <LogOut size={18} />
        {leaving ? "Выходим…" : "Выйти"}
      </button>
    </div>
  );
}
