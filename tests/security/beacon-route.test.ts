import { describe, expect, it, vi } from "vitest";
import { createBeaconRoute } from "@website/security";

const post = (body: string, headers: Record<string, string> = {}) =>
  new Request("https://site.test/api/vitals", { method: "POST", body, headers });
const parseNumber = (text: string) => (/^\d+$/.test(text) ? Number(text) : null);

describe("beacon route (step 17.2)", () => {
  const setup = (record = vi.fn(() => Promise.resolve())) => ({
    record,
    route: createBeaconRoute({ maxBytes: 8, parse: parseNumber, record }),
  });

  it("records a valid body and answers 204 without a body, never cached", async () => {
    const { route, record } = setup();
    const response = await route(post("42"));
    expect(response.status).toBe(204);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(record).toHaveBeenCalledWith(42);
  });

  it("refuses a body that does not parse, with the generic error", async () => {
    const { route, record } = setup();
    const response = await route(post("nope"));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "invalid_input",
      message: "The request is invalid.",
    });
    expect(record).not.toHaveBeenCalled();
  });

  it("refuses a body over the limit, declared or streamed, and an empty one", async () => {
    const { route, record } = setup();
    expect((await route(post("123456789", { "content-length": "9" }))).status).toBe(400);
    expect((await route(post("123456789"))).status).toBe(400);
    expect((await route(new Request("https://site.test/", { method: "POST" }))).status).toBe(400);
    expect(record).not.toHaveBeenCalled();
  });

  it("answers the generic error, not the cause, when storing fails", async () => {
    const { route } = setup(vi.fn(() => Promise.reject(new Error("db password leaked"))));
    const response = await route(post("42"));
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain("password");
  });
});
