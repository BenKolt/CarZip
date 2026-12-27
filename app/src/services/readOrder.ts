import { loadOCR } from "./ocr";

type Photo = File | HTMLCanvasElement;
type Worker = {
  recognize(image: Photo): Promise<{ data: { text: string } }>;
  terminate(): Promise<void>;
};
type Engine = {
  createWorker(
    language: string,
    mode: number,
    options: {
      workerPath: string;
      corePath: string;
      langPath: string;
      workerBlobURL: boolean;
      logger: (status: { status: string; progress: number }) => void;
      errorHandler: (error: unknown) => void;
    },
  ): Promise<Worker>;
};

export async function readOrder(
  file: File,
  signal: AbortSignal,
  status: (message: string) => void,
) {
  let worker: Worker | undefined;
  function stop() {
    void worker?.terminate().catch(() => {});
    worker = undefined;
  }
  signal.addEventListener("abort", stop, { once: true });
  const recognize = async (photo: Photo) => {
    signal.throwIfAborted();
    if (!worker) {
      status("Загружаю распознавание…");
      await loadOCR();
      signal.throwIfAborted();
      const engine = (window as Window & { Tesseract?: Engine }).Tesseract;
      if (!engine) throw Error();
      const base = new URL(
        import.meta.env.BASE_URL + "vendor/ocr/",
        location.href,
      ).href;
      worker = await engine.createWorker("rus+eng", 1, {
        workerPath: base + "worker.min.js",
        workerBlobURL: false,
        corePath: base + "tesseract-core-lstm.js",
        langPath: base,
        logger: (p) => {
          if (p.status === "recognizing text")
            status("Читаю текст · " + Math.round(100 * p.progress) + "%");
        },
        errorHandler: () => {},
      });
    }
    signal.throwIfAborted();
    return (await worker.recognize(photo)).data.text;
  };
  try {
    if (file.type === "application/pdf") {
      status("Читаю PDF…");
      const { pdfText } = await import("./pdfText");
      signal.throwIfAborted();
      return await pdfText(file, signal, recognize);
    }
    // Downsample phone photos before handing off to the OCR worker.
    const url = URL.createObjectURL(file);
    const photo = new Image();
    const canvas = document.createElement("canvas");
    try {
      photo.src = url;
      await photo.decode();
      signal.throwIfAborted();
      const scale = Math.min(
        1,
        2300 / Math.max(photo.naturalWidth, photo.naturalHeight),
      );
      canvas.width = Math.round(photo.naturalWidth * scale);
      canvas.height = Math.round(photo.naturalHeight * scale);
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(photo, 0, 0, canvas.width, canvas.height);
      return await recognize(canvas);
    } finally {
      URL.revokeObjectURL(url);
      canvas.width = 0;
    }
  } finally {
    signal.removeEventListener("abort", stop);
    stop();
  }
}
