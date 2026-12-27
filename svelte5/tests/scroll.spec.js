import { test, expect } from "@playwright/test";
for (const axis of ["y", "x"]) {
  test("anchor and buffer " + axis, async ({ page }) => {
    await page.goto("/");
    if (axis === "x") await page.getByText("↔ 横").click();
    const rows = page.locator("li"),
      ul = page.locator("ul");
    await expect(rows).toHaveCount(24);
    const origin = page.getByText("#0000", { exact: true });
    const pos = async () => (await origin.boundingBox())[axis];
    const before = await origin.evaluate((item, axis) => {
      item.closest("ul").scrollTo(0, 0);
      return item.getBoundingClientRect()[axis];
    }, axis);
    await expect(rows).toHaveCount(36);
    expect(Math.abs((await pos()) - before)).toBeLessThan(1);
    for (const target of ["#0023", "#0035", "#0047"]) {
      await ul.evaluate((e) => e.scrollTo(e.scrollWidth, e.scrollHeight));
      await expect(rows.last()).toContainText(target);
      await expect(rows).toHaveCount(48);
    }
    await ul.evaluate((e) => e.scrollTo(0, 0));
    await expect(rows.first()).toContainText("#-12");
    await expect(rows).toHaveCount(48);
  });
}
test("retry", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("li")).toHaveCount(24);
  await page.getByText("次の読み込み失敗を試す").click();
  await page.locator("ul").evaluate((e) => (e.scrollTop = e.scrollHeight));
  await page.getByText("再試行").click();
  await expect(page.locator("li")).toHaveCount(36);
});
for (const axis of ["y", "x"]) {
  test("prefetch before edge " + axis, async ({ page }) => {
    await page.goto("/");
    if (axis === "x") await page.getByText("↔ 横").click();
    await expect(page.locator("footer b").last()).toHaveText("4");
    await page.waitForTimeout(310);
    await expect(page.locator("li")).toHaveCount(24);
    const result = await page.locator("ul").evaluate(async (e, x) => {
      const size = x ? e.clientWidth : e.clientHeight;
      if (x) e.scrollLeft = e.scrollWidth - 1.5 * size;
      else e.scrollTop = e.scrollHeight - 1.5 * size;
      const start = performance.now();
      const gap = x
        ? e.scrollWidth - e.scrollLeft - size
        : e.scrollHeight - e.scrollTop - size;
      while (e.children.length === 24 && performance.now() - start < 400)
        await new Promise(requestAnimationFrame);
      return {
        gap,
        elapsed: performance.now() - start,
        rows: e.children.length,
      };
    }, axis === "x");
    console.log(axis, result);
    expect(result.gap).toBeGreaterThan(0);
    expect(result.rows).toBe(36);
    expect(result.elapsed).toBeLessThan(220);
    await expect(page.locator("footer b").last()).toHaveText("5");
  });
}
