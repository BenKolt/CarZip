import { useState } from "react";
import { parseOrder } from "../domain/orders";
import { loadOCR } from "../services/ocr";

export function Scan({ files }: { files: File[] }) {
  const [status, msg] = useState(""),
    [raw, setRaw] = useState(""),
    [running, run] = useState(false);
  const file = files.find((f) => f.type.startsWith("image/"));
  async function read() {
    if (!file) return;
    run(true);
    msg("Загружаю языковые модели…");
    let worker: any;
    try {
      await loadOCR();
      worker = await (window as any).Tesseract.createWorker("rus+eng", 1, {
        logger: (p: any) => {
          if (p.status === "recognizing text")
            msg("Читаю фото · " + Math.round(p.progress * 100) + "%");
        },
      });
      const result = await worker.recognize(file);
      setRaw(result.data.text);
      msg("Проверь текст, затем перенеси данные в форму.");
    } catch {
      msg(
        "Не удалось прочитать фото. Проверь интернет или вставь текст вручную.",
      );
    } finally {
      await worker?.terminate();
      run(false);
    }
  }
  return (
    <div className="scan">
      {file && (
        <button type="button" disabled={running} onClick={read}>
          Распознать фото · {file.name}
        </button>
      )}
      <p>{status}</p>
      <details open={!!raw || undefined}>
        <summary>Текст заказ-наряда</summary>
        <textarea
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          placeholder="Можно вставить текст из PDF"
        />
        <button
          type="button"
          onClick={(e) => {
            const form = e.currentTarget.form!,
              fields = parseOrder(raw);
            let n = 0;
            for (const [k, v] of Object.entries(fields)) {
              const el = form.elements.namedItem(k) as HTMLInputElement;
              if (!v || !el) continue;
              if (el.value && !["km", "date"].includes(k)) continue;
              el.value = v;
              n++;
            }
            msg(
              "Заполнено полей — " +
                n +
                ". Проверь дату, пробег, работы и сумму перед сохранением.",
            );
          }}
        >
          Заполнить по тексту
        </button>
      </details>
    </div>
  );
}
