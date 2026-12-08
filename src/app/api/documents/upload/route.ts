import { NextResponse } from "next/server";
import { assertSameOriginMutation } from "@/lib/csrf";
import { getSessionContext } from "@/lib/auth/session";
import { canWriteKnowledge } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import { extractTextFromFile } from "@/lib/documents/extract";
import { sanitizeUntrustedDocumentText } from "@/lib/ai/rag";
import { embedTexts } from "@/lib/ai/openai";
import { hasOpenAIConfig } from "@/lib/env";
import { writeAuditLog } from "@/lib/audit";
import { safeExternalHttpUrl } from "@/lib/security/urls";

const ALLOWED = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain",
  "text/csv",
  "text/markdown",
  "application/octet-stream",
]);

function chunkText(text: string, size = 1200): string[] {
  const chunks: string[] = [];
  const clean = text.replace(/\s+/g, " ").trim();
  for (let i = 0; i < clean.length; i += size) {
    chunks.push(clean.slice(i, i + size));
  }
  return chunks.slice(0, 80);
}

export async function POST(request: Request) {
  try {
    assertSameOriginMutation(request);
  } catch {
    return NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 });
  }

  const session = await getSessionContext();
  if (!session?.user || !session.project) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!canWriteKnowledge(session.role)) {
    return NextResponse.json({ error: "Insufficient permissions." }, { status: 403 });
  }

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "File is required." }, { status: 400 });
  }
  if (file.size > 15 * 1024 * 1024) {
    return NextResponse.json({ error: "File exceeds 15MB limit." }, { status: 400 });
  }
  if (file.type && !ALLOWED.has(file.type) && !file.name.match(/\.(pdf|docx|txt|csv|xlsx|md)$/i)) {
    return NextResponse.json({ error: "Unsupported file type." }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const extracted = await extractTextFromFile(buffer, file.name, file.type || "application/octet-stream");
  const safeText = sanitizeUntrustedDocumentText(extracted.text);

  const title =
    String(form.get("title") ?? "").trim() ||
    file.name.replace(/\.[^.]+$/, "") ||
    "Untitled document";

  const supabase = await createClient();
  const storagePath = `${session.organisation?.id ?? "org"}/${session.project.id}/${crypto.randomUUID()}-${file.name}`;

  const { error: uploadError } = await supabase.storage
    .from("documents")
    .upload(storagePath, buffer, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 });
  }

  const tags = String(form.get("tags") ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  let externalUrl: string | null = null;
  try {
    externalUrl = safeExternalHttpUrl(String(form.get("external_url") ?? ""));
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Invalid external URL." },
      { status: 400 },
    );
  }

  const { data: doc, error: docError } = await supabase
    .from("documents")
    .insert({
      project_id: session.project.id,
      title,
      storage_bucket: "documents",
      storage_path: storagePath,
      mime_type: file.type || null,
      byte_size: file.size,
      uploaded_by: session.user.id,
      category: String(form.get("category") ?? "") || null,
      research_domain: String(form.get("research_domain") ?? "") || null,
      doi: String(form.get("doi") ?? "") || null,
      external_url: externalUrl,
      summary: String(form.get("summary") ?? "") || extracted.meta?.note || null,
      notes: String(form.get("summary") ?? "") || null,
      tags,
      provenance: "user_upload",
    })
    .select("id")
    .single();

  if (docError) {
    return NextResponse.json({ error: docError.message }, { status: 500 });
  }

  const chunks = chunkText(safeText);
  let embeddings: number[][] = [];
  if (hasOpenAIConfig() && chunks.length > 0) {
    try {
      embeddings = await embedTexts(chunks);
    } catch {
      embeddings = [];
    }
  }

  if (chunks.length > 0) {
    const rows = chunks.map((content, chunk_index) => ({
      document_id: doc.id,
      chunk_index,
      content,
      embedding: embeddings[chunk_index] ?? null,
      metadata: { untrusted: true, filename: file.name },
    }));
    const { error: chunkError } = await supabase.from("document_chunks").insert(rows);
    if (chunkError) {
      return NextResponse.json({ error: chunkError.message }, { status: 500 });
    }
  }

  await writeAuditLog(supabase, {
    organisationId: session.organisation?.id,
    projectId: session.project.id,
    actorId: session.user.id,
    action: "document.upload",
    entityType: "documents",
    entityId: doc.id,
    metadata: { filename: file.name, bytes: file.size },
  });

  return NextResponse.json({ id: doc.id, chunks: chunks.length });
}
