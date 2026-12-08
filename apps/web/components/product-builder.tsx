"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Check, Code2, Copy, Download, Eye, FileCode2, LoaderCircle, Send, X } from "lucide-react";

const starterCode = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Your next product</title>
    <style>
      :root { color-scheme: dark; font-family: Inter, system-ui, sans-serif; }
      * { box-sizing: border-box; }
      body { margin: 0; min-height: 100vh; display: grid; place-items: center;
        color: #f7f7fb; background: radial-gradient(circle at 70% 20%, #4031a5, transparent 30%), #08090d; }
      main { width: min(760px, calc(100% - 48px)); }
      .eyebrow { color: #a99cff; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; }
      h1 { margin: 18px 0; font-size: clamp(3rem, 9vw, 6.5rem); line-height: .9; letter-spacing: -.06em; }
      p { max-width: 580px; color: #a8a9b2; font-size: 1.15rem; line-height: 1.7; }
      button { margin-top: 22px; border: 0; border-radius: 10px; padding: 13px 18px;
        background: #7967ff; color: white; font: inherit; font-weight: 700; }
    </style>
  </head>
  <body>
    <main>
      <div class="eyebrow">Built with Autera</div>
      <h1>Turn intent into software.</h1>
      <p>Describe the product. Autera compiles the work into bounded tasks, runs agents and keeps the evidence.</p>
      <button>Start building</button>
    </main>
  </body>
</html>`;

type Message = { role: "assistant" | "user"; text: string; state?: "error" | "success"; artifact?: string };
const highlightedCode = starterCode.split(/("[^"]*"|<\/?[\w!]+|#[\da-fA-F]{3,8}\b|[\w-]+(?=:))/g);

export function ProductBuilder({ organizations }: { organizations: Array<{ id: string; name: string }> }) {
  const [mode, setMode] = useState<"code" | "preview">("code");
  const [canvasOpen, setCanvasOpen] = useState(false);
  const [activeArtifact, setActiveArtifact] = useState("Autera — Landing page");
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<Message[]>([{ role: "assistant", text: "I prepared a first-pass web starter. Open the artifact below to inspect its code or preview, then describe what you want to change.", artifact: "Autera — Landing page" }]);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = prompt.trim();
    if (!value || busy) return;
    setMessages((current) => [...current, { role: "user", text: value }]);
    setPrompt("");
    if (!organizations[0]) {
      setMessages((current) => [...current, { role: "assistant", text: "Create an organization before compiling this product objective. No work was simulated or saved.", state: "error" }]);
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/v1/objectives/compile", { method: "POST", headers: { "content-type": "application/json", "idempotency-key": crypto.randomUUID() }, body: JSON.stringify({ organizationId: organizations[0].id, title: value.slice(0, 120), statement: value.length >= 20 ? value : `${value}. Build this as a production-ready web product with accessible responsive behavior.`, priority: 50 }) });
      const result = await response.json() as { tasks?: unknown[]; objective?: { summary?: string }; error?: { message?: string } };
      if (!response.ok) throw new Error(result.error?.message ?? "Objective compilation failed");
      setMessages((current) => [...current, { role: "assistant", text: `${result.objective?.summary ?? "Objective compiled"} · Tasks proposed: ${result.tasks?.length ?? 0}.`, state: "success" }]);
    } catch (cause) {
      setMessages((current) => [...current, { role: "assistant", text: cause instanceof Error ? cause.message : "Objective compilation failed", state: "error" }]);
    } finally { setBusy(false); }
  }

  async function copyCode() { await navigator.clipboard.writeText(starterCode); setCopied(true); window.setTimeout(() => setCopied(false), 1600); }
  function downloadCode() { const url = URL.createObjectURL(new Blob([starterCode], { type: "text/html" })); const anchor = document.createElement("a"); anchor.href = url; anchor.download = "autera-starter.html"; anchor.click(); URL.revokeObjectURL(url); }
  function toggleArtifact(artifact: string) { if (canvasOpen && activeArtifact === artifact) { setCanvasOpen(false); return; } setActiveArtifact(artifact); setCanvasOpen(true); }

  return <main className={`builder-workspace ${canvasOpen ? "canvas-open" : "canvas-closed"}`}>
    <section className="builder-chat" aria-label="Product conversation">
      <header className="builder-pane-head"><div><strong>Product workspace</strong>{organizations[0] && <span>{organizations[0].name}</span>}</div>{!organizations.length && <Link href="/onboarding">Set up organization</Link>}</header>
      <div className="builder-thread">
        <div className="message-list" aria-live="polite">{messages.map((message, index) => <div className={`builder-message ${message.role} ${message.state ?? ""}`} key={`${message.role}-${index}`}>{message.role === "assistant" && <span className="message-avatar">A</span>}<div><strong>{message.role === "assistant" ? "Autera" : "You"}</strong><p>{message.text}</p>{message.artifact && <button className={`artifact-card ${canvasOpen && activeArtifact === message.artifact ? "open" : ""}`} type="button" onClick={() => toggleArtifact(message.artifact!)} aria-expanded={canvasOpen && activeArtifact === message.artifact}><span className="artifact-icon"><Code2 size={22}/></span><span><strong>{message.artifact}</strong><small>{canvasOpen && activeArtifact === message.artifact ? "Click to close" : "Click to open code and preview"}</small></span></button>}{message.state === "success" && <Link href="/app/tasks">Open Task Factory</Link>}</div></div>)}{busy && <div className="builder-message assistant"><span className="message-avatar">A</span><div><strong>Autera</strong><p className="thinking"><LoaderCircle size={15}/>Compiling with your configured AI Gateway…</p></div></div>}</div>
      </div>
      <form className="builder-composer" onSubmit={(event) => { void submit(event); }}><textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Describe what you want to build…" aria-label="Product prompt" rows={3}/><div><button className="composer-send" type="submit" disabled={!prompt.trim() || busy} aria-label="Send prompt">{busy ? <LoaderCircle size={18}/> : <Send size={18}/>}</button></div></form>
    </section>
    {canvasOpen && <section className="builder-canvas" aria-label={`${activeArtifact} code and preview`}>
      <header className="canvas-head"><div className="mode-switch" role="group" aria-label="Canvas mode"><button className={mode === "code" ? "active" : ""} onClick={() => setMode("code")} type="button"><Code2 size={16}/>Code</button><button className={mode === "preview" ? "active" : ""} onClick={() => setMode("preview")} type="button"><Eye size={16}/>Preview</button></div><div className="canvas-actions"><span className="canvas-status"><span/>Starter ready</span><button type="button" onClick={() => void copyCode()} aria-label="Copy code" title="Copy code">{copied ? <Check size={17}/> : <Copy size={17}/>}</button><button type="button" onClick={downloadCode} aria-label="Download HTML" title="Download HTML"><Download size={17}/></button><button type="button" onClick={() => setCanvasOpen(false)} aria-label="Close artifact" title="Close artifact"><X size={18}/></button></div></header>
      <div className="file-tabs"><span className="active"><FileCode2 size={15}/>index.html</span></div>
      {mode === "code" ? <div className="code-stage"><div className="code-lines" aria-hidden="true">{starterCode.split("\n").map((_, index) => <span key={index}>{index + 1}</span>)}</div><pre><code>{highlightedCode.map((token, index) => index % 2 ? <span key={index} className={token.startsWith("<") ? "code-tag" : token.startsWith('"') ? "code-string" : "code-value"}>{token}</span> : token)}</code></pre></div> : <div className="preview-stage"><div className="preview-browser"><span/><span/><span/><div>Starter preview</div></div><iframe title="Autera starter preview" sandbox="" srcDoc={starterCode}/></div>}
    </section>}
  </main>;
}
