import {
  getDocument,
  GlobalWorkerOptions,
} from "pdfjs-dist/legacy/build/pdf.mjs";
import workerURL from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";

GlobalWorkerOptions.workerSrc = workerURL;

// Parse text locally. Limit scanned pages and resolution on memory-constrained phones.
export async function pdfText(
  file: File,
  signal: AbortSignal,
  recognize: (page: HTMLCanvasElement) => Promise<string>,
) {
  const data = await file.arrayBuffer();
  signal.throwIfAborted();
  const task = getDocument({
    data,
    maxImageSize: 18000000,
    useWorkerFetch: false,
    useWasm: false,
  });
  const stop = () => {
    void task.destroy().catch(() => {});
  };
  signal.addEventListener("abort", stop, { once: true });
  try {
    const pdf = await task.promise;
    const output: string[] = [];
    let scans = 0;
    for (let i = 1; i <= Math.min(pdf.numPages, 12); i++) {
      signal.throwIfAborted();
      const page = await pdf.getPage(i);
      try {
        const { items } = await page.getTextContent();
        const text = items
          .map((item) =>
            "str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "",
          )
          .join("")
          .trim();
        if (text.length >= 12 || scans >= 3) {
          output.push(text);
          continue;
        }
        scans++;
        const canvas = document.createElement("canvas");
        const { width, height } = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({
          scale: Math.min(3, 2200 / Math.max(width, height)),
        });
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        try {
          await page.render({ canvas, viewport }).promise;
          output.push(await recognize(canvas));
        } finally {
          canvas.width = 0;
        }
      } finally {
        page.cleanup();
      }
    }
    return output.join("\n");
  } finally {
    signal.removeEventListener("abort", stop);
    if (!signal.aborted) await task.destroy();
  }
}
