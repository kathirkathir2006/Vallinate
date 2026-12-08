"use client";

import { useEffect, useId, useState } from "react";

export function MermaidBlock({ source }: { source: string }) {
  const id = useId().replace(/:/g, "");
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function render() {
      try {
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({
          startOnLoad: false,
          theme: "dark",
          securityLevel: "strict",
        });
        const { svg: rendered } = await mermaid.render(`mmd-${id}`, source);
        if (!cancelled) {
          setSvg(rendered);
          setError(null);
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Failed to render Mermaid");
          setSvg(null);
        }
      }
    }
    void render();
    return () => {
      cancelled = true;
    };
  }, [id, source]);

  return (
    <div className="mt-4 space-y-3">
      {svg ? (
        <div
          className="overflow-x-auto rounded-lg bg-[#080c22] p-3"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : error ? (
        <p className="text-xs text-amber-200">Diagram render issue: {error}</p>
      ) : (
        <p className="text-xs text-muted-foreground">Rendering diagram…</p>
      )}
      <details>
        <summary className="cursor-pointer text-xs text-[#00fff6]">Mermaid source</summary>
        <pre className="mt-2 overflow-auto rounded-lg bg-matte/40 p-3 text-xs whitespace-pre-wrap">
          {source}
        </pre>
      </details>
    </div>
  );
}
