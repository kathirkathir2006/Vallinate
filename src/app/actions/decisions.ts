"use server";

import { updateDecisionStatus } from "@/app/actions/crud";

export async function markUnderReview(formData: FormData): Promise<void> {
  const result = await updateDecisionStatus(String(formData.get("id")), "under_review");
  if (result.error) throw new Error(result.error);
}

export async function markApproved(formData: FormData): Promise<void> {
  const result = await updateDecisionStatus(String(formData.get("id")), "approved");
  if (result.error) throw new Error(result.error);
}

export async function markRejected(formData: FormData): Promise<void> {
  const result = await updateDecisionStatus(String(formData.get("id")), "rejected");
  if (result.error) throw new Error(result.error);
}

export async function markSuperseded(formData: FormData): Promise<void> {
  const result = await updateDecisionStatus(String(formData.get("id")), "superseded");
  if (result.error) throw new Error(result.error);
}
