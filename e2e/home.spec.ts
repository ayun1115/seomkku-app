import { expect, test } from "@playwright/test";

// Next.js 자체 안내(route announcer)도 alert 역할이라, 우리 문구가 든 것만 찾는다
const alertWith = (page: import("@playwright/test").Page, text: string) =>
  page.getByRole("alert").filter({ hasText: text });

test("홈 화면이 열린다", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "섬꾸" })).toBeVisible();
});

test("로그인: 잘못된 이메일이면 안내가 나온다", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("이메일").fill("abc");
  await page.getByLabel("비밀번호").fill("abcd1234");
  await page.getByRole("button", { name: "로그인", exact: true }).last().click();
  await expect(alertWith(page, "이메일 주소")).toBeVisible();
});

test("회원가입: 비밀번호 규칙과 확인 칸을 검사한다", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("tab", { name: "회원가입" }).click();
  await page.getByLabel("이메일").fill("test@example.com");
  await page.getByLabel("비밀번호", { exact: true }).fill("abc");
  await page.getByRole("button", { name: "가입하기" }).click();
  await expect(alertWith(page, "8자 이상")).toBeVisible();

  await page.getByLabel("비밀번호", { exact: true }).fill("abcd1234");
  await page.getByLabel("비밀번호 확인").fill("abcd9999");
  await page.getByRole("button", { name: "가입하기" }).click();
  await expect(alertWith(page, "서로 달라요")).toBeVisible();
});

test("메일 링크 로그인 화면으로 바꿀 수 있다", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "비밀번호 없이 메일 링크로 로그인" }).click();
  await expect(page.getByRole("button", { name: "로그인 링크 받기" })).toBeVisible();
  const box = await page.getByRole("button", { name: "로그인 링크 받기" }).boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);
});

test("기억 남기기는 로그인 전이면 로그인 화면으로 보낸다", async ({ page }) => {
  await page.goto("/record");
  await expect(page).toHaveURL(/\/login/);
});

test("비밀번호 설정/재설정 메일 화면으로 바꿀 수 있다", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "비밀번호 설정/재설정" }).click();
  await expect(page.getByRole("button", { name: "설정 메일 받기" })).toBeVisible();
  await page.getByLabel("이메일").fill("abc");
  await page.getByRole("button", { name: "설정 메일 받기" }).click();
  await expect(alertWith(page, "이메일 주소")).toBeVisible();
});

test("비밀번호 설정 화면은 로그인 전이면 로그인 화면으로 보낸다", async ({ page }) => {
  await page.goto("/reset-password");
  await expect(page).toHaveURL(/\/login/);
});
