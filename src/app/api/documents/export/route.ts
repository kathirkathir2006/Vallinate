import { NextResponse } from "next/server";
import { assertSameOriginMutation } from "@/lib/csrf";
import { getSessionContext } from "@/lib/auth/session";
import { canUseAI } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import { hasOpenAIConfig } from "@/lib/env";
import { getOpenAI, chatModel } from "@/lib/ai/openai";
import { retrieveProjectContext } from "@/lib/ai/rag";
import { assertRateLimit } from "@/lib/ai/rate-limit";
import {
  exportDocx,
  exportMarkdown,
  exportPdfSimple,
} from "@/lib/documents/export";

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
  if (!canUseAI(session.role)) {
    return NextResponse.json({ error: "Insufficient permissions." }, { status: 403 });
  }

  const body = await request.json();
  const format = (body.format as string) || "markdown";
  const template = String(body.template ?? "research_summary");
  const topic = String(body.topic ?? "KitchenIQ");
  const notes = String(body.notes ?? "");
  let markdown = String(body.content ?? "");

  if (!markdown) {
    if (!hasOpenAIConfig()) {
      return NextResponse.json(
        { error: "OPENAI_API_KEY required to generate documents." },
        { status: 503 },
      );
    }
    try {
      assertRateLimit(session.user.id, { limit: 20, windowMs: 60_000 });
    } catch (e) {
      return NextResponse.json(
        { error: e instanceof Error ? e.message : "Rate limited" },
        { status: 429 },
      );
    }

    const supabase = await createClient();
    const context = await retrieveProjectContext({
      supabase,
      projectId: session.project.id,
      query: `${topic} ${template} ${notes}`,
      limit: 10,
    });

    const openai = getOpenAI();
    const completion = await openai.chat.completions.create({
      model: chatModel,
      temperature: 0.3,
      messages: [
        {
          role: "system",
          content: `You generate professional ${template.replaceAll("_", " ")} documents for Vallinate KitchenIQ.
Structure with Markdown headings.
Include a section "Stored project evidence" listing only retrieved facts.
Include a section "AI drafting notes" for suggestions.
Never invent citations or claim scientific validation without evidence.
If no evidence, say so.`,
        },
        {
          role: "user",
          content: `Topic: ${topic}\nNotes: ${notes}\n\nContext:\n${context.formattedContext}`,
        },
      ],
    });
    markdown =
      completion.choices[0]?.message?.content?.trim() ||
      "# Draft unavailable\n\nNo content generated.";
  }

  const title = `KitchenIQ ${template.replaceAll("_", " ")} — ${topic}`;

  if (format === "markdown") {
    if (body.content) {
      const file = exportMarkdown(title, markdown);
      return new NextResponse(file, {
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "Content-Disposition": `attachment; filename="kitcheniq.md"`,
        },
      });
    }
    return NextResponse.json({ markdown });
  }

  if (format === "docx") {
    const buffer = await exportDocx(title, [
      { heading: title, body: markdown },
    ]);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="kitcheniq.docx"`,
      },
    });
  }

  if (format === "pdf") {
    const pdf = exportPdfSimple(title, markdown);
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="kitcheniq.pdf"`,
      },
    });
  }

  return NextResponse.json({ error: "Unsupported format." }, { status: 400 });
}
