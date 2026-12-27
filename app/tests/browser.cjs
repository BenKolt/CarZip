const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
async function check() {
  const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      serviceWorkers: "block",
    });
    p.setDefaultTimeout(7500);
    const errors = [];
    p.on("pageerror", (err) => errors.push(err.message));
    const id = "11111111-1111-1111-1111-111111111111";
    const session = {
      access_token: "test",
      refresh_token: "mock",
      expires_in: 3600,
      token_type: "bearer",
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      user: { id },
    };
    const initial = {
      km: 120000,
      task: "ТО",
      target: 125000,
      rows: [
        {
          id: "one",
          title: "Тест",
          note: "",
          sum: 1,
          km: 100000,
          date: "2025-11-10",
          type: "Тюнинг",
          litres: 0,
          full: false,
        },
      ],
      photos: [],
      prices: { "95+": 75.09 },
      items: [{ id: "o", name: "Фильтр", last: 117000, interval: 10000 }],
      wishes: [{ id: "b", price: 200, name: "Тест", image: "", url: "" }],
      unknown: { keep: true },
    };
    let record = { revision: 12, payload: structuredClone(initial) },
      writes = 0,
      uploads = 0,
      logins = 0,
      legacy = !!process.env.LEGACY_HTML;
    const base = "http://127.0.0.1:4173/CarZip/";
    // No traffic leaves the isolated browser, including Auth and Storage.
    await p.route("**/*", async (r) => {
      const q = r.request(),
        url = new URL(q.url());
      if (q.url().startsWith(base)) {
        let file = url.pathname.slice("/CarZip/".length) || "index.html";
        if (file.includes("..")) return r.abort();
        const loc =
          legacy && file === "index.html"
            ? process.env.LEGACY_HTML
            : path.join("dist", file);
        return fs.existsSync(loc) ? r.fulfill({ path: loc }) : r.abort();
      }
      if (!url.hostname.endsWith(".supabase.co")) return r.abort();
      if (url.pathname === "/auth/v1/token") {
        logins++;
        return r.fulfill({ json: session });
      }
      if (
        url.pathname.startsWith(
          "/storage/v1/object/carzip-orders/" + id + "/",
        ) &&
        q.method() === "POST"
      ) {
        uploads++;
        return r.fulfill({ json: { Key: "ok" } });
      }
      if (
        url.pathname === "/rest/v1/garage" &&
        url.searchParams.get("id") === "eq." + id
      ) {
        if (q.method() === "GET") return r.fulfill({ json: [record] });
        if (q.method() === "PATCH") {
          writes++;
          if (url.searchParams.get("revision") !== "eq." + record.revision)
            return r.fulfill({ status: 406, json: { message: "conflict" } });
          record = q.postDataJSON();
          return r.fulfill({ json: { revision: record.revision } });
        }
      }
      errors.push(q.method() + " " + url.pathname);
      return r.abort();
    });
    const click = (s) => p.click(s);
    const field = (name) => p.locator('article [name="' + name + '"]');
    const fill = (name, v) => field(name).fill(v);
    const save = async () => {
      await click("article .stickySave");
      await p.waitForSelector("article", { state: "hidden" });
    };
    await p.goto(base);
    await p.fill("[name=email]", "test@example.org");
    await p.fill("[name=pass]", "mock");
    await click(".login .yellow");
    await p.waitForSelector(".page0");
    await p.evaluate(() => localStorage.setItem("carzip-cover", "photo"));
    legacy = false;
    await p.reload();
    await p.waitForSelector(".page0");
    assert.equal(logins, 1);
    assert.equal(writes, 0);
    assert.equal(
      await p.evaluate(() => localStorage.getItem("carzip-cover")),
      "photo",
    );
    await click(".circle");
    const backup = async () =>
      JSON.parse(
        decodeURIComponent(
          (await p.getAttribute("article a[download]", "href")).split(",")[1],
        ),
      );
    assert.deepEqual(await backup(), initial);
    await click("article [aria-label=Закрыть]");
    await click(".fillFuel");
    await fill("litres", "10");
    assert.equal(await field("sum").inputValue(), "750.90");
    await save();
    assert.equal(record.revision, 13);
    assert.equal(record.payload.rows[0].grade, "95+");
    assert.deepEqual(
      { ...record.payload, rows: record.payload.rows.slice(1) },
      initial,
    );
    await click(".alpineShortcuts button:last-child");
    await fill("title", "Течь");
    await fill("cause", "Патрубок");
    await p.setInputFiles("article input[type=file]", {
      name: "test.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-test"),
    });
    await click(".scan summary");
    await p.fill(
      ".scan textarea",
      "Заказ-наряд № 123\nСТО Гараж\nЗамена патрубка\nИтого 1500,50",
    );
    await click(".scan details button");
    assert.equal(await field("number").inputValue(), "123");
    await save();
    assert.equal(uploads, 1);
    assert.equal(record.payload.rows[0].order.docs[0].name, "test.pdf");
    assert.equal(record.payload.rows[0].sum, 1500.5);
    await p.locator("nav").getByText("Логи").click();
    await p.setInputFiles(".page4 input[type=file]", {
      name: "test.csv",
      mimeType: "text/csv",
      buffer: Buffer.from("rpm;temp\n100;34,5\n190;36,5"),
    });
    await p.waitForSelector(".page4 polyline");
    await p.selectOption(".page4 select", "1");
    assert.match(await p.innerText(".page4"), /34,5/);
    await p.locator("nav").getByText("Обзор").click();
    await click(".mileage");
    await fill("km", "120050");
    record.revision++;
    record.payload.km = 120100;
    const newer = structuredClone(record);
    let message = "";
    p.once("dialog", async (dialog) => {
      message = dialog.message();
      await dialog.accept();
    });
    await click("article .stickySave");
    await p.waitForFunction(
      () =>
        document.querySelector("article")?.getAttribute("aria-busy") ===
        "false",
    );
    assert.match(message, /Не удалось сохранить/);
    assert.deepEqual(newer, record);
    assert.equal(writes, 3);
    await p.reload();
    await click(".circle");
    assert.deepEqual(await backup(), record.payload);
    assert.deepEqual(errors, []);
    console.log(
      "PASS session, zero startup writes, JSON backup, fuel, documents, CSV, revision conflict",
    );
  } finally {
    await browser.close();
  }
}
check().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
