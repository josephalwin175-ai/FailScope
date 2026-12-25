import { test, expect } from "@playwright/test";

test("shows all unavailable required dependencies", async ({ page }) => {
  const button = (name) => page.getByRole("button", { name, exact: true });
  const node = (id) => page.locator('.react-flow__node[data-id="' + id + '"]');
  await page.goto("/");
  await expect(node("db")).toBeVisible();
  await node("db").click();
  await button("Simulate failure").click();
  await node("orders").click();

  await expect(
    page.getByText(
      "Unavailable required dependencies: Auth service, Payments",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.getByText(
      "Required dependency offline · Order service → Auth service → MongoDB",
      { exact: true },
    ),
  ).toBeVisible();
  if (process.env.CAPTURE)
    await page.screenshot({ path: ".local/dependency-check.png" });

  const list = page.getByText(/^Unavailable required dependencies/);
  await button("Reset failures").click();
  await node("orders").click();
  await expect(list).toHaveCount(0);

  const disable = async (id) => {
    await node(id).click();
    await button("Simulate failure").click();
  };
  await disable("mail");
  await node("orders").click();
  await expect(node("orders")).toContainText("Degraded");
  await expect(list).toHaveCount(0);

  await disable("pay");
  await node("orders").click();
  await expect(node("orders")).toContainText("Failed");
  await expect(list).toHaveCount(0);

  await disable("auth");
  await node("orders").click();
  await expect(list).toHaveText(
    "Unavailable required dependencies: Auth service, Payments",
  );
  await button("Simulate failure").click();
  await node("orders").click();
  await expect(node("orders")).toContainText("Switched off");
  await expect(list).toHaveCount(0);
});

test("model a risk, save, reopen, mitigate, compare and reset", async ({
  page,
  request,
}) => {
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const button = (name) => page.getByRole("button", { name, exact: true });
  const shot = async (name) => {
    if (process.env.CAPTURE)
      await page.screenshot({ path: "docs/" + name + ".png" });
  };
  const node = (id) => page.locator('.react-flow__node[data-id="' + id + '"]');
  await page.goto("/");
  await expect(node("web")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  await shot("editor");
  await button("Analyze").click();
  await expect(page.getByText(/MongoDB takes 5 of 6/)).toBeVisible();
  await button("Preview MongoDB").click();
  await expect(page.locator(".service.failed")).toHaveCount(4);
  await shot("outage");
  await button("Reset failures").click();
  await page
    .locator(
      '.react-flow__edge[data-id="orders:mail"] .react-flow__edge-interaction',
    )
    .click();
  await button("Required").click();
  await expect(button("Required")).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByText("If Email service goes offline, Order service fails too."),
  ).toBeVisible();
  await node("mail").click();
  await button("Simulate failure").click();
  await expect(page.locator(".service.failed")).toHaveCount(2);
  const created = page.waitForResponse(
    (r) => r.url().endsWith("/api/projects") && r.status() === 201,
  );
  await button("Save scenario").click();
  const doc = await (await created).json();
  try {
    await expect(page.getByText("Diagram and scenario saved")).toBeVisible();
    await button("New").click();
    await button("Untitled").click();
    await page
      .locator("dialog button")
      .filter({ hasText: "E-Commerce" })
      .first()
      .click();
    await expect(node("mail")).toBeVisible();
    await page
      .locator(
        '.react-flow__edge[data-id="orders:mail"] .react-flow__edge-interaction',
      )
      .click();
    await button("Optional").click();
    await node("mail").click();
    await button("Simulate failure").click();
    await expect(page.locator(".service.degraded")).toHaveCount(1);
    await expect(page.locator(".impact")).toContainText("1 of 6 offline");
    await expect(page.locator(".impact")).toContainText("16.7% impact");
    await expect(page.locator(".dial strong")).toHaveText("67%");
    await expect(node("orders")).toContainText("Degraded");
    const saved = page.waitForResponse((r) => r.url().endsWith("/simulate"));
    await button("Save scenario").click();
    await saved;
    await button("History").click();
    await expect(page.getByText(/-33.3 percentage points/)).toBeVisible();
    await expect(page.getByText(/required → optional/)).toBeVisible();
    await shot("comparison");
    await button("Close").click();
    await button("Reset failures").click();
    await expect(page.locator(".service.healthy")).toHaveCount(6);
    await expect(errors).toEqual([]);
  } finally {
    await request.delete("/api/projects/" + doc._id);
  }
});

test("add, drag, link, rename and remove services", async ({ page }) => {
  await page.goto("/");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("New");
  await click("API");
  await click("Database");
  await page.waitForTimeout(600);
  const nodes = page.locator(".react-flow__node");
  const api = nodes.filter({ hasText: "API" });
  const db = nodes.filter({ hasText: "Database" });
  const box = await db.boundingBox();
  await page.mouse.move(box.x + 60, box.y + 35);
  await page.mouse.down();
  await page.mouse.move(box.x + 180, box.y + 175, { steps: 15 });
  await page.mouse.up();
  await expect
    .poll(async () => (await db.boundingBox()).x)
    .toBeGreaterThan(box.x + 90);
  await api.locator(".source").dragTo(db.locator(".target"));
  await expect(page.locator(".react-flow__edge")).toHaveCount(1);
  await db.click();

  await click("Rename service");
  await page.getByLabel("Name", { exact: true }).fill("Ledger");
  await click("Apply name");
  await expect(page.getByText("Ledger").first()).toBeVisible();
  await click("Delete service");
  await expect(nodes).toHaveCount(1);
  await click("Undo");
  await expect(nodes).toHaveCount(2);
  await click("Redo");
  await expect(nodes).toHaveCount(1);
  await expect(page.locator(".react-flow__edge")).toHaveCount(0);
});
