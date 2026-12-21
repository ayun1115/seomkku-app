import { expect, test } from "@playwright/test";

test("홈 화면이 열린다", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "섬꾸" })).toBeVisible();
});

test("로그인 화면: 잘못된 이메일이면 안내가 나온다", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("이메일").fill("abc");
  await page.getByRole("button", { name: "로그인 링크 받기" }).click();
  // Next.js 자체 안내(route announcer)도 alert 역할이라, 우리 문구가 든 것만 찾는다
  await expect(page.getByRole("alert").filter({ hasText: "이메일 주소" })).toBeVisible();
});

test("로그인 화면: 버튼이 44px 이상", async ({ page }) => {
  await page.goto("/login");
  const box = await page.getByRole("button", { name: "로그인 링크 받기" }).boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);
});
