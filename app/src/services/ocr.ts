let pending: Promise<void> | undefined;
export function loadOCR() {
  return (pending ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = import.meta.env.BASE_URL + "vendor/tesseract.min.js";
    script.onload = () => resolve();
    script.onerror = () => {
      pending = undefined;
      script.remove();
      reject(new Error("OCR"));
    };
    document.head.append(script);
  }));
}
