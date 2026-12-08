export const ROLES = [
  "owner",
  "administrator",
  "academic_advisor",
  "research_contributor",
  "intern",
  "viewer",
] as const;

export type OrgRole = (typeof ROLES)[number];

const ROLE_RANK: Record<OrgRole, number> = {
  owner: 100,
  administrator: 80,
  academic_advisor: 50,
  research_contributor: 40,
  intern: 20,
  viewer: 10,
};

export function roleAtLeast(role: OrgRole | null | undefined, minimum: OrgRole): boolean {
  if (!role) return false;
  return ROLE_RANK[role] >= ROLE_RANK[minimum];
}

export function canManageTeam(role: OrgRole | null | undefined): boolean {
  return role === "owner" || role === "administrator";
}

export function canInvite(role: OrgRole | null | undefined): boolean {
  return role === "owner" || role === "administrator";
}

export function canWriteKnowledge(role: OrgRole | null | undefined): boolean {
  return Boolean(role && role !== "viewer");
}

export function canApproveDecisions(role: OrgRole | null | undefined): boolean {
  return role === "owner" || role === "administrator" || role === "academic_advisor";
}

export function canManageArchitecture(role: OrgRole | null | undefined): boolean {
  return role === "owner" || role === "administrator" || role === "research_contributor";
}

export function canSeeConfidential(role: OrgRole | null | undefined): boolean {
  return Boolean(role && role !== "intern" && role !== "viewer");
}

export function canUseAI(role: OrgRole | null | undefined): boolean {
  return Boolean(role && role !== "viewer");
}

export function isReadOnly(role: OrgRole | null | undefined): boolean {
  return role === "viewer";
}
