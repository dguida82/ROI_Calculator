import { describe, it, expect } from "vitest";
import { checkAdminPassword, createSessionToken, verifySessionToken } from "./auth";

describe("checkAdminPassword", () => {
  it("returns true for matching password", () => {
    expect(checkAdminPassword("segreta123", "segreta123")).toBe(true);
  });

  it("returns false for wrong password", () => {
    expect(checkAdminPassword("sbagliata", "segreta123")).toBe(false);
  });
});

describe("session token", () => {
  it("creates a token that verifies successfully", async () => {
    const token = await createSessionToken("test-secret");
    expect(await verifySessionToken(token, "test-secret")).toBe(true);
  });

  it("rejects a token signed with a different secret", async () => {
    const token = await createSessionToken("test-secret");
    expect(await verifySessionToken(token, "other-secret")).toBe(false);
  });

  it("rejects a tampered token", async () => {
    const token = await createSessionToken("test-secret");
    const tampered = token.slice(0, -1) + (token.endsWith("0") ? "1" : "0");
    expect(await verifySessionToken(tampered, "test-secret")).toBe(false);
  });

  it("rejects an expired token", async () => {
    const expiredPayload = `${Date.now() - 1000}`;
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode("test-secret"),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const sigBuffer = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(expiredPayload));
    const sigHex = Array.from(new Uint8Array(sigBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    expect(await verifySessionToken(`${expiredPayload}.${sigHex}`, "test-secret")).toBe(false);
  });
});
