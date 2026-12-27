import { type Doc, type Entry } from "../domain/types";
import { db } from "./supabase";

export function documentsFor(user: string) {
  const storage = db?.storage.from("carzip-orders");
  const valid = (path: string) =>
    path.startsWith(user + "/") &&
    /^[a-f0-9-]+\/[a-f0-9-]+\.(pdf|jpg|webp|png)$/.test(path);
  async function openDoc(doc: Doc) {
    if (!storage || !valid(doc.path)) return alert("Документ недоступен");
    const tab = window.open("about:blank", "_blank");
    if (tab) tab.opener = null;
    const { data, error } = await storage.download(doc.path);
    if (error || !data) {
      tab?.close();
      return alert("Файл недоступен. Проверь подключение.");
    }
    const url = URL.createObjectURL(data);
    if (tab) tab.location.href = url;
    else {
      const a = document.createElement("a");
      a.href = url;
      a.download = doc.name;
      a.click();
    }
    setTimeout(() => URL.revokeObjectURL(url), 300000);
  }
  async function removeDocs(docs: Doc[], remaining: Entry[]) {
    const paths = docs
      .map((d) => d.path)
      .filter(
        (p) =>
          valid(p) &&
          !remaining.some((r) => r.order?.docs.some((f) => f.path === p)),
      );
    if (paths.length && storage) {
      const r = await storage.remove(paths);
      if (r.error)
        alert(
          "В хранилище остались файлы. Удалить их можно в Supabase Storage.",
        );
    }
  }
  async function uploadDocument(file: File) {
    const ext = (
      {
        "application/pdf": "pdf",
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
      } as Record<string, string>
    )[file.type];
    const path = user + "/" + crypto.randomUUID() + "." + ext;
    if (!storage || !ext || file.size > 10485760 || !file.size)
      throw Error("Выбери PDF, JPG, PNG или WebP до 10 МБ.");
    const result = await storage.upload(path, file, { contentType: file.type });
    if (result.error)
      throw Error(
        "Не удалось загрузить документ. Проверь подключение и настройку CarZip-orders.sql. " +
          result.error.message,
      );
    return { path, name: file.name };
  }
  return { valid, openDoc, removeDocs, uploadDocument };
}
