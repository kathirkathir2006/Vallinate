"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const TEMPLATES = [
  "research_proposal",
  "technical_report",
  "research_summary",
  "architecture_document",
  "meeting_minutes",
  "progress_report",
  "experiment_report",
  "academic_collaboration",
  "internal_documentation",
] as const;

export function DocumentGenerator({ projectId }: { projectId: string }) {
  const [template, setTemplate] = useState<(typeof TEMPLATES)[number]>("research_summary");
  const [topic, setTopic] = useState("");
  const [notes, setNotes] = useState("");
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/documents/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          template,
          topic,
          notes,
          format: "markdown",
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Generation failed");
      setContent(body.markdown);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed");
    } finally {
      setBusy(false);
    }
  }

  async function download(format: "markdown" | "docx" | "pdf") {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/documents/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          template,
          topic,
          notes,
          content,
          format,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Export failed");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `kitcheniq-${template}.${format === "markdown" ? "md" : format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="panel space-y-3 p-5">
        <div className="space-y-2">
          <Label htmlFor="template">Document type</Label>
          <select
            id="template"
            className="h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm"
            value={template}
            onChange={(e) => setTemplate(e.target.value as (typeof TEMPLATES)[number])}
          >
            {TEMPLATES.map((t) => (
              <option key={t} value={t}>
                {t.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="topic">Topic</Label>
          <Input id="topic" value={topic} onChange={(e) => setTopic(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="notes">Additional notes</Label>
          <Textarea id="notes" rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => void generate()} disabled={busy}>
            {busy ? "Working…" : "Generate from project knowledge"}
          </Button>
          <Button type="button" variant="secondary" onClick={() => void download("markdown")} disabled={!content || busy}>
            Export MD
          </Button>
          <Button type="button" variant="secondary" onClick={() => void download("docx")} disabled={!content || busy}>
            Export DOCX
          </Button>
          <Button type="button" variant="secondary" onClick={() => void download("pdf")} disabled={!content || busy}>
            Export PDF
          </Button>
        </div>
        {error ? <p className="text-sm text-rose-300">{error}</p> : null}
      </div>
      <div className="panel p-5">
        <h2 className="font-heading text-white">Preview</h2>
        <Textarea
          className="mt-3 min-h-[420px] font-mono text-xs"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Generated document will appear here. AI suggestions are labelled separately from retrieved facts."
        />
      </div>
    </div>
  );
}
