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
    const errors = [],
      deletes = [];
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
    const feed = {
      source_date: new Date().toISOString().slice(0, 10),
      checked_at: new Date().toISOString(),
      stations: [
        {
          id: 55284,
          number: "141",
          address: "Адлерский р-н, г. Сочи, ул. Авиационная, 17/6",
          prices: { "95+": 79.4, 92: 70.1, 95: 76.3, 100: 101.3 },
        },
        {
          id: 55286,
          number: "269",
          address: "г. Сочи, Красная Поляна, ул. Защитников Кавказа, 80а",
          prices: { "95+": 79.4, 95: 76.3 },
        },
        {
          id: 300,
          number: "888",
          address: "г. Тест, ул. Примерная",
          prices: { "95+": 81.3 },
        },
        {
          id: 400,
          number: "999",
          address: "Тест без Пульсара",
          prices: { 95: 76.3 },
        },
      ],
    };
    let offline = false;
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
      if (
        url.pathname === "/rest/v1/fuel_catalog" &&
        url.searchParams.get("region") === "eq.23" &&
        q.method() === "GET"
      ) {
        if (offline)
          return r.fulfill({ status: 503, json: { message: "offline" } });
        return r.fulfill({ json: [feed] });
      }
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
        url.pathname.startsWith(
          "/storage/v1/object/carzip-files/" + id + "/files/",
        ) &&
        q.method() === "POST"
      ) {
        uploads++;
        return r.fulfill({ json: { Key: "ok" } });
      }
      if (
        url.pathname.startsWith(
          "/storage/v1/object/carzip-files/" + id + "/files/",
        ) &&
        q.method() === "GET"
      )
        return r.fulfill({
          body: "office-test",
          contentType: "application/octet-stream",
        });
      if (
        url.pathname === "/storage/v1/object/carzip-files" &&
        q.method() === "DELETE"
      ) {
        deletes.push(...q.postDataJSON().prefixes);
        return r.fulfill({ json: [] });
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

    // The full-size rear photo is only needed after changing angles.
    await p.waitForFunction(() => {
      const preview = document.querySelector(".shot[aria-hidden=true] img");
      return preview?.naturalWidth > 0 && preview.naturalWidth <= 480;
    });
    assert.equal(
      await p.evaluate(() =>
        performance
          .getEntriesByType("resource")
          .some((r) => r.name.endsWith("/eclipse-rear.webp")),
      ),
      false,
    );
    const checkTargets = async (selector) => {
      const small = await p
        .locator(selector)
        .evaluateAll((els) =>
          els
            .filter(
              (el) =>
                el.offsetWidth &&
                el.offsetHeight &&
                (el.offsetWidth < 44 || el.offsetHeight < 44),
            )
            .map((el) => el.getAttribute("aria-label") || el.innerText),
        );
      assert.deepEqual(small, []);
    };
    await checkTargets("header button, .page0 button, .dock button");

    // A short drag follows the pointer, then returns to the same photo.
    const hero = await p.locator(".stage .car").boundingBox();
    const x = hero.x + hero.width / 2,
      y = hero.y + hero.height / 2;
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(x - 20, y);
    await p.waitForFunction(() =>
      document.querySelector(".slides")?.style.transform.includes("translateX"),
    );
    await p.mouse.up();
    assert.match(
      await p.getAttribute(".shot[aria-hidden=false] img", "src"),
      /eclipse-front/,
    );
    assert.equal(await p.getAttribute(".headlights", "aria-pressed"), "true");
    await click(".headlights");
    assert.equal(await p.getAttribute(".headlights", "aria-pressed"), "false");
    await click(".headlights");
    await click(".expand");
    await p.waitForSelector(".cinema[open] .car");
    // Use the final zoomed bounds for the mouse gesture.
    await p.locator(".cinema .studio").evaluate(async (el) => {
      await Promise.all(el.getAnimations().map((anim) => anim.finished));
    });
    const car = await p.locator(".cinema .car").boundingBox();
    await p.mouse.move(car.x + car.width * 0.75, car.y + car.height / 2);
    await p.mouse.down();
    await p.mouse.move(car.x + car.width * 0.25, car.y + car.height / 2);
    await p.mouse.up();
    assert.match(
      await p.getAttribute(".cinema .shot[aria-hidden=false] img", "src"),
      /eclipse-rear/,
    );
    await p.waitForFunction(
      () =>
        document.querySelector(".cinema .shot[aria-hidden=false] img")
          ?.naturalWidth > 480,
    );
    await p.keyboard.press("Escape");
    await p.waitForSelector(".stage > .studio");
    await click(".angles");
    await click(".quickAdd");
    await p.locator(".quickMenu").getByText("Изменить пробег").click();
    await click("article [aria-label=Закрыть]");
    assert.equal(writes, 0);
    await click(".circle");
    const backup = async () => {
      await p
        .getByRole("button", { name: "Данные и резервные копии", exact: true })
        .click();
      const data = JSON.parse(
        decodeURIComponent(
          (await p.getAttribute("article a[download]", "href")).split(",")[1],
        ),
      );
      await click('article [aria-label="К настройкам"]');
      return data;
    };
    assert.deepEqual(await backup(), initial);
    await click("article [aria-label=Закрыть]");
    await click(".fillFuel");
    // Opening the panel briefly scales all its controls. Measure once the motion ends.
    await p.locator(".panelControl").click({ trial: true });
    for (const selector of [".panelControl", ".pumpToggle", ".fullTank"]) {
      const area = await p.locator(selector).boundingBox();
      assert.ok(area.width >= 44 && area.height >= 44, selector);
    }
    const isFocused = (selector) =>
      p.locator(selector).evaluate((el) => el === document.activeElement);
    assert.ok(await isFocused("article [name=litres]"));
    for (let i = 0; i < 10; i++) {
      await p.keyboard.press("Shift+Tab");
      assert.ok(
        await p.evaluate(
          () =>
            document.activeElement === document.body ||
            !!document.activeElement.closest("dialog.shade"),
        ),
      );
    }
    await p.keyboard.press("Escape");
    await p.waitForSelector("article", { state: "detached" });
    assert.ok(await isFocused(".fillFuel"));
    await click(".fillFuel");
    const toggle = p.getByRole("switch", { name: "До первой отсечки" });
    assert.equal(await toggle.isChecked(), false);
    await toggle.click();
    assert.equal(await toggle.isChecked(), true);
    await fill("litres", "10");
    assert.equal(await field("sum").inputValue(), "794.00");
    await save();
    assert.equal(record.revision, 13);
    assert.equal(record.payload.rows[0].full, true);
    assert.equal(record.payload.rows[0].grade, "95+");
    assert.deepEqual(
      { ...record.payload, rows: record.payload.rows.slice(1) },
      initial,
    );
    const setFile = async (name, mimeType, buffer) =>
      p.setInputFiles("article .nativePicker input", {
        name,
        mimeType,
        buffer,
      });
    const openOrder = async () => {
      await click(".shortcuts button:last-child");
      await p.waitForSelector(".orderSheet");
    };
    const closeOrder = async () => {
      p.once("dialog", (d) => d.accept());
      await click(".orderClose");
      await p.waitForSelector("article", { state: "hidden" });
    };
    await openOrder();
    assert.equal(await field("km").inputValue(), "120000");
    assert.equal(
      await field("date").inputValue(),
      await p.evaluate(() => new Date().toLocaleDateString("sv-SE")),
    );
    assert.equal(await field("sum").isVisible(), true);
    assert.equal(await p.locator(".intake input[accept]").isVisible(), false);
    assert.equal(
      await p.locator(".nativePicker input").getAttribute("accept"),
      null,
    );
    for (const width of [320, 375, 390, 430, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: width < 360 ? 568 : 844 });
      assert.equal(
        await p
          .locator(".orderScroll")
          .evaluate((el) => el.clientWidth === el.scrollWidth),
        true,
        "Order overflow at " + width,
      );
    }
    await p.setViewportSize({ width: 390, height: 844 });
    await setFile("no.html", "text/html", Buffer.from("skip"));
    await p.waitForSelector(".intake [role=alert]");
    assert.equal(await p.locator(".paper").count(), 0);
    await fill("title", "Течь");
    await click(".orderDetails button");
    await fill("cause", "Патрубок");
    await fill("km", "119900");
    await click(".pasteButton[aria-expanded]");
    await p.fill(
      ".scan textarea",
      "Заказ-наряд № 123\nСТО Гараж\nПробег 159 500 км\nЗамена патрубка\nИтого 1500,50",
    );
    await click(".manualImport button");
    assert.equal(await field("km").inputValue(), "119900");
    assert.equal(await field("number").inputValue(), "123");
    await fill("number", "1234");
    await click(".scanInfo button");
    assert.equal(await field("number").inputValue(), "1234");
    assert.equal(await field("sum").inputValue(), "");
    await closeOrder();
    assert.equal(writes, 1);
    // Generate a text PDF, then verify extraction by the real local PDF.js worker.
    const sample = await browser.newPage();
    await sample.setContent(
      '<html lang="ru"><meta charset="utf-8"/><pre style="font:24px Arial;line-height:2">Заказ-наряд № 9131 от 19.11.2025\nПробег 117 620 км\nСТО Гараж\nПроблема: Течь антифриза\nПричина: Лопнул патрубок\nЗамена патрубка\nИтого к оплате: 12 360,50 руб.</pre></html>',
    );
    const pdf = await sample.pdf({ format: "A4" });
    await sample.close();
    await openOrder();
    await fill("title", "Течь антифриза BMW");
    await setFile("Тест.pdf", "application/pdf", pdf);
    await p.waitForSelector(".scanInfo button:not(:text('Стоп'))", {
      timeout: 18000,
    });
    assert.equal(await field("number").inputValue(), "9131");
    assert.equal(await field("sum").inputValue(), "12360.50");
    assert.equal(await field("date").inputValue(), "2025-11-19");
    assert.equal(await field("shop").inputValue(), "Гараж");
    assert.equal(await field("title").inputValue(), "Течь антифриза BMW");
    assert.equal(uploads, 0);
    await save();
    assert.equal(uploads, 1);
    assert.equal(record.payload.rows[0].order.docs[0].name, "Тест.pdf");
    assert.equal(record.payload.rows[0].sum, 12360.5);
    assert.equal(record.payload.km, 120000);
    assert.equal(record.payload.rows[0].order.cause, "Лопнул патрубок");
    await openOrder();
    await click(".orderModes button:nth-child(2)");
    await click(".reasonBlock .orderChips button:first-child");
    await click(".toggleCosts");
    await fill("labor", "1 000,10");
    await fill("parts", "2500.20");
    await click(".shopChips button");
    await fill("number", "9131");
    await p.waitForSelector(".duplicate");
    await fill("number", "");
    await save();
    assert.equal(record.payload.rows[0].sum, 3500.3);
    assert.equal(record.payload.rows[0].order.shop, "Гараж");
    assert.deepEqual(record.payload.rows[0].order.costs, {
      labor: 1000.1,
      parts: 2500.2,
    });
    await p.locator("nav").getByText("Журнал").click();
    await p
      .locator(".journalFilter")
      .getByText("Заказ-наряды", { exact: true })
      .click();
    await checkTargets(".journalFilter button, .page1 .newOrder");
    assert.equal(await p.locator(".orderCard").count(), 2);
    await p.fill(".journalTools input", "масла");
    assert.equal(await p.locator(".orderCard").count(), 1);
    await click(".orderCard .row");
    assert.equal(await field("parts").inputValue(), "2500.2");
    await fill("parts", "2600,20");
    await save();
    assert.equal(record.payload.rows[0].sum, 3600.3);
    assert.equal(record.payload.rows.length, 4);
    await click(".page1 .newOrder");
    await p.fill('article input[name="title"]', "Черновик");
    p.once("dialog", (d) => d.dismiss());
    await p.keyboard.press("Escape");
    assert.equal(await field("title").inputValue(), "Черновик");
    await closeOrder();

    const gotoTab = async (label) => {
      if (["Обзор", "Журнал", "Финансы"].includes(label))
        return p.locator("nav").getByText(label, { exact: true }).click();
      await p.locator("nav").getByText("Ещё").click();
      await p.locator(".quickMenu").getByText(label, { exact: true }).click();
    };
    await gotoTab("Доработки");
    await p.waitForSelector(".page5 .changes");
    await checkTargets(".changeTools .filters button");
    await gotoTab("Финансы");
    await p.waitForSelector(".page2");
    await gotoTab("Файлы");
    await p.waitForSelector(".fileCard");
    await checkTargets(".fileFilters button, .fileAction, .fileHelp summary");
    assert.equal(await p.locator(".fileCard").count(), 1);
    const openPicker = async (selector) => {
      const [picker] = await Promise.all([
        p.waitForEvent("filechooser"),
        p.locator(selector).click(),
      ]);
      assert.ok(picker.isMultiple());
      return picker;
    };
    const picker = await openPicker(".fileDrop .nativePicker");
    await picker.setFiles([
      { name: "Полис ОСАГО.pdf", mimeType: "application/pdf", buffer: pdf },
      {
        name: "Работы.docx",
        mimeType: "application/octet-stream",
        buffer: Buffer.from("office-test"),
      },
    ]);
    await p.waitForFunction(
      () => document.querySelectorAll(".fileCard").length === 3,
    );
    assert.equal(uploads, 3);
    const doc = record.payload.documents[1];
    assert.ok(doc.path.startsWith(id + "/files/"));
    assert.equal(doc.name, "Работы.docx");
    await p.reload();
    await p.waitForSelector(".fileMain");
    assert.equal(await p.locator(".fileCard").count(), 3);
    for (const width of [320, 375, 390, 430, 768, 840, 841, 1024, 1121, 1440]) {
      await p.setViewportSize({ width, height: 844 });
      const overflow = await p.evaluate(
        () =>
          document.body.scrollWidth > innerWidth ||
          [...document.querySelectorAll("nav button,.fileCard")].some(
            (el) => el.scrollWidth > el.clientWidth + 1,
          ),
      );
      assert.equal(overflow, false, "Navigation or file overflow at " + width);
    }
    await p.setViewportSize({ width: 390, height: 844 });
    await p.fill(".fileCabinet input[type=search]", "работы.docx");
    assert.equal(await p.locator(".fileCard").count(), 1);
    const [download] = await Promise.all([
      p.waitForEvent("download"),
      click(".fileAction"),
    ]);
    assert.equal(download.suggestedFilename(), doc.name);
    await gotoTab("Обзор");
    await openOrder();
    await fill("title", "Проверка вложений");
    await p.selectOption(".libraryPick select", doc.path);
    const orderPicker = await openPicker(".intake .nativePicker");
    await orderPicker.setFiles([
      {
        name: "Счёт.xlsx",
        mimeType:
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        buffer: Buffer.from("test"),
      },
    ]);
    assert.equal(await p.locator(".paper").count(), 2);
    assert.equal(await p.locator(".scan .spinning").count(), 0);
    await save();
    assert.equal(uploads, 4);
    assert.equal(record.payload.rows[0].order.docs[0].path, doc.path);
    await gotoTab("Файлы");
    await p.waitForSelector(".fileCard");
    assert.equal(await p.locator(".fileCard").count(), 4);
    await p
      .locator(".fileCard")
      .filter({ hasText: "Работы.docx" })
      .locator(".linkedOrder")
      .click();
    await click(".paper [aria-label='Убрать документ']");
    await save();
    assert.deepEqual(deletes, []);
    assert.equal(record.payload.documents.length, 2);
    p.once("dialog", (d) => d.accept());
    await p
      .locator(".fileCard")
      .filter({ hasText: "Работы.docx" })
      .locator(".removeFile")
      .click();
    await p.waitForFunction(
      () => document.querySelectorAll(".fileCard").length === 3,
    );
    await p.waitForTimeout(100);
    assert.deepEqual(deletes, [doc.path]);
    assert.equal(record.payload.documents.length, 1);
    await gotoTab("Диагностика");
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
    assert.equal(writes, 9);
    await p.evaluate(() => localStorage.setItem("carzip-cover", "studio"));
    await p.reload();
    await p.waitForSelector(".page0");
    // The gallery is a single list. Cover toggling never deletes a photo.
    await gotoTab("Галерея");
    const shots = p.locator(".page3 .cards img");
    const sources = () =>
      shots.evaluateAll((list) => list.map((el) => el.getAttribute("src")));
    const setCoverFromPreview = async (position, label) => {
      await shots.nth(position).click();
      assert.equal(
        await p.getAttribute("article img", "src"),
        (await sources())[position],
      );
      await p.getByRole("button", { name: label, exact: true }).click();
      await p.waitForSelector("article", { state: "detached" });
    };
    const addPhoto = async (color, count) => {
      const png = await p.evaluate((color) => {
        const canvas = document.createElement("canvas");
        canvas.width = 120;
        canvas.height = 80;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 120, 80);
        return canvas.toDataURL("image/png").split(",")[1];
      }, color);
      await p.setInputFiles(".page3 .heading input[type=file]", {
        name: color + ".png",
        mimeType: "image/png",
        buffer: Buffer.from(png, "base64"),
      });
      await shots.nth(count - 1).waitFor();
    };
    await p.waitForSelector(".page3 .empty");
    assert.equal(await p.locator(".page3 button").count(), 0);
    assert.deepEqual(await sources(), []);
    await addPhoto("royalblue", 1);
    const first = record.payload.photos[0];
    assert.match(first, /^data:image\/jpeg;base64,/);
    assert.deepEqual(await sources(), [first]);
    assert.doesNotMatch(await p.innerText(".page3"), /Alpine|Моё фото/);
    await setCoverFromPreview(0, "На главную");
    await addPhoto("coral", 2);
    const second = record.payload.photos[1];
    assert.notEqual(first, second);
    assert.deepEqual(await sources(), [first, second]);
    assert.equal(await p.locator(".coverBadge").count(), 1);
    await gotoTab("Обзор");

    const visibleShot = () =>
      p.getAttribute(".panorama[aria-hidden=false] img", "src");
    assert.equal(await visibleShot(), first);
    for (const src of [
      "./images/eclipse-front.webp",
      "./images/eclipse-rear.webp",
      first,
    ]) {
      await click(".angles");
      assert.equal(await visibleShot(), src);
    }
    assert.equal(
      await p.evaluate(() => localStorage.getItem("carzip-cover")),
      "photo",
    );

    await gotoTab("Галерея");
    await setCoverFromPreview(1, "На главную");
    await p.reload();
    await p.waitForSelector(".page3 .coverBadge");
    assert.deepEqual(await sources(), [second, first]);
    await gotoTab("Обзор");
    assert.equal(await visibleShot(), second);
    await gotoTab("Галерея");
    await setCoverFromPreview(0, "Убрать с главной");
    assert.deepEqual(await sources(), [second, first]);
    assert.deepEqual(record.payload.photos, [second, first]);
    assert.equal(await p.locator(".coverBadge").count(), 0);
    assert.equal(writes, 12);
    await gotoTab("Обзор");
    assert.equal(await visibleShot(), "./images/eclipse-front.webp");
    await gotoTab("Галерея");
    await setCoverFromPreview(0, "На главную");
    for (const n of [1, 0]) {
      await shots.first().click();
      p.once("dialog", (dialog) => dialog.accept());
      await click('article [aria-label="Удалить фото"]');
      await p.waitForSelector("article", { state: "detached" });
      assert.equal(record.payload.photos.length, n);
      assert.deepEqual(await sources(), n ? [first] : []);
      assert.equal(await p.locator(".coverBadge").count(), 0);
    }
    await p.waitForSelector(".page3 .empty");
    assert.deepEqual(record.payload, newer.payload);
    await p.reload();
    await click(".circle");
    assert.deepEqual(await backup(), record.payload);
    // The automatic price source is a preference, not a bulk edit of old receipts.
    const closePanel = () => click("article [aria-label=Закрыть]");
    const button = (label) =>
      p
        .locator("article")
        .getByRole("button", { name: label, exact: true })
        .click();
    await button("Топливо и АЗС");
    await p.waitForSelector(".mainQuote");
    assert.match(await p.innerText(".priceBoard"), /2 из 3/);
    await button("Моя АЗС");
    await p.fill(".azsPicker input", "Авиационная");
    assert.equal(await p.locator(".stationOption").count(), 1);
    for (const width of [320, 375, 390, 430, 768, 1440]) {
      await p.setViewportSize({ width, height: 844 });
      assert.equal(
        await p
          .locator("article")
          .evaluate((el) => el.scrollWidth > el.clientWidth + 1),
        false,
      );
    }
    await p.setViewportSize({ width: 390, height: 844 });
    await click(".stationOption");
    const prior = structuredClone(record.payload);
    await save();
    assert.equal(record.payload.fuelSource.id, 55284);
    const { fuelSource, ...rest } = record.payload;
    assert.deepEqual(rest, prior);
    await gotoTab("Обзор");
    await p.reload();
    await p.waitForSelector(".fuelTile");
    assert.match(await p.innerText(".fuelTile"), /141/);
    await click(".fillFuel");
    await fill("sum", "794");
    assert.equal(await field("litres").inputValue(), "10");
    await button("95");
    assert.equal(await field("rate").inputValue(), "76,30");
    await button("95+");
    await click(".pumpToggle");
    await button("Моя АЗС");
    await p.fill(".azsPicker input", "999");
    await click(".stationOption");
    assert.equal(await field("rate").inputValue(), "");
    await click(".pumpToggle");
    await button("Моя АЗС");
    await p.fill(".azsPicker input", "Поляна");
    await click(".stationOption");
    assert.equal(await field("rate").inputValue(), "79,40");
    await fill("rate", "80,55");
    assert.equal(await field("sum").inputValue(), "794");
    assert.equal(
      await field("litres").inputValue(),
      String(Number((794 / 80.55).toFixed(3))),
    );
    await fill("litres", "10");
    await fill("rate", "80,55");
    assert.equal(await field("sum").inputValue(), "805.50");
    await save();
    assert.equal(record.payload.rows[0].rate, 80.55);
    assert.equal(record.payload.fuelSource.id, 55284);
    assert.deepEqual(record.payload.prices, initial.prices);
    assert.equal(record.payload.rows[1].sum, prior.rows[0].sum);
    const beforeRefresh = writes;
    feed.stations[0].prices["95+"] = 81.25;
    await p.reload();
    await p.waitForFunction(() =>
      document.querySelector(".fuelTile")?.textContent.includes("81,25"),
    );
    await click(".fillFuel");
    assert.equal(await field("rate").inputValue(), "81,25");
    await closePanel();
    await gotoTab("Журнал");
    await p
      .locator(".page1 .row")
      .filter({ hasText: "Заправка" })
      .first()
      .click();
    assert.equal(await field("rate").inputValue(), "80.55");
    await closePanel();
    await gotoTab("Обзор");
    offline = true;
    await p.reload();
    await click(".fuelTile");
    await p.getByText(/Нет связи с каталогом/).waitFor();
    assert.match(await p.innerText(".priceBoard"), /81,25/);
    await closePanel();
    offline = false;
    feed.source_date = "2020-01-01";
    await p.evaluate(() => localStorage.removeItem("carzip:rosneft:23:v1"));
    await p.reload();
    await p.getByText("Цены устарели", { exact: true }).waitFor();
    await click(".fillFuel");
    assert.equal(await field("rate").inputValue(), "");
    await closePanel();
    assert.equal(writes, beforeRefresh);
    await click(".fuelTile");
    await button("Вручную");
    assert.equal(await field("95+").inputValue(), "75,09");
    await fill("95+", "81,50");
    await save();
    await click(".fillFuel");
    await fill("litres", "10");
    assert.equal(await field("sum").inputValue(), "815.00");
    await closePanel();
    assert.equal(record.payload.fuelSource.mode, "manual");
    // Mileage changes affect the displayed wheels but never count as a second write.
    const writesBefore = writes;
    await click(".mileage");
    await fill("km", "143218");
    await save();
    assert.equal(writes, writesBefore + 1);
    assert.equal(await p.locator(".odometer").textContent(), "143\u00a0218");
    assert.equal(await p.locator(".toast").count(), 1);
    await gotoTab("Финансы");
    await p.waitForSelector(".page2[data-enter=next]");
    await gotoTab("Обзор");
    await p.waitForSelector(".page0[data-enter=back]");
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.reload();
    await p.waitForSelector(".page0");
    await click(".angles");
    assert.match(
      await p.getAttribute(".shot[aria-hidden=false] img", "src"),
      /eclipse-rear/,
    );
    assert.equal(
      await p.locator(".slides").evaluate((el) => el.getAnimations().length),
      0,
    );
    await click(".fillFuel");
    await p.locator(".fuelGrades button").last().click();
    assert.equal(
      await p.locator(".fuelGrades button[aria-pressed=true]").innerText(),
      "100",
    );
    assert.equal(
      await p
        .locator(".fuelGrades")
        .evaluate((el) => el.scrollWidth > el.clientWidth + 1),
      false,
    );
    await closePanel();
    await p.waitForSelector("article", { state: "detached" });
    assert.equal(writes, writesBefore + 1);

    // Each settings page edits only the fields it owns, including on an old garage.
    const beforeVehicle = structuredClone(record.payload);
    await click(".circle");
    assert.equal(await p.locator(".settingRow").count(), 4);
    await button("Автомобиль");
    await fill("purchase", "2025-03-08");
    await fill("initial", "90000");
    await save();
    const afterVehicle = {
      ...beforeVehicle,
      purchase: "2025-03-08",
      initial: 90000,
    };
    assert.deepEqual(record.payload, afterVehicle);
    await click(".fuelTile");
    await button("По краю");
    await save();
    const afterRegion = {
      ...afterVehicle,
      fuelSource: { mode: "region", region: 23 },
    };
    assert.deepEqual(record.payload, afterRegion);
    await click(".circle");
    const exported = await backup();
    assert.deepEqual(exported, afterRegion);
    await button("Данные и резервные копии");
    const beforeRestore = writes;
    for (const accept of [false, true]) {
      const confirmed = p.waitForEvent("dialog");
      const chooseCopy = p.setInputFiles("article input[type=file]", {
        name: "copy.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(exported)),
      });
      const question = await confirmed;
      const type = question.type();
      await (accept ? question.accept() : question.dismiss());
      await chooseCopy;
      assert.equal(type, "confirm");
      if (accept) await p.waitForSelector("article", { state: "detached" });
      assert.equal(writes, beforeRestore + Number(accept));
      assert.deepEqual(record.payload, afterRegion);
    }
    await click(".average");
    await p.waitForSelector(".page1 .row");
    assert.ok(
      (await p.locator(".page1 .row").allInnerTexts()).every((s) =>
        s.includes("Заправка"),
      ),
    );
    await gotoTab("Обзор");

    // Distinct totals for month, year and all time. Planned work is excluded.
    const [year, month] = (
      await p.evaluate(() => new Date().toLocaleDateString("sv-SE"))
    ).split("-");
    const rows = [
      [year + "-" + month + "-01", 100, "Ремонт"],
      [
        year + "-" + (month === "01" ? "02" : "01") + "-01",
        200,
        "Обслуживание",
      ],
      [Number(year) - 1 + "-01-01", 300, "Прочее"],
      [year + "-" + month + "-01", 400, "План"],
    ].map(([date, sum, type], i) => ({
      ...initial.rows[0],
      id: "cost" + i,
      date,
      sum,
      type,
    }));
    record.payload = { ...record.payload, rows, purchase: "2020-01-01" };
    await p.reload();
    await p.waitForSelector(".page0");
    await gotoTab("Финансы");
    for (const [i, total] of [100, 300, 600].entries()) {
      const period = p.locator(".financePeriod button").nth(i);
      await period.click();
      assert.equal(await period.getAttribute("aria-pressed"), "true");
      assert.equal(await p.innerText(".periodTotal"), total + " ₽");
      assert.equal(await p.innerText(".ownership summary b"), "600 ₽");
      assert.equal(await p.locator(".financeRecords .row").count(), i + 1);
    }
    await click(".ownership summary");
    assert.equal(await p.locator(".ownerRates dd").count(), 3);
    await click(".bars button:first-child");
    assert.match(await p.innerText(".stats details p"), /300 ₽/);
    await click(".circle");
    await p.goBack();
    await p.waitForSelector(".page0");
    await p.waitForSelector("article", { state: "detached" });
    await p.evaluate(() => document.fonts.ready);
    const panel = await p.locator(".fuelPanel").boundingBox();
    const dock = await p.locator(".dock").boundingBox();
    assert.ok(
      panel.y + panel.height <= dock.y,
      "Consumption should clear the dock at 390 × 844",
    );
    assert.equal(writes, beforeRestore + 1);

    assert.deepEqual(errors, []);
    console.log(
      "PASS modal focus, full tank switch, separate vehicle and station settings, backup restore, finance periods, photo drag, navigation, odometer, reduced motion, Rosneft prices, station settings, manual, offline, Eclipse controls, all tabs, session, zero startup writes, JSON backup, fuel, private files, multi-select, downloads, link retention, CSV, revision conflict, single gallery, cover selection",
    );
  } finally {
    await browser.close();
  }
}
check().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
