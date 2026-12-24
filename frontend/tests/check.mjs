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
    await p.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        window.testAudio = this;
        return play.call(this);
      };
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
    const background = p
      .getByRole("button", {
        name: "Yêu Lại Từ Đầu",
        exact: true,
      })
      .first();
    assert.equal(await p.evaluate(() => window.testAudio), undefined);
    await background.click();
    await p
      .locator("header button[aria-pressed=true]")
      .waitFor({ timeout: 5000 });
    assert.deepEqual(
      await p.evaluate(() => ({
        path: new URL(window.testAudio.currentSrc).pathname,
        loop: window.testAudio.loop,
      })),
      { path: "/music/yeu-lai-tu-dau.mp3", loop: true },
    );
    await background.click();
    await click("Tin tức");
    await click("Trong nước");
    await p.locator("article").first().waitFor({ timeout: 15000 });
    await click("Lưu tin");
    await click("Đã lưu");
    assert.equal(await p.locator("article").count(), 1);
    await click("Võ thuật");
    await p.route("**/api/v1/feed/fighter-ho-tuan-an", (route) =>
      route.fulfill({
        json: {
          data: [
            {
              title: "Hồ Tuấn An tập trung cho sự kiện mới",
              url: "https://example.org/an",
              source: "Tin thử nghiệm",
              date: Math.floor(Date.now() / 1000),
            },
          ],
        },
      }),
    );
    await click("Theo dõi Hồ Tuấn An");
    await p
      .getByText("Hồ Tuấn An tập trung cho sự kiện mới")
      .waitFor({ timeout: 3000 });
    await click("Hồ Tuấn An");
    await fits();
    await p.evaluate(async () => {
      await navigator.serviceWorker.ready;
      navigator.serviceWorker.dispatchEvent(
        new MessageEvent("message", { data: "morning" }),
      );
    });
    await p.getByText("Morning Radio").waitFor({ timeout: 3000 });
    await click("Tài khoản");
    await p.getByLabel("Tên hiển thị").fill("  Minh Anh  ");
    await click("Tiếp tục bằng tên");
    const greeting = p.getByRole("heading", { name: /, Minh Anh!$/ });
    await greeting.waitFor({ timeout: 5000 });
    await click("Cài đặt");
    await p.getByLabel("Chế độ giao diện").selectOption("christmas");
    assert.equal(await p.locator("html").getAttribute("data-theme"), "default");
    const sticker = p.locator("header .brand-sticker");
    assert.equal(await sticker.count(), 0);
    const snow = p.getByLabel("Tuyết rơi");
    assert.equal(await snow.isChecked(), false);
    await snow.check();
    assert.equal(await p.locator(".snowfall").count(), 0);
    await click("Xem trước");
    await sticker.waitFor();
    assert.equal(
      await p.locator("html").getAttribute("data-theme"),
      "christmas",
    );
    const snowPreview = p.locator(".snowfall-preview");
    await snowPreview.waitFor();
    const smallSize = await snowPreview
      .locator("span")
      .first()
      .evaluate((flake) => flake.getBoundingClientRect().width);
    assert.equal(await snowPreview.locator("span").count(), 18);
    await p.getByLabel("Cường độ tuyết").selectOption("heavy");
    await p.getByLabel("Kích thước hạt tuyết").selectOption("large");
    assert.equal(await snowPreview.locator("span").count(), 40);
    assert.ok(
      (await snowPreview
        .locator("span")
        .first()
        .evaluate((flake) => flake.getBoundingClientRect().width)) >=
        smallSize * 2,
    );
    await p.emulateMedia({ reducedMotion: "reduce" });
    await snowPreview.waitFor({ state: "hidden" });
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await click("Dừng xem trước");
    assert.equal(await sticker.count(), 0);
    assert.equal(await p.locator("html").getAttribute("data-theme"), "default");
    await click("Lưu giao diện");
    await p.getByText("Đã lưu giao diện.").waitFor({ timeout: 3000 });
    await p.getByLabel("Số tin mỗi sáng").fill("3");
    await click("Lưu cài đặt");
    await p
      .getByText("Đã lưu cài đặt trên thiết bị này.")
      .waitFor({ timeout: 5000 });
    await p.reload({ waitUntil: "domcontentloaded" });
    await greeting.waitFor({ timeout: 5000 });
    await sticker.waitFor();
    await p.locator('.snowfall-page[data-intensity="heavy"]').waitFor();
    await p
      .locator(".snowfall-page span")
      .first()
      .evaluate((flake) => {
        if (flake.getBoundingClientRect().width <= 4)
          throw Error("Large snow was not restored");
      });
    assert.equal(
      await p.locator("html").getAttribute("data-theme"),
      "christmas",
    );
    await p.getByText("3 tin nổi bật").waitFor({ timeout: 10000 });
    assert.equal(await p.locator("article").count(), 3);
    await click("Võ thuật");
    assert.equal(
      await p
        .getByRole("button", { name: "Theo dõi Hồ Tuấn An", exact: true })
        .getAttribute("aria-pressed"),
      "true",
    );
    await click("Theo dõi Hồ Tuấn An");
    await p
      .getByText("Chọn võ sĩ để xem tin gần nhất và lịch đấu của họ.")
      .waitFor({ timeout: 3000 });
    await click("Hôm nay");
    await click("Ghi nhận buổi tập");
    await click("Đã tập hôm nay");
    await click("Ghi nhận buổi tập");
    await click("Nhật ký");
    await p.getByText("Đã đánh dấu", { exact: true }).waitFor();
    await p.getByLabel("Số ngày tập mỗi tuần").selectOption("4");
    await click("Ghi buổi tập");
    const first = p.getByRole("group", { name: "Bài 1", exact: true });
    await first.getByLabel("Tên bài").fill("Bao cát");
    await first.getByLabel("Số hiệp").fill("4");
    await first.getByLabel("Thời gian mỗi hiệp").fill("3:00");
    await click("Thêm bài tập");
    const second = p.getByRole("group", { name: "Bài 2", exact: true });
    await second.getByLabel("Loại bài").selectOption("cardio");
    await second.getByLabel("Tên bài").fill("Chạy");
    await second.getByLabel("Thời lượng (phút)").fill("20");
    await second.getByLabel("Quãng đường (km, tuỳ chọn)").fill("2.5");
    await click("Thêm bài tập");
    const third = p.getByRole("group", { name: "Bài 3", exact: true });
    await third.getByLabel("Loại bài").selectOption("strength");
    await third.getByLabel("Tên bài").fill("Squat");
    await third.getByLabel("Số hiệp").fill("3");
    await third.getByLabel("Số lần mỗi hiệp").fill("10");
    await third.getByLabel("Mức tạ (kg, tuỳ chọn)").fill("20");
    await fits();
    await click("Lưu buổi tập");
    await p.locator("summary").filter({ hasText: "Bao cát" }).click();
    await p.getByText("Thể lực · 3 hiệp × 10 lần · 20 kg").waitFor();
    await click("Sửa buổi tập");
    await p.getByLabel("Ghi chú (tuỳ chọn)").fill("Đã sửa ghi chú");
    await click("Lưu buổi tập");
    await p.getByText("Đã sửa ghi chú").waitFor();

    await click("Ghi buổi tập");
    await first.getByLabel("Loại bài").selectOption("cardio");
    await first.getByLabel("Tên bài").fill("Đi bộ");
    await first.getByLabel("Thời lượng (phút)").fill("15");
    await click("Lưu buổi tập");
    assert.equal(await p.locator(".workout-entry").count(), 2);
    assert.equal(await p.locator(".training-count strong").innerText(), "1/4");
    await p.locator("summary").filter({ hasText: "Đi bộ" }).click();
    await p
      .locator(".workout-entry")
      .filter({ hasText: "Đi bộ" })
      .getByRole("button", { name: "Xóa buổi tập", exact: true })
      .click();
    await click("Xác nhận xóa");

    await p.reload({ waitUntil: "domcontentloaded" });
    await click("Luyện tập");
    assert.equal(await p.locator(".workout-entry").count(), 1);
    assert.equal(await p.locator(".training-count strong").innerText(), "1/4");
    await p.locator("summary").filter({ hasText: "Bao cát" }).click();
    await p.getByText("Đã sửa ghi chú").waitFor();
    await fits();
    await click("Nhạc");
    await fits();
    await click("Yêu thích Quiet Night");
    await click("Yêu thích");
    await p.locator(".track button").first().click();
    await p.getByText("Đang phát", { exact: true }).waitFor({ timeout: 5000 });
    await p.getByLabel("Vị trí phát").fill("35");
    await click("Tạm dừng");
    await click("Lofi");
    await p.locator(".track button").first().click();
    await click("Bài tiếp");
    await p
      .locator(".deck h2")
      .getByText("Quiet Night")
      .waitFor({ timeout: 3000 });
    await click("Ngẫu nhiên");
    await click("Lặp danh sách");
    await click("Hôm nay");
    await p.locator(".mini").waitFor();
    await fits();
    await p.reload();
    await click("Nhạc");
    await click("Yêu thích");
    assert.equal(await p.locator(".track").count(), 1);
    assert.equal(
      await p.getByRole("button", { name: "Tạm dừng", exact: true }).count(),
      0,
    );
    await click("Tài khoản");
    await click("Xóa tên");
    assert.equal(await p.getByLabel("Tên hiển thị").inputValue(), "");
    await click("Đã lưu");
    assert.equal(await p.locator("article").count(), 1);
    await fits();
    await p.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem("saved"));
      saved[0].title =
        "Tin c&utilde; về ng&#432;&#7901;i d&ugrave;ng &lt;b&gt;";
      localStorage.setItem("saved", JSON.stringify(saved));
    });
    await p.reload();
    await click("Đã lưu");
    assert.equal(
      await p.locator("article h3").innerText(),
      "Tin cũ về người dùng <b>",
    );
    assert.equal(await p.locator("article h3 b").count(), 0);
    assert.deepEqual(errors, []);
    console.log(width, "OK");
    await p.close();
  }
} finally {
  await browser.close();
}
