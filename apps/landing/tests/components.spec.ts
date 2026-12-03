import { expect, test } from "@playwright/test";

test("L13-TC02: CTA compartido tiene superficie operable y nombre accesible", async ({
  page,
}) => {
  await page.goto("/");
  const cta = page
    .locator(".hero")
    .getByRole("link", { name: "Cómo funciona", exact: true });
  const box = await cta.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(48);
  await cta.focus();
  await expect(cta).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#como-funciona$/);
});
