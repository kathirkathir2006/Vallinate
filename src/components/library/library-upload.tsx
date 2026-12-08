"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function LibraryUpload() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    setError(null);
    const form = e.currentTarget;
    const formData = new FormData(form);
    try {
      const res = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData,
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Upload failed");
      setMessage("Document uploaded and queued for indexing.");
      form.reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="panel mb-6 grid gap-3 p-4 md:grid-cols-2">
      <div className="space-y-2 md:col-span-2">
        <Label htmlFor="file">File (PDF, DOCX, TXT, CSV, XLSX — max 15MB)</Label>
        <Input id="file" name="file" type="file" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input id="title" name="title" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="research_domain">Research domain</Label>
        <Input id="research_domain" name="research_domain" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="doi">DOI</Label>
        <Input id="doi" name="doi" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="external_url">URL</Label>
        <Input id="external_url" name="external_url" type="url" />
      </div>
      <div className="space-y-2 md:col-span-2">
        <Label htmlFor="summary">Summary / notes</Label>
        <Textarea id="summary" name="summary" rows={3} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="tags">Tags</Label>
        <Input id="tags" name="tags" placeholder="comma-separated" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="category">Category</Label>
        <Input id="category" name="category" placeholder="paper | report | dataset | docs" />
      </div>
      <div className="md:col-span-2 flex items-center gap-3">
        <Button type="submit" disabled={busy}>
          {busy ? "Uploading…" : "Upload"}
        </Button>
        {message ? <p className="text-sm text-emerald-300">{message}</p> : null}
        {error ? <p className="text-sm text-rose-300">{error}</p> : null}
      </div>
    </form>
  );
}
