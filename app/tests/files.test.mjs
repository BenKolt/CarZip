import { test } from "node:test";
import assert from "node:assert/strict";
import {
  collectDocuments,
  prepareFiles,
  validPath,
  fileExtension,
  canRead,
} from "../src/domain/files.ts";
test("iCloud files without specific content type, size/format checks and duplicate names", () => {
  const file = new File(["data"], "Договор.DOCX", {
    type: "application/octet-stream",
  });
  const { files, errors } = prepareFiles([
    file,
    file,
    new File(["a"], "no.html", { type: "text/html" }),
    new File(["b"], "Пример.pdf"),
  ]);
  assert.equal(files.length, 2);
  assert.equal(errors.length, 2);
  assert.equal(files[0].name, "Договор.DOCX");
  assert.equal(fileExtension(files[0]), "docx");
  assert.ok(!canRead("docx"));
  assert.equal(files[1].type, "application/pdf");
  assert.ok(canRead("pdf"));
});
test("Shared links are deduplicated and restricted to the current account", () => {
  const d = { path: "a1-b2/files/abc-def.pdf", name: "Тест.pdf" };
  const legacy = { path: "a1-b2/abc-def.jpg", name: "Тест.jpg" };
  const rows = [{ order: { docs: [d, legacy] } }, { order: { docs: [d] } }];
  const all = collectDocuments([d], rows);
  assert.equal(all.size, 2);
  assert.equal(all.get(d.path).orders.length, 2);
  assert.ok(all.get(d.path).standalone);
  assert.ok(!all.get(legacy.path).standalone);
  assert.ok(validPath("a1-b2", d.path));
  assert.ok(validPath("a1-b2", legacy.path));
  for (const path of [
    "b1/files/abc.txt",
    "a1-b2/../abc.txt",
    "a1-b2/files/abc.html",
    "a1-b2/abc.docx",
    "a1-b2/files/abc.pdf/xyz.exe",
  ])
    assert.equal(validPath("a1-b2", path), false);
});
