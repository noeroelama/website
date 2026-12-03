import { describe, expect, it, vi } from "vitest";
import { createLogger, type LogSinkEntry } from "@website/observability";

const logger = (sink: (entry: LogSinkEntry) => void | Promise<void>) =>
  createLogger({ service: "admin", write: () => undefined, sink });
const FRAME_A = "Error: boom\n    at save (/app/a.ts:1:1)\n    at run (/app/r.ts:2:2)";
const FRAME_B = "Error: boom\n    at load (/app/b.ts:1:1)";

describe("log sink (step 16.3)", () => {
  it("receives warnings and errors only, with redacted context", () => {
    const seen: LogSinkEntry[] = [];
    const log = logger((entry) => void seen.push(entry));
    log.info("fine");
    log.warn("careful", { token: "secret", uid: "u1" });
    log.error("broken");
    expect(seen.map((e) => [e.level, e.message])).toEqual([
      ["warn", "careful"],
      ["error", "broken"],
    ]);
    expect(seen[0]?.context).toContain('"uid":"u1"');
    expect(seen[0]?.context).not.toContain("secret");
  });

  it("gives one signature to level + message + first stack frame", () => {
    const seen: LogSinkEntry[] = [];
    const log = logger((entry) => void seen.push(entry));
    log.error("save failed", { stack: FRAME_A, id: "1" });
    log.error("save failed", { stack: FRAME_A, id: "2" });
    log.error("save failed", { stack: FRAME_B });
    log.warn("save failed", { stack: FRAME_A });
    const [first, again, otherFrame, otherLevel] = seen.map((e) => e.signature);
    expect(first).toBe(again);
    expect(new Set([first, otherFrame, otherLevel]).size).toBe(3);
    expect(first).toMatch(/^[0-9a-f]{64}$/);
  });

  it("caps the stored message and context", () => {
    const seen: LogSinkEntry[] = [];
    logger((entry) => void seen.push(entry)).error("x".repeat(2000), { big: "y".repeat(9000) });
    expect(seen[0]?.message.length).toBeLessThanOrEqual(300);
    expect(seen[0]?.context.length).toBeLessThanOrEqual(4000);
  });

  it("a throwing or rejecting sink never throws and goes to stderr only", async () => {
    const stderr = vi.spyOn(process.stderr, "write").mockReturnValue(true);
    try {
      const lines: string[] = [];
      const log = createLogger({
        service: "admin",
        write: (line) => void lines.push(line),
        sink: (entry) => {
          if (entry.message === "sync") throw new Error("down");
          return Promise.reject(new Error("down"));
        },
      });
      expect(() => log.error("sync")).not.toThrow();
      expect(() => log.error("async")).not.toThrow();
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(lines).toHaveLength(2); // the sink failure is not logged through the logger
      expect(stderr).toHaveBeenCalledTimes(2);
    } finally {
      stderr.mockRestore();
    }
  });

  it("does not call the sink again when the sink itself logs (no recursion)", () => {
    const calls: string[] = [];
    const log: ReturnType<typeof logger> = logger((entry) => {
      calls.push(entry.message);
      log.error("inside sink");
    });
    log.error("outer");
    expect(calls).toEqual(["outer"]);
  });
});
