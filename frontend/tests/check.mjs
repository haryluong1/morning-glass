import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = process.env.MORNING_TEST_URL || "http://127.0.0.1:8000/";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1360, 390, 320]) {
    const p = await browser.newPage({ viewport: { width, height: 910 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    p.on("response", (r) => {
      if (r.url().includes("/api/") && !r.ok())
        errors.push(r.url() + " " + r.status());
    });
    await p.goto(base, { waitUntil: "domcontentloaded" });
    await p.locator("article").first().waitFor({ timeout: 15000 });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: "/tmp/glass" + width + ".jpg", timeout: 15000 });
    const click = (name) =>
      p
        .getByRole("button", { name, exact: true })
        .first()
        .click({ timeout: 3000 });
    const fits = async () =>
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        String(width),
      );
    await fits();
    await click("Coffee Jazz");
    await click("Coffee Jazz");
    await click("Tin tức");
    await click("Trong nước");
    await p.locator("article").first().waitFor({ timeout: 15000 });
    await click("Lưu tin");
    await click("Đã lưu");
    assert.equal(await p.locator("article").count(), 1);
    await click("Võ thuật");
    await click("Hồ Tuấn An");
    await fits();
    await p.evaluate(async () => {
      await navigator.serviceWorker.ready;
      navigator.serviceWorker.dispatchEvent(
        new MessageEvent("message", { data: "morning" }),
      );
    });
    await p.getByText("Morning Radio").waitFor({ timeout: 3000 });
    await click("Cài đặt");
    await p.getByLabel("Số tin mỗi sáng").fill("3");
    await click("Lưu cài đặt");
    await p
      .getByText("Đã lưu cài đặt trên thiết bị này.")
      .waitFor({ timeout: 5000 });
    await p.reload({ waitUntil: "domcontentloaded" });
    await p.getByText("3 tin nổi bật").waitFor({ timeout: 10000 });
    assert.equal(await p.locator("article").count(), 3);
    await click("Ghi nhận buổi tập");
    await click("Đã tập hôm nay");
    await fits();
    assert.deepEqual(errors, []);
    console.log(width, "OK");
    await p.close();
  }
} finally {
  await browser.close();
}
