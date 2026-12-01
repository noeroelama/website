import { expect, test } from "@playwright/test";

test("web home responds with security headers", async ({ request }) => {
  const response = await request.get("/");
  expect(response.status()).toBe(200);
  expect(response.headers()["x-content-type-options"]).toBe("nosniff");
  expect(response.headers()["x-powered-by"]).toBeUndefined();
  const html = await response.text();
  expect(html).not.toContain("Google data notice");
});

test("public pages are available without signing in", async ({ request }) => {
  for (const [path, title] of [
    ["/", "Asia Oseania"],
    ["/news", "Blog &amp; Article"],
    ["/map", "Map PPI Negara"],
    ["/events", "Events"],
    ["/gallery", "Our Gallery"],
    ["/about", "About us"],
    ["/terms", "Terms and Conditions"],
    ["/privacy", "Privacy Policy"],
  ] as const) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(200);
    expect(await response.text(), path).toContain(title);
  }
});

test("old /articles links go to /news; unknown articles show the 404 page", async ({ request }) => {
  const moved = await request.get("/articles", { maxRedirects: 0 });
  expect(moved.status()).toBe(308);
  expect(moved.headers()["location"]).toBe("/news");
  for (const path of ["/news/Not A Slug", "/events/Not A Slug", "/gallery/Not A Slug"]) {
    const html = await (await request.get(path)).text();
    expect(html, path).toContain("Page not found");
    expect(html, path).toContain('<meta name="robots" content="noindex"/>');
  }
});

test("newsletter: the field is on Home; links do nothing until a button is pressed", async ({
  request,
}) => {
  expect(await (await request.get("/")).text()).toContain('type="email"');
  const confirm = await (await request.get("/newsletter/confirm")).text();
  expect(confirm).toContain("This link is not valid.");
  const unsubscribe = await (await request.get("/newsletter/unsubscribe?t=abc")).text();
  expect(unsubscribe).toContain("Unsubscribe");
});

test("sign-in, sign-up and password-reset pages are available", async ({ request }) => {
  for (const [path, text] of [
    ["/login", "Sign in"],
    ["/signup", "Create account"],
    ["/forgot-password", "Reset your password"],
  ] as const) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    expect(html).toContain(text);
    expect(html).toContain('href="/privacy"');
    expect(html).toContain('href="/terms"');
    expect(html).not.toContain("Back to home");
    if (path !== "/forgot-password")
      for (const option of ["Continue with passkey", "Continue with Google", "Continue with email"])
        expect(html, path).toContain(option);
  }
});

test("the settings pages require a session", async ({ request }) => {
  const old = await request.get("/account/profile?next=/events", { maxRedirects: 0 });
  expect(old.headers()["location"]).toContain("/settings/profile?next=");
  for (const tab of ["account", "certificates"]) {
    const response = await request.get(`/settings/${tab}`, { maxRedirects: 0 });
    expect(response.status(), tab).toBe(307);
    expect(response.headers()["location"], tab).toContain("/login");
  }
});

test("English by default; the lang cookie switches to Indonesian", async ({ request }) => {
  expect(await (await request.get("/about")).text()).toContain('<html lang="en"');
  const response = await request.get("/about", { headers: { cookie: "lang=id" } });
  expect(await response.text()).toContain("Tentang kami");
});

test("unknown public form links show the 404 page", async ({ request }) => {
  for (const path of ["/f/unknownToken000000000000", "/f/not-a-token"]) {
    const html = await (await request.get(path)).text();
    expect(html, path).toContain("Page not found");
  }
});

test("document verification: the code page needs no sign-in and is never indexed", async ({
  request,
}) => {
  const response = await request.get("/verify");
  expect(response.status()).toBe(200);
  const html = await response.text();
  expect(html).toContain("Document Verification");
  expect(html).toContain('name="robots" content="noindex, nofollow"');
  const bad = await (await request.get("/verify?code=not-a-code")).text();
  expect(bad).toContain("8F3KM-QRTVW");
});

test("header sticks to the top, hides on scroll down and returns on scroll up", async ({
  page,
}) => {
  await page.goto("/");
  const header = page.locator(".site-header");
  await expect(header).toHaveCSS("position", "sticky");
  await page.mouse.wheel(0, 1200);
  await expect(page.locator("html")).toHaveAttribute("data-header-hidden", "");
  await page.mouse.wheel(0, -200);
  await expect(page.locator("html")).not.toHaveAttribute("data-header-hidden");
});

test("header is transparent at the top of Home only", async ({ page }) => {
  const transparent = "rgba(0, 0, 0, 0)";
  for (const path of ["/"]) {
    await page.goto(path);
    const header = page.locator(".site-header");
    await expect(header, path).toHaveCSS("background-color", transparent);
    await page.mouse.wheel(0, 300);
    await expect(header, path).not.toHaveCSS("background-color", transparent);
  }
  for (const path of ["/about", "/privacy"]) {
    await page.goto(path);
    await expect(page.locator(".site-header"), path).not.toHaveCSS("background-color", transparent);
  }
});

test("page content is at least as tall as the screen minus the footer", async ({ page }) => {
  await page.goto("/privacy");
  const main = await page
    .locator("body > main")
    .evaluate((el) => el.getBoundingClientRect().height);
  const footer = await page
    .locator(".site-footer")
    .evaluate((el) => el.getBoundingClientRect().height);
  expect(main).toBeGreaterThanOrEqual((page.viewportSize()?.height ?? 0) - footer - 1);
});

test.describe("About scroll story", () => {
  test("stacks the missions and slides the kolaborasi cards by default", async ({ page }) => {
    await page.goto("/about");
    await expect(page.locator(".site-about__missions")).toHaveClass(/is-spotlit/);
    await expect(page.locator(".site-about__track")).toHaveClass(/is-sliding/);
    await expect(page.locator(".site-about__periods")).toHaveClass(/is-stepping/);
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("keeps the plain mission list and kolaborasi cards", async ({ page }) => {
      await page.goto("/about");
      await expect(page.locator(".site-about__missions li").first()).toBeVisible();
      await expect(page.locator(".site-about__missions")).not.toHaveClass(/is-spotlit/);
      await expect(page.locator(".site-about__track")).not.toHaveClass(/is-sliding/);
      await expect(page.locator(".site-about__period").first()).toBeVisible();
      await expect(page.locator(".site-about__periods")).not.toHaveClass(/is-stepping/);
    });
  });
});

test.describe("Universe backdrop on home", () => {
  // the canvas width attribute is set by the component once it has measured the screen
  const drawn = /^[1-9]\d*$/;

  for (const path of ["/"]) {
    test(`${path} draws the particle field behind the content`, async ({ page }) => {
      await page.goto(path);
      const canvas = page.locator("canvas.universe__cosmos");
      await expect(canvas).toHaveAttribute("aria-hidden", "true");
      await expect(canvas).toHaveAttribute("width", drawn);
    });
  }

  test("a holographic card tilts toward the mouse", async ({ page }) => {
    await page.goto("/");
    const card = page.locator(".home-welcome__inner.holo");
    await card.hover({ position: { x: 10, y: 10 } });
    await expect(card).toHaveAttribute("style", /--holo-ry/);
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("draws one still frame and does not tilt cards", async ({ page }) => {
      await page.goto("/");
      await expect(page.locator("canvas.universe__cosmos")).toHaveAttribute("width", drawn);
      const card = page.locator(".home-welcome__inner.holo");
      await card.hover({ position: { x: 10, y: 10 } });
      await expect(card).not.toHaveAttribute("style", /--holo-ry/);
    });
  });
});

test.describe("Globe stage on home", () => {
  const drawn = /^[1-9]\d*$/;

  test("home shows one region at a time, then the cards of its countries", async ({ page }) => {
    await page.goto("/");
    const stops = page.locator(".home-flight__stop");
    await expect(page.locator(".home-flight canvas.globe")).toHaveAttribute("width", drawn);
    await expect(stops).toHaveCount(5);
    // each step of the story is three quarters of a screen: step 1 is the first region
    const step = (n: number) =>
      page.evaluate(
        `scrollTo(0, document.querySelector('.home-flight').offsetTop + innerHeight * 0.75 * ${n})`,
      );
    await step(1);
    await expect(stops.first()).toHaveClass(/is-active/);
    await expect(page.locator(".home-flight__stop.is-active")).toHaveCount(1);
    await step(2); // its first country: info card and photo card in view, the region title gives way
    const cards = page.locator(".home-flight__cards").first();
    await expect(cards.locator(".home-flight__card--info")).toBeInViewport();
    await expect(cards.locator(".home-flight__card--photo")).toBeInViewport();
    await expect(stops.first()).not.toHaveClass(/is-active/);
    // the next country swaps them: photo top left, info bottom right
    await step(3);
    const next = page.locator(".home-flight__cards").nth(1);
    const info = await next.locator(".home-flight__card--info").boundingBox();
    const photo = await next.locator(".home-flight__card--photo").boundingBox();
    expect(info?.x ?? 0).toBeGreaterThan(photo?.x ?? 0);
    expect(info?.y ?? 0).toBeGreaterThan(photo?.y ?? 0);
  });

  test("home has no PPI slider and sits on a black background", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".ppi-slider")).toHaveCount(0);
    await expect(page.locator("main.universe")).toHaveCSS("background-color", "rgb(0, 0, 0)");
    // no frame: the globe floats in the universe
    await expect(page.locator(".home-flight__stage")).toHaveCSS(
      "background-color",
      "rgba(0, 0, 0, 0)",
    );
  });

  test("home slides a skip button in at the first country and out at the end; it scrolls to the welcome message", async ({
    page,
  }) => {
    await page.goto("/");
    const skip = page.locator(".home-flight__skip");
    await expect(skip).toHaveAttribute("href", "#sambutan");
    await expect(page.locator(".home-flight canvas.globe")).toHaveAttribute("width", drawn);
    await expect(skip).toBeHidden(); // still on the hero
    // each step of the story is three quarters of a screen: step 2 is the first country
    await page.evaluate(
      "scrollTo(0, document.querySelector('.home-flight').offsetTop + innerHeight * 0.75 * 2)",
    );
    await expect(skip).toBeVisible();
    await expect(skip.locator("svg")).toHaveCount(1); // the arrow beside the label
    await expect(skip).toHaveCSS("background-color", "rgba(0, 0, 0, 0)"); // a see-through chip
    await expect(skip).toHaveCSS("border-top-color", "rgb(255, 255, 255)");
    await page.evaluate(
      "scrollTo(0, document.querySelector('.home-flight').offsetTop + document.querySelector('.home-flight').offsetHeight - innerHeight)",
    );
    await expect(skip).toBeHidden(); // the end of the globe section
    await page.evaluate(
      "scrollTo(0, document.querySelector('.home-flight').offsetTop + innerHeight * 0.75 * 2)",
    );
    await skip.click();
    await expect(page.locator("#sambutan")).toBeInViewport();
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("home lists every region and country card without the scroll flight", async ({ page }) => {
      await page.goto("/");
      await expect(page.locator(".home-flight__stage")).toHaveCSS("position", "relative");
      await expect(page.locator(".home-flight__stop").last()).toBeVisible();
      await expect(page.locator(".home-flight__stop.is-active")).toHaveCount(0);
      await expect(page.locator(".home-flight__cards").last()).toBeVisible();
    });
  });
});

test("header links fit in a row with a More dropdown, then collapse into a burger menu", async ({
  page,
}) => {
  const header = page.locator(".site-header");
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/privacy");
  await expect(header.locator('a[href="/about"]')).toBeVisible();
  await expect(header.locator(".site-header__burger")).toHaveCount(0);
  await header.locator(".site-header__more").click();
  await expect(header.locator('.site-header__panel a[href="/donate"]')).toBeVisible();
  await expect(header.locator('.site-header__panel a[href="/about"]')).toHaveCount(0);

  await page.setViewportSize({ width: 390, height: 800 });
  await expect(header.locator('a[href="/about"]')).toBeHidden();
  await header.locator(".site-header__burger").click();
  for (const href of ["/", "/about", "/map", "/donate", "/inventory"]) {
    await expect(header.locator(`.site-header__panel a[href="${href}"]`)).toBeVisible();
  }
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
