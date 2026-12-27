import { useEffect, useRef, useState } from "react";
import {
  FolderOpen,
  Camera,
  ClipboardPaste,
  FileText,
  X,
  LoaderCircle,
  Paperclip,
  Undo2,
} from "lucide-react";
import { prepareFiles, canRead, fileExtension } from "../domain/files";
import { readOrder } from "../services/readOrder";
import type { AppModel } from "../hooks/useCarZip";

type Props = Pick<
  AppModel,
  "library" | "files" | "attach" | "kept" | "keep" | "openDoc"
> & {
  apply: (text: string) => string;
  undo: (() => void) | undefined;
  markDirty: () => void;
  disabled: boolean;
};

function FileIcon({ file }: { file: File }) {
  const [url, set] = useState("");
  useEffect(() => {
    if (!file.type.startsWith("image/") || !canRead(fileExtension(file)))
      return;
    const u = URL.createObjectURL(file);
    set(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return url ? <img src={url} alt="" /> : <FileText size={18} />;
}

export function Scan({
  library,
  files,
  attach,
  kept,
  keep,
  openDoc,
  apply,
  undo,
  markDirty,
  disabled,
}: Props) {
  const [raw, setRaw] = useState("");
  const [message, setMessage] = useState("");
  const [issue, warn] = useState("");
  const [step, progress] = useState("");
  const [dragging, drag] = useState(false);
  const [paste, setPaste] = useState(false);
  const [source, setSource] = useState<File>();
  const photos = useRef<HTMLInputElement>(null);
  const available = library.filter(
    (doc) => !kept.some((d) => d.path === doc.path),
  );
  const active = useRef<AbortController | null>(null);
  const latest = useRef(apply);
  latest.current = apply;
  function cancel() {
    active.current?.abort();
    active.current = null;
    progress("");
  }
  useEffect(
    () => () => {
      active.current?.abort();
    },
    [],
  );
  async function scan(file: File) {
    cancel();
    const control = new AbortController();
    active.current = control;
    const { signal } = control;
    setSource(file);
    setRaw("");
    setPaste(false);
    setMessage("");
    const timer = setTimeout(() => {
      if (!signal.aborted) {
        cancel();
        setMessage(
          "Чтение заняло слишком долго. Файл прикреплён, поля можно заполнить вручную.",
        );
      }
    }, 90000);
    try {
      progress("Открываю файл…");
      const text = await readOrder(file, signal, (s) => {
        if (!signal.aborted) progress(s);
      });
      if (signal.aborted) return;
      setRaw(text);
      setMessage(
        text.trim()
          ? latest.current(text)
          : "Текст не найден. Файл прикреплён.",
      );
    } catch {
      if (!signal.aborted)
        setMessage(
          "Не удалось прочитать файл. Он прикреплён. Можно ввести данные вручную или вставить текст.",
        );
    } finally {
      clearTimeout(timer);
      if (active.current === control) {
        active.current = null;
        progress("");
      }
    }
  }
  function add(batch: File[]) {
    if (disabled) return;
    const { files: valid, errors } = prepareFiles(batch, files);
    warn(errors.join(" "));
    if (!valid.length) return;
    markDirty();
    attach([...files, ...valid]);
    const first = valid.find((f) => canRead(fileExtension(f)));
    if (
      first &&
      !files.some((f) => canRead(fileExtension(f))) &&
      !active.current &&
      !raw
    )
      void scan(first);
  }
  function remove(file: File) {
    if (source === file) {
      cancel();
      setSource(undefined);
      setRaw("");
      setMessage("");
    }
    attach(files.filter((f) => f !== file));
    warn("");
  }
  return (
    <section
      className={"scan intake" + (dragging ? " drag" : "")}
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
        add(Array.from(e.dataTransfer.files));
      }}
    >
      <div className="importActions">
        <label className="fileButton nativePicker">
          <FolderOpen size={22} />
          <span>{dragging ? "Отпусти файл" : "Выбрать файл"}</span>
          <input
            type="file"
            multiple
            aria-label="Выбрать файл"
            disabled={disabled}
            onChange={(e) => {
              add(Array.from(e.target.files || []));
              e.target.value = "";
            }}
          />
        </label>
        <input
          type="file"
          hidden
          ref={photos}
          accept="image/*"
          multiple
          onChange={(e) => {
            add(Array.from(e.target.files || []));
            e.target.value = "";
          }}
        />
        <button
          type="button"
          className="pasteButton"
          onClick={() => photos.current?.click()}
        >
          <Camera size={19} />
          Фото
        </button>
        <button
          type="button"
          className="pasteButton"
          aria-expanded={paste}
          onClick={() => {
            setPaste(!paste);
            if (!paste)
              requestAnimationFrame(() =>
                document
                  .querySelector<HTMLTextAreaElement>(".manualImport textarea")
                  ?.focus(),
              );
          }}
        >
          <ClipboardPaste size={18} />
          Текст
        </button>
      </div>
      <div className="paperHint">До 10 МБ · Автозаполнение по фото и PDF</div>
      {available.length > 0 && (
        <label className="libraryPick">
          <Paperclip size={15} />
          Прикрепить из CarZip
          <select
            aria-label="Прикрепить из CarZip"
            value=""
            onChange={(e) => {
              const doc = available.find((v) => v.path === e.target.value);
              if (doc) {
                markDirty();
                keep([...kept, doc]);
              }
            }}
          >
            <option disabled value="">
              Личные файлы
            </option>
            {available.map((doc) => (
              <option key={doc.path} value={doc.path}>
                {doc.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {issue && <p role="alert">{issue}</p>}
      {kept.map((doc) => (
        <div className="paper" key={doc.path}>
          <button
            className="fileLink"
            type="button"
            onClick={() => openDoc(doc)}
          >
            <Paperclip size={16} />
            <span>{doc.name}</span>
          </button>
          <button
            type="button"
            aria-label="Убрать документ"
            onClick={() => {
              if (
                library.some((v) => v.path === doc.path) ||
                confirm("Удалить вложение при сохранении заказ-наряда?")
              ) {
                markDirty();
                keep(kept.filter((d) => d !== doc));
              }
            }}
          >
            <X size={17} />
          </button>
        </div>
      ))}
      {files.map((file, i) => (
        <div className="paper" key={file.name + file.lastModified + i}>
          <FileIcon file={file} />
          <span title={file.name}>{file.name}</span>
          {canRead(fileExtension(file)) && (!step || file !== source) && (
            <button
              type="button"
              className="readFile"
              disabled={!!step}
              onClick={() => scan(file)}
            >
              Считать
            </button>
          )}
          <button
            type="button"
            aria-label="Убрать файл"
            onClick={() => remove(file)}
          >
            <X size={17} />
          </button>
        </div>
      ))}
      <div aria-live="polite">
        {step ? (
          <div className="scanInfo">
            <LoaderCircle className="spinning" size={17} />
            <span>{step}</span>
            <button type="button" onClick={cancel}>
              Стоп
            </button>
          </div>
        ) : (
          (message || undo) && (
            <div className="scanInfo">
              <span>{message || "Проверь заполненные поля."}</span>
              {undo && (
                <button
                  type="button"
                  onClick={() => {
                    undo();
                    setMessage("Подстановка отменена.");
                  }}
                >
                  <Undo2 size={16} />
                  Отменить
                </button>
              )}
            </div>
          )
        )}
      </div>
      {paste && (
        <div className="manualImport">
          <textarea
            aria-label="Текст заказ-наряда"
            placeholder="Вставь текст заказ-наряда сюда"
            value={raw}
            onChange={(e) => {
              cancel();
              setRaw(e.target.value);
              setSource(undefined);
              markDirty();
            }}
          />
          <button
            type="button"
            disabled={!raw.trim() || !!step}
            onClick={() => {
              setMessage(apply(raw));
              setPaste(false);
            }}
          >
            Заполнить по тексту
          </button>
        </div>
      )}
    </section>
  );
}
