import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { safeAppPath, safeExternalHttpUrl, sanitizeHref } from "./urls";

describe("safeAppPath", () => {
  it("allows relative app paths", () => {
    assert.equal(safeAppPath("/dashboard"), "/dashboard");
    assert.equal(safeAppPath("/settings"), "/settings");
  });

  it("rejects open redirects", () => {
    assert.equal(safeAppPath("//evil.com"), "/dashboard");
    assert.equal(safeAppPath("https://evil.com"), "/dashboard");
    assert.equal(safeAppPath("/\\evil"), "/dashboard");
  });
});

describe("safeExternalHttpUrl", () => {
  it("allows http(s)", () => {
    assert.equal(
      safeExternalHttpUrl("https://example.com/a"),
      "https://example.com/a",
    );
  });

  it("rejects dangerous schemes", () => {
    assert.throws(() => safeExternalHttpUrl("javascript:alert(1)"));
    assert.throws(() => safeExternalHttpUrl("data:text/html,hi"));
  });
});

describe("sanitizeHref", () => {
  it("returns null for bad urls", () => {
    assert.equal(sanitizeHref("javascript:alert(1)"), null);
  });
});
