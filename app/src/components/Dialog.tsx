import { useIsPresent } from "framer-motion";
import { Panel } from "./Panel";
import { useLayoutEffect, useRef } from "react";
import { OrderEditor } from "./OrderEditor";
import { ChevronLeft, Pencil, X, Trash2 } from "lucide-react";
import { fmt, money } from "../domain/garage";
import { type AppModel } from "../hooks/useCarZip";
import { EntryForm } from "./EntryForm";
import { Preferences, isSettingsPage } from "./Preferences";

export function Dialog(props: AppModel) {
  const {
    cover,
    changeCover,
    item,
    setItem,
    wish,
    setWish,
    d,
    popup,
    show,
    photo,
    busy,
    save,
    uploading,
    items,
    wishes,
  } = props;
  const visible = useIsPresent();
  const order = props.service && popup.includes("запись");
  const modal = useRef<HTMLDialogElement>(null);
  const previous = useRef("");
  const child = isSettingsPage(popup);
  useLayoutEffect(() => {
    const dialog = modal.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [order]);
  useLayoutEffect(() => {
    const dialog = modal.current;
    if (!dialog) return;
    // The native modal keeps the garage inert and restores focus on close.
    const returning = popup === "Настройки" && isSettingsPage(previous.current);
    const target = returning
      ? dialog.querySelector<HTMLButtonElement>(
          '.settingRow[aria-label="' + previous.current + '"]',
        )
      : !props.edit && props.pump
        ? dialog.querySelector<HTMLInputElement>('[name="litres"]')
        : null;
    (
      target ?? dialog.querySelector<HTMLButtonElement>(".panelHead button")
    )?.focus({ preventScroll: true });
    previous.current = popup;
  }, [popup, order]);
  if (order) return <OrderEditor {...props} />;
  const panels: Record<string, React.ReactNode> = {
    "Карта ТО": (
      <>
        <button
          className="yellow"
          onClick={() => {
            setItem(undefined);
            show("Интервал ТО");
          }}
        >
          ＋ Добавить расходник
        </button>
        <button className="upload" onClick={() => show("Ближайшее ТО")}>
          {d.target
            ? d.task + " · " + fmt(d.target) + " км"
            : "Назначить разовое ТО"}
        </button>
        {!items.length && (
          <p>
            Добавь масло, фильтры или свечи. Для расчёта нужны пробег при замене
            и твой интервал.
          </p>
        )}
        {items.map((i) => {
          const l = i.last + i.interval - d.km,
            p = Math.max(0, Math.min(100, Math.round((l / i.interval) * 100)));
          return (
            <section className="unit" key={i.id}>
              <button
                className="rate"
                onClick={() => {
                  setItem(i);
                  show("Интервал ТО");
                }}
              >
                {i.name}
                <Pencil size={16} />
              </button>
              <div className="track">
                <div
                  style={{
                    width: p + "%",
                    background:
                      p < 10 ? "#ff6655" : p < 30 ? "var(--y)" : "#67daae",
                  }}
                />
              </div>
              <p>
                {l < 0 ? "Просрочено на " + fmt(-l) : "Осталось " + fmt(l)} км ·{" "}
                {p}%
              </p>
              <p>Замена на {fmt(i.last + i.interval)} км</p>
              <button
                disabled={i.last >= d.km}
                onClick={() =>
                  confirm("Отметить замену на " + fmt(d.km) + " км?") &&
                  save({
                    ...d,
                    items: items.map((x) =>
                      x.id === i.id ? { ...x, last: d.km } : x,
                    ),
                  })
                }
              >
                Заменено сегодня
              </button>
            </section>
          );
        })}
      </>
    ),
    "Интервал ТО": (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          save({
            ...d,
            items: [
              ...items.filter((i) => i.id !== item?.id),
              {
                id: item?.id || crypto.randomUUID(),
                last: Number(f.get("last")),
                interval: Number(f.get("interval")),
                name: String(f.get("name")),
              },
            ],
          });
        }}
      >
        <label>
          Расходник
          <input
            name="name"
            required
            defaultValue={item?.name}
            placeholder="Моторное масло"
          />
        </label>
        <label>
          Пробег при замене, км
          <input
            type="number"
            name="last"
            required
            min="0"
            max={d.km || 9999999}
            defaultValue={item?.last ?? d.km}
          />
        </label>
        <label>
          Интервал, км
          <input
            name="interval"
            type="number"
            min="1"
            defaultValue={item?.interval}
            required
          />
        </label>
        <button className="yellow">Сохранить</button>
        {item && (
          <button
            type="button"
            onClick={() =>
              confirm("Убрать расходник?") &&
              save({ ...d, items: items.filter((i) => i.id !== item.id) })
            }
          >
            Удалить
          </button>
        )}
      </form>
    ),
    Желания: (
      <>
        <p>Общий бюджет · {money(wishes.reduce((a, b) => a + b.price, 0))}</p>
        <button
          className="yellow"
          onClick={() => {
            setWish(undefined);
            show("Доработка");
          }}
        >
          ＋ Добавить желание
        </button>
        {wishes.map((w) => (
          <section className="unit" key={w.id}>
            {w.image?.startsWith("data:image/jpeg;base64,") && (
              <img src={w.image} alt="" loading="lazy" decoding="async" />
            )}
            <button
              className="rate"
              onClick={() => {
                setWish(w);
                show("Доработка");
              }}
            >
              {w.name} · {money(w.price)}
              <Pencil size={16} />
            </button>
            {/^https?:\/\//i.test(w.url) && (
              <a target="_blank" rel="noreferrer" href={w.url}>
                Открыть товар ↗
              </a>
            )}
          </section>
        ))}
      </>
    ),
    Доработка: (
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          let image = wish?.image || "";
          const file = f.get("image") as File;
          if (file.size) {
            try {
              const img = await createImageBitmap(file),
                c = document.createElement("canvas"),
                scale = Math.min(1, 640 / Math.max(img.width, img.height));
              c.width = img.width * scale;
              c.height = img.height * scale;
              c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
              img.close();
              image = c.toDataURL("image/jpeg", 0.77);
            } catch {
              return alert("Выбери JPEG или PNG");
            }
          }
          save({
            ...d,
            wishes: [
              ...wishes.filter((w) => w.id !== wish?.id),
              {
                id: wish?.id || crypto.randomUUID(),
                name: String(f.get("name")),
                price: Number(f.get("price")),
                url: String(f.get("url")),
                image,
              },
            ],
          });
        }}
      >
        <label>
          Название
          <input name="name" required defaultValue={wish?.name} />
        </label>
        <label>
          Цена, ₽
          <input
            name="price"
            type="number"
            min="0"
            step=".01"
            required
            defaultValue={wish?.price}
          />
        </label>
        <label>
          Ссылка
          <input
            type="url"
            pattern="https?://.+"
            name="url"
            defaultValue={wish?.url}
          />
        </label>
        <label>
          Фото
          <input type="file" name="image" accept="image/*" />
        </label>
        <button className="yellow">Сохранить</button>
        {wish && (
          <button
            type="button"
            onClick={() =>
              confirm("Удалить желание?") &&
              save({ ...d, wishes: wishes.filter((w) => w.id !== wish.id) })
            }
          >
            Удалить
          </button>
        )}
      </form>
    ),
  };
  return (
    <dialog
      ref={modal}
      aria-labelledby="panelTitle"
      className="shade"
      data-closing={!visible || undefined}
      onCancel={(e) => {
        e.preventDefault();
        if (visible && !busy && !uploading) show("");
      }}
      onClick={(e) => {
        if (visible && !busy && !uploading && e.target === e.currentTarget)
          show("");
      }}
    >
      <Panel
        key={popup}
        aria-busy={busy || uploading}
        className="box"
        aria-label={popup}
      >
        <div className="panelHead">
          {child && (
            <button
              className="panelControl"
              aria-label="К настройкам"
              disabled={busy || uploading}
              onClick={() => show("Настройки")}
            >
              <ChevronLeft />
            </button>
          )}
          <h2 id="panelTitle">{popup}</h2>
          <button
            className="panelControl"
            disabled={busy || uploading}
            aria-label="Закрыть"
            onClick={() => show("")}
          >
            <X />
          </button>
        </div>
        {panels[popup] ? (
          panels[popup]
        ) : popup === "Фото" ? (
          d.photos[photo] && (
            <>
              <img
                className="galleryPreview"
                src={d.photos[photo]}
                alt={"Снимок " + (photo + 1)}
              />
              <div className="flex items-center justify-between mt-4">
                <button
                  className="yellow"
                  onClick={async () => {
                    if (photo === 0) {
                      changeCover(!cover);
                      show("");
                      return;
                    }
                    const photos = d.photos.slice();
                    photos.unshift(...photos.splice(photo, 1));
                    if (await save({ ...d, photos })) changeCover(true);
                  }}
                >
                  {cover && photo === 0 ? "Убрать с главной" : "На главную"}
                </button>
                <button
                  aria-label="Удалить фото"
                  className="p-3"
                  onClick={async () => {
                    if (!confirm("Удалить фото?")) return;
                    const photos = d.photos.filter((_, i) => i !== photo);
                    if ((await save({ ...d, photos })) && cover && photo === 0)
                      changeCover(false);
                  }}
                >
                  <Trash2 />
                </button>
              </div>
            </>
          )
        ) : popup === "Настройки" || child ? (
          <Preferences {...props} />
        ) : (
          <EntryForm {...props} />
        )}
      </Panel>
    </dialog>
  );
}
