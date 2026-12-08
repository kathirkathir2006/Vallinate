import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  canInvite,
  canManageTeam,
  canSeeConfidential,
  canUseAI,
  isReadOnly,
  roleAtLeast,
} from "./permissions";

describe("permissions", () => {
  it("owners and admins manage team", () => {
    assert.equal(canManageTeam("owner"), true);
    assert.equal(canManageTeam("administrator"), true);
    assert.equal(canManageTeam("academic_advisor"), false);
    assert.equal(canInvite("research_contributor"), false);
  });

  it("viewers are read-only and cannot use AI", () => {
    assert.equal(isReadOnly("viewer"), true);
    assert.equal(canUseAI("viewer"), false);
    assert.equal(canUseAI("intern"), true);
  });

  it("interns cannot see confidential", () => {
    assert.equal(canSeeConfidential("intern"), false);
    assert.equal(canSeeConfidential("viewer"), false);
    assert.equal(canSeeConfidential("owner"), true);
  });

  it("role ranking works", () => {
    assert.equal(roleAtLeast("owner", "administrator"), true);
    assert.equal(roleAtLeast("intern", "administrator"), false);
  });
});
