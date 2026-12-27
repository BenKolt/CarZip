import { useState } from "react";
import {
  FolderUp,
  FileText,
  Download,
  Trash2,
  ArrowUpRight,
  Search,
  Image,
  FileSpreadsheet,
  FolderOpen,
  Paperclip,
  X,
} from "lucide-react";
import type { AppModel } from "../hooks/useCarZip";
import {
  collectDocuments,
  documentKind,
  formats,
  prepareFiles,
  previewType,
} from "../domain/files";
import { fmt } from "../domain/garage";

function size(bytes: number) {
  return bytes < 1048576
    ? Math.max(1, Math.round(bytes / 1024)) + " КБ"
    : fmt(bytes / 1048576) + " МБ";
}
export function Files({
  library,
  rows,
  openDoc,
  addDocuments,
  deleteDocument,
  record,
  busy,
  libraryProgress,
}: AppModel) {
  const [filter, choose] = useState(0);
  const [query, search] = useState("");
  const [issue, warn] = useState("");
  const [dragging, drag] = useState(false);
  const disabled = busy || !!libraryProgress;
  const docs = Array.from(collectDocuments(library, rows).values()).sort(
    (a, b) =>
      (b.doc.added || b.orders[0]?.date || "").localeCompare(
        a.doc.added || a.orders[0]?.date || "",
      ),
  );
  const visible = docs.filter(({ doc, standalone, orders }) => {
    if ((filter === 1 && !standalone) || (filter === 2 && !orders.length))
      return false;
    return [
      doc.name,
      ...orders.flatMap((r) => [r.title, r.order?.number, r.order?.shop]),
    ]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase());
  });
  async function add(batch: File[]) {
    if (disabled || !batch.length) return;
    const { files, errors } = prepareFiles(batch);
    warn(errors.join(" "));
    if (files.length && (await addDocuments(files))) {
      search("");
      choose(0);
    }
  }
  return (
    <div className="fileCabinet">
      <section
        className={"fileDrop" + (dragging ? " over" : "")}
        onDragOver={(e) => {
          e.preventDefault();
          drag(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null))
            drag(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          drag(false);
          void add(Array.from(e.dataTransfer.files));
        }}
      >
        <div className="filePrompt">
          <div className="folderArt">
            <FolderUp size={29} />
          </div>
          <div>
            <h3>Личные документы</h3>
            <p>До 10 МБ · Можно выбрать несколько</p>
          </div>
        </div>
        <label className="nativePicker yellow">
          <FolderUp size={19} />
          {dragging ? "Отпусти файлы" : "Выбрать файлы"}
          <input
            type="file"
            aria-label="Выбрать файлы"
            multiple
            disabled={disabled}
            onChange={(e) => {
              void add(Array.from(e.target.files || []));
              e.target.value = "";
            }}
          />
        </label>
      </section>
      <details className="fileHelp">
        <summary>Форматы и загрузка с iPhone</summary>
        <p>
          В меню iPhone нажми «Выбрать файлы», затем «Обзор». Открой iCloud
          Drive или «На iPhone» и выбери документы. Загрузка начнётся сразу.
        </p>
        <p>
          {formats}. Для просмотра офисных документов скачай их на устройство.
        </p>
      </details>
      {issue && <p role="alert">{issue}</p>}
      {docs.length > 0 ? (
        <>
          <div className="journalTools">
            <Search size={18} />
            <input
              aria-label="Поиск по файлам"
              type="search"
              value={query}
              onChange={(e) => search(e.target.value)}
              placeholder="Файл, сервис или номер заказа"
            />
            {query && (
              <button aria-label="Очистить поиск" onClick={() => search("")}>
                <X size={18} />
              </button>
            )}
          </div>
          <div className="fileFilters">
            {["Все", "Личные", "Заказ-наряды"].map((label, i) => (
              <button
                key={label}
                aria-pressed={i === filter}
                onClick={() => choose(i)}
              >
                {label}
              </button>
            ))}
          </div>
        </>
      ) : null}
      {!visible.length && (
        <div className="noFiles">
          <FolderOpen size={36} />
          {docs.length ? (
            <>
              <h3>Ничего не найдено</h3>
              <button
                onClick={() => {
                  choose(0);
                  search("");
                }}
              >
                Показать все файлы
              </button>
            </>
          ) : (
            <>
              <h3>Файлов пока нет</h3>
              <p>Здесь появятся твои документы и вложения из заказ-нарядов.</p>
            </>
          )}
        </div>
      )}
      <div className="fileList">
        {visible.map(({ doc, orders, standalone }) => {
          const kind = documentKind(doc);
          const preview = previewType(doc.path);
          const Icon = /^(JPG|PNG|HEIC|HEIF|WEBP)$/.test(kind)
            ? Image
            : /^(XLSX?|CSV|NUMBERS)$/.test(kind)
              ? FileSpreadsheet
              : FileText;
          const date = doc.added?.slice(0, 10) || orders[0]?.date;
          return (
            <section className="fileCard" key={doc.path}>
              <div className="fileTop">
                <button
                  className="fileMain"
                  disabled={disabled}
                  onClick={() => openDoc(doc)}
                  title={(preview ? "Открыть " : "Скачать ") + doc.name}
                >
                  <span className={"fileGlyph " + kind}>
                    <Icon size={21} />
                  </span>
                  <span className="fileName">
                    {doc.name}
                    <small>
                      {[
                        kind,
                        doc.size ? size(doc.size) : "",
                        date?.split("-").reverse().join("."),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </small>
                  </span>
                </button>
                <button
                  className="fileAction"
                  disabled={disabled}
                  aria-label={"Скачать " + doc.name}
                  title="Скачать"
                  onClick={() => openDoc(doc, true)}
                >
                  <Download size={18} />
                </button>
                {standalone && (
                  <button
                    className="fileAction removeFile"
                    disabled={disabled}
                    aria-label={"Убрать из личных файлов " + doc.name}
                    title="Убрать из личных файлов"
                    onClick={() => deleteDocument(doc)}
                  >
                    <Trash2 size={17} />
                  </button>
                )}
              </div>
              {orders.map((r) => (
                <button
                  key={r.id}
                  disabled={disabled}
                  className="linkedOrder"
                  onClick={() => record(r)}
                >
                  <Paperclip size={15} />
                  <span>
                    Заказ-наряд{r.order?.number ? " № " + r.order.number : ""} ·{" "}
                    {r.title}
                  </span>
                  <ArrowUpRight size={16} />
                </button>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}
