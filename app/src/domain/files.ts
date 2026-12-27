import type { Doc, Entry } from "./types";

const types: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  heif: "image/heif",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  txt: "text/plain",
  csv: "text/csv",
  pages: "application/vnd.apple.pages",
  numbers: "application/vnd.apple.numbers",
};
export const fileLimit = 10 * 1024 * 1024;
export const formats =
  "PDF, JPG, PNG, WebP, HEIC, HEIF, Word, Excel, TXT, CSV, Pages и Numbers";
const extension = (name: string) =>
  name
    .toLowerCase()
    .match(/\.([a-z0-9]+)$/)?.[1]
    ?.replace(/^jpeg$/, "jpg") || "";
const validExt = (ext: string) => Object.hasOwn(types, ext);

export function fileExtension(file: File) {
  const ext = extension(file.name || "");
  if (ext && !validExt(ext)) return "";
  if (
    ext &&
    (!file.type ||
      file.type === "application/octet-stream" ||
      file.type === types[ext] ||
      (ext === "csv" &&
        ["application/vnd.ms-excel", "text/plain", "application/csv"].includes(
          file.type,
        )) ||
      (["pages", "numbers"].includes(ext) && file.type === "application/zip") ||
      (/^hei[cf]$/.test(ext) && /^image\/hei[cf]$/.test(file.type)))
  )
    return ext;
  if (ext) return "";
  return Object.keys(types).find((key) => types[key] === file.type) || "";
}
export const canRead = (ext: string) =>
  ["pdf", "png", "jpg", "webp"].includes(ext);
export function fileIssue(f: File) {
  if (!fileExtension(f)) return "Допустимые форматы — " + formats + ".";
  if (!f.size || f.size > fileLimit) return "Выбери непустой файл до 10 МБ.";
  return "";
}

export function prepareFiles(batch: File[], pending: File[] = []) {
  const files: File[] = [],
    errors: string[] = [];
  for (const file of batch) {
    const issue = fileIssue(file);
    if (issue) {
      errors.push(file.name + " — " + issue);
      continue;
    }
    if (
      [...pending, ...files].some(
        (v) =>
          v.name === file.name &&
          v.size === file.size &&
          v.lastModified === file.lastModified,
      )
    ) {
      errors.push(file.name + " уже выбран.");
      continue;
    }
    // iCloud Drive may supply a generic or empty MIME type. Keep bytes and filename intact.
    const type = types[fileExtension(file)];
    files.push(
      file.type === type
        ? file
        : new File([file], file.name, {
            type,
            lastModified: file.lastModified,
          }),
    );
  }
  return { files, errors };
}
export const isLibraryPath = (path: string) => path.split("/")[1] === "files";
export function validPath(user: string, path: string) {
  if (!user || typeof path !== "string" || !path.startsWith(user + "/"))
    return false;
  const ext = extension(path);
  return (
    /^[a-f0-9-]+\/(?:files\/)?[a-f0-9-]+\.[a-z0-9]+$/.test(path) &&
    (isLibraryPath(path) ? validExt(ext) : canRead(ext))
  );
}
export function collectDocuments(docs: Doc[], rows: Entry[]) {
  const index = new Map<
    string,
    { doc: Doc; standalone: boolean; orders: Entry[] }
  >();
  for (const doc of docs)
    index.set(doc.path, { doc, standalone: true, orders: [] });
  for (const row of rows)
    for (const doc of row.order?.docs || []) {
      const link = index.get(doc.path) ?? {
        doc,
        standalone: false,
        orders: [],
      };
      link.orders.push(row);
      index.set(doc.path, link);
    }
  return index;
}
export function previewType(path: string) {
  const ext = extension(path);
  return canRead(ext) ? types[ext] : "";
}
export function documentKind(doc: Doc) {
  return extension(doc.path).toUpperCase();
}
