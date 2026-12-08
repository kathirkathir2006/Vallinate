import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { assertSameOriginMutation } from "./csrf";

describe("assertSameOriginMutation", () => {
  it("allows missing Sec-Fetch-Site", () => {
    const req = new Request("http://localhost/api", { method: "POST" });
    assert.doesNotThrow(() => assertSameOriginMutation(req));
  });

  it("allows same-origin and none", () => {
    for (const site of ["same-origin", "none"]) {
      const req = new Request("http://localhost/api", {
        method: "POST",
        headers: { "Sec-Fetch-Site": site },
      });
      assert.doesNotThrow(() => assertSameOriginMutation(req));
    }
  });

  it("blocks cross-site", () => {
    const req = new Request("http://localhost/api", {
      method: "POST",
      headers: { "Sec-Fetch-Site": "cross-site" },
    });
    assert.throws(() => assertSameOriginMutation(req));
  });
});
