import { useFuelCatalog } from "./useFuelCatalog";
import { amount } from "../domain/orders";
import { useState, useEffect } from "react";
import { type Doc, type Entry, type Item, type Wish } from "../domain/types";
import { decimal, isMod, kinds, summarize } from "../domain/garage";
import { pageFromHash } from "../navigation";
import { documentsFor } from "../services/documents";
import { useGarage } from "./useGarage";

export function useCarZip() {
  const [notice, notify] = useState(0),
    [changesVersion, refreshChanges] = useState(0);

  const [cover, setCover] = useState(
    () => localStorage.getItem("carzip-cover") === "photo",
  );
  function changeCover(personal: boolean) {
    setCover(personal);
    localStorage.setItem("carzip-cover", personal ? "photo" : "studio");
  }
  const [item, setItem] = useState<Item>(),
    [wish, setWish] = useState<Wish>();
  const [page, go] = useState(pageFromHash),
    [popup, show] = useState(""),
    [edit, select] = useState<Entry>(),
    [type, kind] = useState(kinds[0]),
    [filter, choose] = useState("Все"),
    [period, range] = useState(0),
    [photo, pick] = useState(0);
  useEffect(() => {
    if (!notice) return;
    if (popup) return notify(0);
    const t = setTimeout(() => notify(0), 2100);
    return () => clearTimeout(t);
  }, [notice, popup]);
  useEffect(() => {
    if (!popup) return;
    const style = document.body.style,
      prior = style.overflow;
    style.overflow = "hidden";
    return () => {
      style.overflow = prior;
    };
  }, [popup]);
  const [csv, parse] = useState<number[][]>([]),
    [cols, headers] = useState<string[]>([]),
    [col, channel] = useState(0);
  useEffect(() => {
    function back() {
      // Preserve tab-back behavior for ordinary panels. The order editor handles drafts itself.
      if (
        !document.querySelector(
          "dialog[open]:not(.shade), .shade [aria-busy=true]",
        )
      )
        show("");
      go(pageFromHash());
    }
    window.addEventListener("popstate", back);
    const esc = (e: KeyboardEvent) => {
      if (
        !document.querySelector("dialog[open]") &&
        e.key === "Escape" &&
        !document.querySelector("[aria-busy=true]")
      )
        show("");
    };
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("keydown", esc);
      window.removeEventListener("popstate", back);
    };
  }, []);
  const { d, loading, user, err, error, busy, load, save } = useGarage(
    show,
    notify,
  );
  const [files, attach] = useState<File[]>([]),
    [kept, keep] = useState<Doc[]>([]),
    [uploading, transfer] = useState(false),
    [search, query] = useState("");
  const feed = useFuelCatalog(Boolean(user));
  const summary = summarize(d, period);
  const { rows, prices } = summary;
  const pump = type === kinds[0],
    mod = isMod(type),
    coding = type === "Кодировка";
  const service = ["Ремонт", "Обслуживание"].includes(type);
  const { valid, openDoc, removeDocs, uploadDocument } = documentsFor(user);
  const [libraryProgress, setLibraryProgress] = useState("");
  const library = d.documents ?? [];
  async function uploadBatch(batch: File[], standalone = false) {
    const docs: Doc[] = [];
    try {
      for (const file of batch) {
        if (standalone)
          setLibraryProgress(
            "Загружаю " + (docs.length + 1) + " из " + batch.length + "…",
          );
        docs.push(await uploadDocument(file, standalone));
      }
      return docs;
    } catch (error) {
      await removeDocs(docs, rows, library);
      throw error;
    }
  }
  async function addDocuments(batch: File[]) {
    if (busy || uploading || libraryProgress || !batch.length) return false;
    try {
      const docs = await uploadBatch(batch, true);
      setLibraryProgress("Сохраняю…");
      return await save({ ...d, documents: [...docs, ...library] });
    } catch (error) {
      alert(String(error));
      return false;
    } finally {
      setLibraryProgress("");
    }
  }
  async function deleteDocument(doc: Doc) {
    if (busy || libraryProgress) return;
    const linked = rows.some((r) =>
      r.order?.docs.some((v) => v.path === doc.path),
    );
    if (
      !confirm(
        (linked
          ? "Убрать из личных файлов? В заказ-наряде документ останется."
          : "Удалить файл без возможности восстановления?") +
          "\n" +
          doc.name,
      )
    )
      return;
    const next = library.filter((v) => v.path !== doc.path);
    if (await save({ ...d, documents: next }))
      await removeDocs([doc], rows, next);
  }
  async function deleteRow(r: Entry) {
    if (
      !confirm(
        r.order?.docs.length
          ? "Удалить запись и вложения? Файлы, сохранённые отдельно, останутся."
          : "Удалить запись «" + r.title + "»?",
      )
    )
      return;
    const rest = rows.filter((v) => v.id !== r.id);
    if (await save({ ...d, rows: rest }))
      await removeDocs(r.order?.docs || [], rest, library);
  }
  function record(r?: Entry, k = kinds[0]) {
    attach([]);
    keep(r?.order?.docs || []);
    select(r);
    kind(r?.type || k);
    show(r ? "Изменить запись" : k === kinds[0] ? "Заправка" : "Новая запись");
  }
  function nav(i: number) {
    if (i !== page)
      history.pushState(
        { page: i },
        "",
        location.pathname + location.search + (i ? "#tab" + i : ""),
      );
    go(i);
    choose("Все");
    query("");
    range(0);
    window.scrollTo(0, 0);
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (uploading || busy) return;
    const f = new FormData(e.currentTarget),
      s = (n: string) => String(f.get(n) || "").trim(),
      km = +s("km");
    if (popup === "Пробег") return save({ ...d, km });
    if (popup === "Ближайшее ТО")
      return save({
        ...d,
        targetStart: d.km,
        target: km,
        task: s("title") || "Обслуживание",
      });
    if (mod && !s("title")) return alert("Введи название доработки");
    const sum = service ? amount(s("sum")) : +s("sum");
    const costs =
      service && f.has("labor")
        ? { labor: amount(s("labor")), parts: amount(s("parts")) }
        : undefined;
    if (
      service &&
      (!Number.isFinite(sum) ||
        (costs && ![costs.parts, costs.labor].every(Number.isFinite)))
    )
      return alert("Проверь сумму в рублях.");
    const title =
      s("title") ||
      (service &&
        (s("work").split("\n")[0].slice(0, 100) ||
          (s("number")
            ? "Заказ-наряд № " + s("number")
            : s("shop") || s("cause").slice(0, 100))));
    if (
      service &&
      !title &&
      !files.length &&
      !kept.length &&
      !sum &&
      !s("note")
    )
      return alert("Укажи повод обращения, сумму или прикрепи заказ-наряд.");
    transfer(true);
    try {
      const added = service ? await uploadBatch(files) : [];
      const r: Entry = {
        id: edit?.id || crypto.randomUUID(),
        title: title || type,
        type,
        km,
        date: s("date"),
        sum,
        litres: +s("litres"),
        full: !!s("full"),
        note: s("note"),
      };
      if (pump) {
        const rate = decimal(s("rate")),
          lit = decimal(s("litres")),
          sum = decimal(s("sum"));
        if (![rate, lit, sum].every((v) => v > 0 && Number.isFinite(v)))
          return alert("Проверь цену, литры и сумму");
        r.grade = s("grade");
        r.rate = rate;
        r.litres = lit;
        r.sum = sum;
        r.title = s("title") || "Заправка · АИ-" + r.grade;
      }
      if (mod)
        r.change = {
          area: s("area"),
          code: s("code"),
          before: s("before"),
          after: s("after"),
          retired: f.has("retired"),
        };
      if (service)
        r.order = {
          cause: s("cause"),
          work: s("work"),
          number: s("number"),
          shop: s("shop"),
          docs: [...kept, ...added],
          ...(costs ? { costs } : {}),
        };
      const next = [r, ...rows.filter((a) => a.id !== r.id)];
      if (
        await save({
          ...d,
          prices:
            pump &&
            !edit &&
            d.fuelSource?.mode === "manual" &&
            s("priceMode") === "manual"
              ? { ...prices, [r.grade!]: r.rate! }
              : d.prices,
          km: type === "План" ? d.km : Math.max(km, d.km),
          rows: next,
        })
      ) {
        await removeDocs(edit?.order?.docs || [], next, library);
        if (page === 1) {
          choose("Все");
          query("");
        }
        if (page === 5 && (!edit || edit.type !== type))
          refreshChanges((n) => n + 1);
      } else if (added.length) {
        keep([...kept, ...added]);
        attach([]);
      }
    } catch (e) {
      alert(String(e));
    } finally {
      transfer(false);
    }
  }
  async function upload(file: File) {
    const img = new Image();
    img.src = URL.createObjectURL(file);
    try {
      await img.decode();
      const c = document.createElement("canvas"),
        scale = Math.min(1, 1600 / Math.max(img.width, img.height));
      c.width = img.width * scale;
      c.height = img.height * scale;
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      await save({
        ...d,
        photos: [...d.photos, c.toDataURL("image/jpeg", 0.84)],
      });
    } catch {
      alert("Выбери фото JPEG или PNG");
    } finally {
      URL.revokeObjectURL(img.src);
    }
  }
  return {
    ...summary,
    feed,
    library,
    libraryProgress,
    addDocuments,
    deleteDocument,
    notice,
    changesVersion,
    cover,
    changeCover,
    item,
    setItem,
    wish,
    setWish,
    d,
    page,
    popup,
    show,
    edit,
    type,
    kind,
    filter,
    choose,
    period,
    range,
    photo,
    pick,
    user,
    err,
    error,
    busy,
    csv,
    parse,
    cols,
    headers,
    col,
    channel,
    load,
    save,
    files,
    attach,
    kept,
    keep,
    uploading,
    search,
    query,
    loading,
    pump,
    mod,
    coding,
    service,
    valid,
    openDoc,
    deleteRow,
    record,
    nav,
    submit,
    upload,
  };
}
export type AppModel = ReturnType<typeof useCarZip>;
