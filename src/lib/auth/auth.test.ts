import { describe, expect, it } from "vitest";
import { DUMMY_HASH, fromBase64Url, hashPassword, randomToken, sha256, timingSafeEqual, toBase64Url, verifyPassword } from "./crypto";
import { can } from "./roles";

describe("password hashing", () => {
  it("round-trips and rejects wrong passwords", async () => {
    const h = await hashPassword("correct horse battery", 1000);
    expect(h).toMatch(/^pbkdf2\$1000\$/);
    expect(await verifyPassword("correct horse battery", h)).toBe(true);
    expect(await verifyPassword("wrong", h)).toBe(false);
  });
  it("salts every hash", async () => {
    expect(await hashPassword("x", 1000)).not.toBe(await hashPassword("x", 1000));
  });
  it("rejects malformed / disabled hashes", async () => {
    expect(await verifyPassword("x", "!")).toBe(false);
    expect(await verifyPassword("x", DUMMY_HASH)).toBe(false);
    expect(await verifyPassword("x", "pbkdf2$999999999$a$b")).toBe(false);
  });
});

describe("crypto helpers", () => {
  it("base64url round-trips", () => {
    const b = new Uint8Array([0, 255, 62, 63, 128]);
    expect(fromBase64Url(toBase64Url(b))).toEqual(b);
  });
  it("tokens are url-safe and unique", () => {
    const a = randomToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(a).not.toBe(randomToken());
  });
  it("sha256 is deterministic", async () => {
    expect(await sha256("a")).toBe(await sha256("a"));
  });
  it("timingSafeEqual", () => {
    expect(timingSafeEqual(new Uint8Array([1, 2]), new Uint8Array([1, 2]))).toBe(true);
    expect(timingSafeEqual(new Uint8Array([1, 2]), new Uint8Array([1, 3]))).toBe(false);
    expect(timingSafeEqual(new Uint8Array([1]), new Uint8Array([1, 2]))).toBe(false);
  });
});

describe("RBAC", () => {
  it("authors cannot publish or manage users", () => {
    expect(can("author", "post:create")).toBe(true);
    expect(can("author", "post:publish")).toBe(false);
    expect(can("author", "user:manage")).toBe(false);
  });
  it("editors publish but cannot manage users/settings/audit", () => {
    expect(can("editor", "post:publish")).toBe(true);
    expect(can("editor", "user:manage")).toBe(false);
    expect(can("editor", "settings:manage")).toBe(false);
    expect(can("editor", "audit:view")).toBe(false);
  });
  it("admins can do everything; null can do nothing", () => {
    expect(can("admin", "user:manage")).toBe(true);
    expect(can(null, "post:create")).toBe(false);
  });
});
