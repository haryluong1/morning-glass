import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = process.env.MORNING_TEST_URL;
if (!base || new URL(base).hostname !== "127.0.0.1")
  throw Error("Requires isolated loopback test server");
const browser = await chromium.launch({ channel: "chrome" });
try {
  const [a, b] = await Promise.all([
    (await browser.newContext()).newPage(),
    browser.newPage(),
  ]);
  const click = (page, name) =>
    page
      .getByRole("button", { name, exact: true })
      .first()
      .click({ timeout: 4000 });
  const synced = (page) =>
    page.waitForFunction(
      () => !Object.keys(localStorage).some((k) => k.startsWith("mg:pending:")),
      null,
      { timeout: 5000 },
    );
  await a.goto(base, { waitUntil: "domcontentloaded" });
  await click(a, "Lưu tin");
  await click(a, "Ghi nhận buổi tập");
  await click(a, "Luyện tập");
  await click(a, "Ghi buổi tập");
  let exercise = a.getByRole("group", { name: "Bài 1", exact: true });
  await exercise.getByLabel("Tên bài").fill("Bao cát buổi sáng");
  await exercise.getByLabel("Số hiệp").fill("4");
  await exercise.getByLabel("Thời gian mỗi hiệp").fill("3:00");
  await click(a, "Lưu buổi tập");
  await click(a, "Nhạc");
  await click(a, "Yêu thích Sigh");
  const sessions = process.env.TEST_SESSIONS.split(",");
  for (const p of [a, b]) {
    await p.context().addCookies([
      {
        name: "mg_session",
        value: sessions.shift(),
        url: base,
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
    await p.goto(base, {
      waitUntil: "domcontentloaded",
    });
    if (p === a) await click(p, "Nhập vào tài khoản");
    await click(p, "Tài khoản");
    await p
      .getByText("1 tin đã lưu · 1 ngày tập · 1 bài yêu thích")
      .waitFor({ timeout: 5000 });
    await click(p, "Luyện tập");
    await p
      .locator("summary")
      .filter({ hasText: "Bao cát buổi sáng" })
      .waitFor({ timeout: 5000 });
  }
  await click(b, "Ghi buổi tập");
  exercise = b.getByRole("group", { name: "Bài 1", exact: true });
  await exercise.getByLabel("Loại bài").selectOption("cardio");
  await exercise.getByLabel("Tên bài").fill("Cardio trên máy khác");
  await exercise.getByLabel("Thời lượng (phút)").fill("12");
  await click(b, "Lưu buổi tập");
  await b.getByLabel("Số ngày tập mỗi tuần").selectOption("5");
  await synced(b);
  await click(a, "Tài khoản");
  await click(a, "Đồng bộ ngay");
  await a.getByText(/Đã đồng bộ lúc/).waitFor({ timeout: 5000 });
  await click(a, "Luyện tập");
  await a
    .locator("summary")
    .filter({ hasText: "Cardio trên máy khác" })
    .waitFor({ timeout: 5000 });
  assert.equal(await a.locator(".training-count strong").innerText(), "1/5");
  await click(a, "Tài khoản");
  await a.getByLabel("Số tin mỗi sáng").fill("7");
  await a.getByLabel("Giờ nhận mỗi ngày").fill("07:42");
  await click(a, "Lưu cài đặt");
  await synced(a);
  await click(b, "Tài khoản");
  await click(b, "Đồng bộ ngay");
  await b.waitForFunction(
    () => document.querySelector("[type=number]").value === "7",
    null,
    { timeout: 5000 },
  );
  assert.equal(await b.getByLabel("Giờ nhận mỗi ngày").inputValue(), "06:00");
  await click(b, "Nhạc");
  await b.context().setOffline(true);
  await click(b, "Yêu thích Quiet Night");
  await b.waitForTimeout(250);
  await b.context().setOffline(false);
  await synced(b);
  await click(a, "Đồng bộ ngay");
  await a
    .getByText("1 tin đã lưu · 1 ngày tập · 2 bài yêu thích")
    .waitFor({ timeout: 5000 });
  const otherTab = await a.context().newPage();
  await otherTab.goto(base, { waitUntil: "domcontentloaded" });
  await click(otherTab, "Tài khoản");
  await otherTab.getByText("test@example.org").waitFor({ timeout: 5000 });
  await click(a, "Đăng xuất");
  await otherTab.waitForFunction(
    () => !document.body.textContent.includes("test@example.org"),
    null,
    { timeout: 5000 },
  );
  await click(otherTab, "Tài khoản");
  await otherTab.getByText("Chế độ khách").waitFor({ timeout: 5000 });
  await click(a, "Tài khoản");
  await a.getByText("Chế độ khách").waitFor({ timeout: 5000 });
  await click(a, "Luyện tập");
  assert.equal(await a.locator("summary").count(), 1);
  await a.locator("summary").filter({ hasText: "Bao cát buổi sáng" }).waitFor();
  await click(a, "Nhạc");
  await click(a, "Yêu thích");
  assert.equal(await a.locator(".track").count(), 1);
  console.log("Import, sync, offline retry, logout and guest isolation OK");
} finally {
  await browser.close();
}
