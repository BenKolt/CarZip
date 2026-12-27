import { copyFileSync, mkdirSync } from "node:fs";
const dir = "public/vendor/ocr/";
mkdirSync(dir, { recursive: true });
// Keep the worker, wasm, and language packs on the same origin. None are
// requested until a picture or scanned document is selected.
for (const ext of ["js", "wasm"]) {
  const name = "tesseract-core-lstm." + ext;
  copyFileSync("node_modules/tesseract.js-core/" + name, dir + name);
}
copyFileSync("node_modules/tesseract.js-core/LICENSE", dir + "LICENSE.txt");
for (const lang of ["rus", "eng"]) {
  const name = lang + ".traineddata.gz";
  copyFileSync(
    "node_modules/@tesseract.js-data/" + lang + "/4.0.0_best_int/" + name,
    dir + name,
  );
}
for (const name of ["worker.min.js", "worker.min.js.LICENSE.txt"])
  copyFileSync("public/vendor/" + name, dir + name);
