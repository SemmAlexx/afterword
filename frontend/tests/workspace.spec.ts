import { test, expect, Page, APIRequestContext } from "@playwright/test";
import { mkdirSync, copyFileSync, writeFileSync } from "node:fs";
const origin = "http://127.0.0.1:8821",
  password = process.env.CASELANE_DEMO_PASSWORD!;
if (!password) throw Error("Run setup before testing.");
async function login(page: Page, key = "morgan", tenant = "northstar") {
  await page.goto(origin);
  await page
    .getByLabel("Email", { exact: true })
    .fill(key + "@" + tenant + ".example.invalid");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Open workspace" }).click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeAttached();
  await expect(page.locator(".live-status")).toHaveText("Live connected");
}
async function session(request: APIRequestContext) {
  return (await request.get("/api/session")).json();
}
async function post(request: APIRequestContext, path: string, data: unknown) {
  const s = await session(request);
  return request.post(path, { headers: { "X-CSRF-Token": s.csrf }, data });
}
async function apiLogin(
  request: APIRequestContext,
  key = "morgan",
  tenant = "northstar",
) {
  const r = await post(request, "/api/login", {
    email: key + "@" + tenant + ".example.invalid",
    password,
  });
  expect(r.status()).toBe(200);
}
async function newTicket(request: APIRequestContext, subject: string) {
  const r = await post(request, "/api/cases", {
    subject,
    body: "Synthetic request for the independent browser scenario.",
    priority: "high",
  });
  expect(r.status()).toBe(201);
  return r.json();
}
async function cases(request: APIRequestContext) {
  return (await request.get("/api/cases")).json();
}
async function detail(request: APIRequestContext, id: string) {
  return (await request.get("/api/cases/" + id)).json();
}
test("two real browsers: customer opens, agent receives live, private note stays private, public response arrives", async ({
  browser,
}) => {
  mkdirSync("docs", { recursive: true });
  mkdirSync(".artifacts/videos", { recursive: true });
  const agent = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    recordVideo: {
      dir: ".artifacts/videos",
      size: { width: 1440, height: 1000 },
    },
  });
  const customer = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  const p = await agent.newPage(),
    c = await customer.newPage();
  const pageErrors: string[] = [];
  p.on("pageerror", (e) => pageErrors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") pageErrors.push(m.text());
  });
  c.on("pageerror", (e) => pageErrors.push(e.message));
  c.on("console", (m) => {
    if (m.type() === "error") pageErrors.push(m.text());
  });
  let agentHints = 0,
    customerHints = 0,
    agentWebSockets = 0;
  p.on("websocket", (s) => {
    if (s.url().includes("/live")) {
      agentWebSockets++;
      s.on("framereceived", (e) => {
        if (String(e.payload).includes("DeskChanged")) agentHints++;
      });
    }
  });
  c.on("websocket", (s) =>
    s.on("framereceived", (e) => {
      if (String(e.payload).includes("DeskChanged")) customerHints++;
    }),
  );
  await login(p);
  await expect(p.locator(".app-shell")).toHaveCSS("display", "flex");
  await p.waitForTimeout(1800);
  await login(c, "avery");
  await c.getByRole("button", { name: "New request" }).click();
  await c
    .getByLabel("Request subject")
    .fill("Monthly export includes an unexpected column");
  await c.getByLabel("Request priority").selectOption("high");
  await c
    .getByLabel("Request description")
    .fill(
      "This synthetic monthly export contains an extra workspace column. Please review the expected format.",
    );
  await c.getByRole("button", { name: "Create request" }).click();
  await expect(
    c.getByRole("heading", {
      name: "Monthly export includes an unexpected column",
      level: 2,
    }),
  ).toBeVisible();
  await expect(
    p
      .locator(".case-item")
      .filter({ hasText: "Monthly export includes an unexpected column" }),
  ).toBeVisible();
  expect(agentHints).toBeGreaterThan(0);
  expect(agentWebSockets).toBe(1);
  await p
    .locator(".case-item")
    .filter({ hasText: "Monthly export includes an unexpected column" })
    .click();
  await p.waitForTimeout(2300);
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.screenshot({ path: "docs/agent-workspace.png", fullPage: true });
  const initialCustomer = customerHints;
  await p.getByRole("button", { name: "Internal note", exact: false }).click();
  await p
    .getByLabel("Message", { exact: true })
    .fill("Synthetic internal context: compare the schema before answering.");
  await p
    .getByRole("button", { name: "Add internal note", exact: false })
    .click();
  await expect(p.locator(".message.internal")).toContainText(
    "Synthetic internal context",
  );
  await p.waitForTimeout(1500);
  expect(customerHints).toBe(initialCustomer);
  const own = (await cases(customer.request)).items.find(
    (x: any) => x.subject === "Monthly export includes an unexpected column",
  );
  const privateEvidence = await (
    await customer.request.get("/api/cases/" + own.id + "/evidence")
  ).text();
  expect(privateEvidence).not.toContain("Synthetic internal context");
  expect(privateEvidence).not.toContain("internal_note");
  await p.getByRole("button", { name: "Public reply", exact: true }).click();
  await p
    .getByLabel("Message", { exact: true })
    .fill(
      "We checked the synthetic export. The extra column can be excluded; the original data is unchanged.",
    );
  await p.waitForTimeout(2000);
  await p.getByRole("button", { name: "Send reply", exact: false }).click();
  await expect(p.locator(".case-properties")).toContainText(
    "Response target met",
  );
  await p.getByLabel("Assigned agent").selectOption({ label: "Morgan Lee" });
  await p.getByRole("button", { name: "Save case details" }).click();
  await p.waitForTimeout(2500);
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.screenshot({ path: "docs/conversation.png", fullPage: true });
  await p.screenshot({ path: "docs/preview.png" });
  await p.setViewportSize({ width: 390, height: 1000 });
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.screenshot({ path: "docs/mobile.png", fullPage: true });
  await p.setViewportSize({ width: 1440, height: 1000 });
  await expect(c.getByRole("button", { name: "Refresh case" })).toBeVisible();
  await c.getByRole("button", { name: "Refresh case" }).click();
  await expect(c.locator(".message")).toHaveCount(2);
  await expect(c.locator(".message")).toContainText([
    "This synthetic monthly export",
    "We checked the synthetic export",
  ]);
  await expect(c.locator(".message.internal")).toHaveCount(0);
  expect(customerHints).toBeGreaterThan(initialCustomer);
  await c.evaluate(() => window.scrollTo(0, 0));
  await c.screenshot({ path: "docs/customer-portal.png", fullPage: true });
  await p.getByLabel("Case status").selectOption("resolved");
  await p.getByRole("button", { name: "Save case details" }).click();
  await expect(p.locator(".detail-ref .status")).toHaveText("Resolved");
  await p.waitForTimeout(2500);
  expect(pageErrors).toEqual([]);
  const video = p.video();
  await agent.close();
  await customer.close();
  copyFileSync(await video!.path(), "docs/demo.webm");
  writeFileSync(
    "docs/live-evidence.json",
    JSON.stringify(
      {
        scope:
          "Actual local ASP.NET Core SignalR and PostgreSQL with two synthetic signed-in browser contexts",
        agentWebSockets,
        agentRefreshHints: agentHints,
        customerRefreshHints: customerHints,
        customerNotNotifiedOfInternalNote: true,
        customerEvidenceExcludedInternalNote: true,
        visibleCustomerMessagesAfterAgentReply: 2,
        finalStatus: "resolved",
        pageErrors,
      },
      null,
      2,
    ) + "\n",
  );
});
test("customer can reopen their resolved case with a public reply", async ({
  request,
  playwright,
}) => {
  await apiLogin(request, "avery");
  const t = (await newTicket(request, "Reopen a resolved synthetic case"))
    .ticket;
  const agent = await playwright.request.newContext({ baseURL: origin });
  try {
    await apiLogin(agent);
    expect(
      (
        await post(agent, "/api/cases/" + t.id + "/reply", {
          version: 1,
          body: "A public first response.",
          internal: false,
        })
      ).status(),
    ).toBe(200);
    expect(
      (
        await post(agent, "/api/cases/" + t.id + "/triage", {
          version: 2,
          status: "resolved",
          agentId: null,
        })
      ).status(),
    ).toBe(200);
    const current = await detail(request, t.id);
    const r = await post(request, "/api/cases/" + t.id + "/reply", {
      version: current.ticket.version,
      body: "A synthetic follow-up needs review.",
      internal: false,
    });
    expect(r.status()).toBe(200);
    expect((await r.json()).ticket.status).toBe("open");
  } finally {
    await agent.dispose();
  }
});
test("customer cannot read another customer or workspace by guessing an ID", async ({
  playwright,
}) => {
  const a = await playwright.request.newContext({ baseURL: origin }),
    d = await playwright.request.newContext({ baseURL: origin }),
    b = await playwright.request.newContext({ baseURL: origin });
  try {
    await apiLogin(a, "avery");
    await apiLogin(d, "drew");
    await apiLogin(b, "blair", "seabrook");
    const id = (await cases(a)).items[0].id;
    expect((await d.get("/api/cases/" + id)).status()).toBe(404);
    expect((await b.get("/api/cases/" + id + "/evidence")).status()).toBe(404);
  } finally {
    await a.dispose();
    await d.dispose();
    await b.dispose();
  }
});
test("agent cannot read another workspace", async ({ playwright }) => {
  const a = await playwright.request.newContext({ baseURL: origin }),
    b = await playwright.request.newContext({ baseURL: origin });
  try {
    await apiLogin(a);
    await apiLogin(b, "rowan", "seabrook");
    const id = (await cases(b)).items[0].id;
    expect((await a.get("/api/cases/" + id)).status()).toBe(404);
  } finally {
    await a.dispose();
    await b.dispose();
  }
});
test("forged tenant field cannot move a customer request to another workspace", async ({
  playwright,
}) => {
  const a = await playwright.request.newContext({ baseURL: origin }),
    b = await playwright.request.newContext({ baseURL: origin });
  try {
    await apiLogin(a, "avery");
    await apiLogin(b, "rowan", "seabrook");
    const r = await post(a, "/api/cases", {
      subject: "Forged workspace is ignored",
      body: "A synthetic access-control test.",
      priority: "normal",
      tenant: "seabrook",
      customerId: "forged",
    });
    expect(r.status()).toBe(201);
    const id = (await r.json()).ticket.id;
    expect((await b.get("/api/cases/" + id)).status()).toBe(404);
  } finally {
    await a.dispose();
    await b.dispose();
  }
});
test("customer cannot add internal notes or change case state", async ({
  request,
}) => {
  await apiLogin(request, "avery");
  const t = (await cases(request)).items[0];
  for (const [suffix, data] of [
    [
      "reply",
      { version: t.version, body: "Attempt internal note", internal: true },
    ],
    ["triage", { version: t.version, status: "resolved", agentId: null }],
  ])
    expect(
      (await post(request, "/api/cases/" + t.id + "/" + suffix, data)).status(),
    ).toBe(403);
});
test("two HTTP writers with the same version get one success and one conflict", async ({
  playwright,
}) => {
  const a = await playwright.request.newContext({ baseURL: origin }),
    b = await playwright.request.newContext({ baseURL: origin }),
    c = await playwright.request.newContext({ baseURL: origin });
  try {
    await apiLogin(a);
    await apiLogin(b, "casey");
    await apiLogin(c, "drew");
    const t = (await newTicket(c, "Concurrent API update sample")).ticket;
    const rs = await Promise.all([
      post(a, "/api/cases/" + t.id + "/reply", {
        version: t.version,
        body: "First concurrent response",
        internal: false,
      }),
      post(b, "/api/cases/" + t.id + "/reply", {
        version: t.version,
        body: "Second concurrent response",
        internal: false,
      }),
    ]);
    expect(rs.map((x) => x.status()).sort()).toEqual([200, 409]);
    const result = await detail(c, t.id);
    expect(result.messages).toHaveLength(2);
    expect(result.ticket.version).toBe(2);
  } finally {
    await a.dispose();
    await b.dispose();
    await c.dispose();
  }
});
test("stale browser keeps its draft and asks for refresh", async ({
  page,
  playwright,
}) => {
  const agent = await playwright.request.newContext({ baseURL: origin }),
    customer = await playwright.request.newContext({ baseURL: origin });
  try {
    await apiLogin(customer, "drew");
    const t = (await newTicket(customer, "Retain the unsent browser draft"))
      .ticket;
    await login(page);
    await page.locator(".case-item").filter({ hasText: t.subject }).click();
    await page
      .getByLabel("Message", { exact: true })
      .fill("My unsent draft must remain.");
    await apiLogin(agent, "casey");
    expect(
      (
        await post(agent, "/api/cases/" + t.id + "/reply", {
          version: t.version,
          body: "A newer independent response",
          internal: false,
        })
      ).status(),
    ).toBe(200);
    await expect(
      page.getByRole("button", { name: "Refresh case" }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Send reply", exact: false })
      .click();
    await expect(page.getByRole("alert")).toContainText("Refresh");
    await expect(page.getByLabel("Message", { exact: true })).toHaveValue(
      "My unsent draft must remain.",
    );
    await page.getByRole("button", { name: "Refresh case" }).click();
    await expect(page.getByLabel("Message", { exact: true })).toHaveValue(
      "My unsent draft must remain.",
    );
  } finally {
    await agent.dispose();
    await customer.dispose();
  }
});
test("missing CSRF and foreign Origin are refused", async ({ request }) => {
  await apiLogin(request, "avery");
  expect(
    (
      await request.post("/api/cases", {
        data: {
          subject: "A forged request",
          body: "Synthetic data",
          priority: "normal",
        },
      })
    ).status(),
  ).toBe(403);
  const s = await session(request);
  expect(
    (
      await request.post("/api/cases", {
        headers: { "X-CSRF-Token": s.csrf, Origin: "https://example.invalid" },
        data: {},
      })
    ).status(),
  ).toBe(403);
});
test("sign-out revokes an already-issued cookie on a separate HTTP client", async ({
  playwright,
}) => {
  const a = await playwright.request.newContext({ baseURL: origin });
  await apiLogin(a);
  const snapshot = await a.storageState();
  const copy = await playwright.request.newContext({
    baseURL: origin,
    storageState: snapshot,
  });
  try {
    expect((await post(a, "/api/logout", {})).status()).toBe(200);
    expect((await copy.get("/api/cases")).status()).toBe(401);
  } finally {
    await a.dispose();
    await copy.dispose();
  }
});
test("unauthenticated API and SignalR negotiation require sign-in", async ({
  request,
}) => {
  expect((await request.get("/api/cases")).status()).toBe(401);
  expect(
    (await request.post("/live/negotiate?negotiateVersion=1")).status(),
  ).toBe(401);
});
test("unknown status, invalid source text and premature resolution are refused", async ({
  request,
  playwright,
}) => {
  await apiLogin(request, "drew");
  expect(
    (
      await post(request, "/api/cases", {
        subject: "x",
        body: "Valid synthetic body",
        priority: "normal",
      })
    ).status(),
  ).toBe(422);
  const t = (await newTicket(request, "Cannot resolve without public response"))
    .ticket;
  const agent = await playwright.request.newContext({ baseURL: origin });
  try {
    await apiLogin(agent);
    expect(
      (
        await post(agent, "/api/cases/" + t.id + "/triage", {
          version: 1,
          status: "resolved",
          agentId: null,
        })
      ).status(),
    ).toBe(422);
    expect((await agent.get("/api/cases?status=unknown")).status()).toBe(422);
  } finally {
    await agent.dispose();
  }
});
test("OpenAPI is actually generated and documents protected case routes", async ({
  request,
}) => {
  await apiLogin(request);
  const r = await request.get("/api/openapi/v1.json");
  expect(r.status()).toBe(200);
  const api = await r.json();
  expect(api.openapi).toMatch(/^3\./);
  expect(api.paths["/api/cases/{id}/reply"].post).toBeTruthy();
  expect(api.paths["/api/cases/{id}/evidence"].get).toBeTruthy();
});
test("role-filtered evidence downloads through the actual browser", async ({
  page,
}) => {
  await login(page, "avery");
  await page.locator(".case-item").first().click();
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Export evidence" }).click();
  const d = await download;
  expect(d.suggestedFilename()).toBe("caselane-evidence.json");
  await d.saveAs(".artifacts/downloaded-evidence.json");
});
test("source message markup is rendered as text", async ({ page, request }) => {
  await apiLogin(request, "avery");
  const t = (await newTicket(request, "Escaped text message sample")).ticket;
  await post(request, "/api/cases/" + t.id + "/reply", {
    version: 1,
    body: "<img src=x onerror=alert(1)>",
    internal: false,
  });
  await login(page);
  await page.locator(".case-item").filter({ hasText: t.subject }).click();
  await expect(page.locator(".message")).toContainText([
    "Synthetic request",
    "<img src=x onerror=alert(1)>",
  ]);
  await expect(page.locator(".message img")).toHaveCount(0);
});
test("search and status filters query the real case queue", async ({
  page,
}) => {
  await login(page);
  await page.getByLabel("Search cases").fill("Escaped text message sample");
  await expect(page.locator(".case-item")).toHaveCount(1);
  await page.getByLabel("Filter status").selectOption("resolved");
  await expect(page.locator(".case-item")).toHaveCount(0);
  await expect(page.getByText("No cases in this view.")).toBeVisible();
});
for (const width of [1440, 768, 390, 320])
  test(
    "login, queue, conversation and guide fit " + width + "px",
    async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto("/");
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      ).toBeTruthy();
      await login(page);
      for (const action of ["queue", "detail", "guide"]) {
        if (action === "detail")
          await page.locator(".case-item").first().click();
        if (action === "guide")
          await page.getByRole("button", { name: "Reference guide" }).click();
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
        ).toBeTruthy();
      }
    },
  );

test("live audience excludes other customers, other workspaces and a revoked open socket", async ({
  browser,
  playwright,
}) => {
  const contexts = await Promise.all([
    browser.newContext(),
    browser.newContext(),
    browser.newContext(),
  ]);
  const pages = await Promise.all(contexts.map((c) => c.newPage()));
  const hints = [0, 0, 0];
  pages.forEach((p, i) =>
    p.on("websocket", (s) =>
      s.on("framereceived", (e) => {
        if (String(e.payload).includes("DeskChanged")) hints[i]++;
      }),
    ),
  );
  const customer = await playwright.request.newContext({ baseURL: origin });
  try {
    await login(pages[0]);
    await login(pages[1], "drew");
    await login(pages[2], "rowan", "seabrook");
    await apiLogin(customer, "avery");
    await newTicket(customer, "Live audience isolation before sign-out");
    await expect.poll(() => hints[0]).toBeGreaterThan(0);
    await pages[0].waitForTimeout(600);
    expect(hints[1]).toBe(0);
    expect(hints[2]).toBe(0);
    const before = hints[0];
    expect((await post(contexts[0].request, "/api/logout", {})).status()).toBe(
      200,
    );
    await newTicket(customer, "Live audience isolation after sign-out");
    await pages[0].waitForTimeout(600);
    expect(hints[0]).toBe(before);
    expect(hints[1]).toBe(0);
    expect(hints[2]).toBe(0);
    expect((await contexts[0].request.get("/api/cases")).status()).toBe(401);
    writeFileSync(
      "docs/audience-evidence.json",
      JSON.stringify(
        {
          scope:
            "Three actual authenticated browser SignalR connections plus an independent customer API client",
          eligibleAgentNotified: true,
          otherCustomerHints: hints[1],
          otherWorkspaceHints: hints[2],
          revokedSessionReceivedFurtherHints: false,
          revokedSessionHttpStatus: 401,
        },
        null,
        2,
      ) + "\n",
    );
  } finally {
    await customer.dispose();
    for (const c of contexts) await c.close();
  }
});
