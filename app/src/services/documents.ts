import type { Doc, Entry } from "../domain/types";
import {
  canRead,
  collectDocuments,
  fileExtension,
  fileIssue,
  isLibraryPath,
  previewType,
  validPath,
} from "../domain/files";
import { db } from "./supabase";

export function documentsFor(user: string) {
  const valid = (path: string) => validPath(user, path);
  const storage = (path: string) =>
    db?.storage.from(isLibraryPath(path) ? "carzip-files" : "carzip-orders");

  async function openDoc(doc: Doc, download = false) {
    const bucket = storage(doc.path);
    if (!bucket || !valid(doc.path)) return alert("Документ недоступен");
    const type = previewType(doc.path);
    const tab = type && !download ? window.open("about:blank", "_blank") : null;
    if (tab) tab.opener = null;
    try {
      const { data, error } = await bucket.download(doc.path);
      if (error || !data) throw Error();
      const url = URL.createObjectURL(
        data.slice(0, data.size, tab ? type : "application/octet-stream"),
      );
      if (tab) tab.location.href = url;
      else {
        const a = document.createElement("a");
        a.href = url;
        a.download = doc.name;
        document.body.append(a);
        a.click();
        a.remove();
      }
      setTimeout(() => URL.revokeObjectURL(url), 300000);
    } catch {
      tab?.close();
      alert("Не удалось открыть файл. Проверь подключение.");
    }
  }
  async function removeDocs(docs: Doc[], rows: Entry[], library: Doc[]) {
    if (!docs.length) return;
    const references = collectDocuments(library, rows);
    const paths = Array.from(new Set(docs.map((doc) => doc.path))).filter(
      (p) => valid(p) && !references.has(p),
    );
    for (const isLibrary of [true, false]) {
      const keys = paths.filter((path) => isLibraryPath(path) === isLibrary);
      if (!keys.length) continue;
      try {
        const result = await storage(keys[0])?.remove(keys);
        if (!result || result.error) throw Error();
      } catch {
        alert("Ссылка убрана, но файл мог остаться в хранилище Supabase.");
      }
    }
  }
  async function uploadDocument(file: File, standalone = false): Promise<Doc> {
    const issue = fileIssue(file);
    if (issue) throw Error(issue);
    const ext = fileExtension(file);
    const folder = standalone || !canRead(ext) ? "files/" : "";
    const path = user + "/" + folder + crypto.randomUUID() + "." + ext;
    const bucket = storage(path);
    if (!bucket || !valid(path)) throw Error("Для загрузки войди в аккаунт.");
    const { error } = await bucket.upload(path, file, {
      contentType: file.type,
    });
    if (error)
      throw Error(
        "Не удалось загрузить «" +
          file.name +
          "». Проверь соединение и формат файла.",
      );
    return {
      path,
      name: file.name,
      size: file.size,
      added: new Date().toISOString(),
    };
  }
  return { valid, openDoc, removeDocs, uploadDocument };
}
