import { describe, expect, it } from "vitest";
import { isClientDisconnect } from "@/lib/server/log";

// D-20: a visitor leaving a page while a section was still streaming was logged as "Render failed".
describe("isClientDisconnect", () => {
  it("recognises React's messages when the connection goes away mid-stream", () => {
    expect(isClientDisconnect(new Error("The destination stream errored while writing data."))).toBe(true);
    expect(isClientDisconnect(new Error("The destination stream closed early."))).toBe(true);
  });

  it("recognises aborted responses by name, also when wrapped", () => {
    const aborted = Object.assign(new Error("aborted"), { name: "AbortError" });
    expect(isClientDisconnect(aborted)).toBe(true);
    expect(isClientDisconnect(Object.assign(new Error("x"), { name: "ResponseAborted" }))).toBe(true);
    expect(isClientDisconnect(new Error("render failed", { cause: aborted }))).toBe(true);
  });

  it("leaves real errors alone", () => {
    expect(isClientDisconnect(new Error("no such table: nz_places"))).toBe(false);
    expect(isClientDisconnect(new TypeError("Cannot read properties of undefined"))).toBe(false);
    expect(isClientDisconnect("The destination stream closed early.")).toBe(false);
    expect(isClientDisconnect(undefined)).toBe(false);
  });
});
