"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { savePromptVersion } from "@/app/actions/crud";

type Version = {
  id: string;
  version: number;
  content: string;
  change_note: string | null;
  created_at: string;
};

type Prompt = {
  id: string;
  name: string;
  description: string | null;
  research_area: string | null;
  tags: string[] | null;
  approved: boolean;
  prompt_versions?: Version[];
};

export function PromptStudioClient({
  prompts,
  canWrite,
}: {
  prompts: Prompt[];
  canWrite: boolean;
}) {
  const [selectedId, setSelectedId] = useState(prompts[0]?.id ?? null);
  const selected = useMemo(
    () => prompts.find((p) => p.id === selectedId) ?? null,
    [prompts, selectedId],
  );
  const versions = useMemo(() => {
    const list = [...(selected?.prompt_versions ?? [])];
    return list.sort((a, b) => b.version - a.version);
  }, [selected]);
  const [left, setLeft] = useState<number | null>(null);
  const [right, setRight] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  async function generateFromMemory() {
    setGenerating(true);
    setMsg(null);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "prompt_generate",
          message:
            selected?.research_area ||
            selected?.name ||
            "Generate a KitchenIQ research prompt from project memory.",
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Generation failed");
      setDraft(body.answer);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Generation failed");
    } finally {
      setGenerating(false);
    }
  }

  async function saveVersion() {
    if (!selected || !draft.trim()) return;
    const result = await savePromptVersion(selected.id, draft.trim(), "Edited in Prompt Studio");
    setMsg(result.error ?? result.success ?? null);
  }

  function exportPrompt() {
    if (!selected) return;
    const latest = versions[0]?.content ?? draft;
    const blob = new Blob([latest], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${selected.name.replace(/\s+/g, "-").toLowerCase()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (prompts.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No prompts yet. Create one above or generate from project memory.
      </p>
    );
  }

  const leftVersion = versions.find((v) => v.version === left);
  const rightVersion = versions.find((v) => v.version === right);

  return (
    <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
      <aside className="panel p-3">
        <ul className="space-y-1">
          {prompts.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className={`w-full rounded-md px-2 py-2 text-left text-sm ${
                  selectedId === p.id ? "bg-accent text-[#00fff6]" : "text-muted-foreground"
                }`}
                onClick={() => {
                  setSelectedId(p.id);
                  setDraft(p.prompt_versions?.sort((a, b) => b.version - a.version)[0]?.content ?? "");
                  setLeft(null);
                  setRight(null);
                }}
              >
                {p.name}
                {p.approved ? " · approved" : ""}
              </button>
            </li>
          ))}
        </ul>
      </aside>

      {selected ? (
        <div className="space-y-4">
          <div className="panel p-4">
            <h2 className="font-heading text-xl text-white">{selected.name}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {[selected.research_area, ...(selected.tags ?? [])].filter(Boolean).join(" · ")}
            </p>
            {selected.description ? (
              <p className="mt-2 text-sm text-muted-foreground">{selected.description}</p>
            ) : null}
            <div className="mt-4 flex flex-wrap gap-2">
              {canWrite ? (
                <Button type="button" variant="secondary" onClick={() => void generateFromMemory()} disabled={generating}>
                  {generating ? "Retrieving…" : "Generate from project memory"}
                </Button>
              ) : null}
              <Button type="button" variant="secondary" onClick={exportPrompt}>
                Export
              </Button>
            </div>
          </div>

          <div className="panel p-4">
            <h3 className="font-heading text-white">Editor</h3>
            <Textarea
              className="mt-3 min-h-48"
              value={draft || versions[0]?.content || ""}
              onChange={(e) => setDraft(e.target.value)}
              disabled={!canWrite}
            />
            {canWrite ? (
              <Button type="button" className="mt-3" onClick={() => void saveVersion()}>
                Save new version
              </Button>
            ) : null}
            {msg ? <p className="mt-2 text-sm text-muted-foreground">{msg}</p> : null}
          </div>

          <div className="panel p-4">
            <h3 className="font-heading text-white">Version history</h3>
            <ul className="mt-3 space-y-2 text-sm">
              {versions.map((v) => (
                <li key={v.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-white">
                    v{v.version}
                    {v.change_note ? ` — ${v.change_note}` : ""}
                  </span>
                  <div className="flex gap-2">
                    <Button type="button" size="sm" variant="ghost" onClick={() => setLeft(v.version)}>
                      Compare left
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => setRight(v.version)}>
                      Compare right
                    </Button>
                    <Button type="button" size="sm" variant="secondary" onClick={() => setDraft(v.content)}>
                      Load
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
            {leftVersion && rightVersion ? (
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <pre className="overflow-auto rounded-lg bg-matte/40 p-3 text-xs whitespace-pre-wrap">
                  <p className="mb-2 text-[#00fff6]">v{leftVersion.version}</p>
                  {leftVersion.content}
                </pre>
                <pre className="overflow-auto rounded-lg bg-matte/40 p-3 text-xs whitespace-pre-wrap">
                  <p className="mb-2 text-[#00fff6]">v{rightVersion.version}</p>
                  {rightVersion.content}
                </pre>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
