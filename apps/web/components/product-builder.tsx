"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Check, Code2, Copy, Download, Eye, FileCode2, LoaderCircle, Paperclip, Pencil, Send, X } from "lucide-react";

type Artifact = { id: string; name: string; source: string };
type Message = {
  role: "assistant" | "user";
  text?: string;
  state?: "error" | "success";
  artifact?: Artifact;
};

const previewPolicy = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; font-src data:; form-action \'none\'; base-uri \'none\'">';
const maxFileSize = 1024 * 1024;

export function ProductBuilder({ organizations }: { organizations: Array<{ id: string; name: string }> }) {
  const [mode, setMode] = useState<"code" | "preview">("code");
  const [artifact, setArtifact] = useState<Artifact>();
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [fileError, setFileError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const organization = organizations[0];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = prompt.trim();
    if (!organization || value.length < 20 || busy) return;

    setMessages(current => [...current, { role: "user", text: value }]);
    setPrompt("");
    setBusy(true);
    try {
      const response = await fetch("/api/v1/objectives/compile", {
        method: "POST",
        headers: { "content-type": "application/json", "idempotency-key": crypto.randomUUID() },
        body: JSON.stringify({ organizationId: organization.id, title: value.slice(0, 120), statement: value, priority: 50 }),
      });
      const result = await response.json() as { tasks?: unknown[]; objective?: { summary?: string }; error?: { message?: string } };
      if (!response.ok) throw new Error(result.error?.message ?? "Objective compilation failed");
      const summary = result.objective?.summary ?? "Objective compiled";
      setMessages(current => [...current, { role: "assistant", text: summary + " · Tasks proposed: " + (result.tasks?.length ?? 0) + ".", state: "success" }]);
    } catch (cause) {
      setMessages(current => [...current, { role: "assistant", text: cause instanceof Error ? cause.message : "Objective compilation failed", state: "error" }]);
    } finally {
      setBusy(false);
    }
  }

  async function attachFile(file: File) {
    setFileError("");
    if (!/\.html?$/i.test(file.name) || file.size > maxFileSize) {
      setFileError("Choose an HTML file no larger than 1 MB.");
      return;
    }
    try {
      const source = await file.text();
      setMessages(current => [...current, {
        role: "user",
        artifact: { id: crypto.randomUUID(), name: file.name, source },
      }]);
    } catch {
      setFileError("Could not read this file.");
    }
  }

  function toggleArtifact(file: Artifact) {
    setArtifact(artifact?.id === file.id ? undefined : file);
    setMode("code");
    setCopied(false);
    setEditing(false);
    setFileError("");
  }

  function editSource(source: string) {
    if (!artifact) return;
    const updated = { ...artifact, source };
    setArtifact(updated);
    setCopied(false);
    setMessages(current => current.map(message =>
      message.artifact?.id === updated.id ? { ...message, artifact: updated } : message,
    ));
  }

  async function copyCode() {
    if (!artifact) return;
    try {
      await navigator.clipboard.writeText(artifact.source);
      setCopied(true);
      setFileError("");
    } catch {
      setFileError("Clipboard access is unavailable. You can download the file instead.");
    }
  }

  function downloadCode() {
    if (!artifact) return;
    const url = URL.createObjectURL(new Blob([artifact.source], { type: "text/html" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = artifact.name;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <main className={"builder-workspace " + (artifact ? "canvas-open" : "canvas-closed")}>
      <section className="builder-chat" aria-label="Product conversation">
        <header className="builder-pane-head">
          <div><strong>Product workspace</strong>{organization && <span>{organization.name}</span>}</div>
          {!organization && <Link href="/onboarding">Set up organization</Link>}
        </header>
        <div className="builder-thread">
          <div className="message-list" aria-live="polite">
            {messages.map((message, index) => (
              <div className={"builder-message " + message.role + " " + (message.state ?? "")} key={index}>
                {message.role === "assistant" && <span className="message-avatar">A</span>}
                <div>
                  <strong>{message.role === "assistant" ? "Autera" : "You"}</strong>
                  {message.text && <p>{message.text}</p>}
                  {message.artifact && <button className="artifact-card" type="button"
                    onClick={() => { if (message.artifact) toggleArtifact(message.artifact); }}
                    aria-expanded={artifact?.id === message.artifact.id}>
                    <span className="artifact-icon"><Code2 size={22}/></span>
                    <span><strong>{message.artifact.name}</strong><small>{artifact?.id === message.artifact.id ? "Close file" : "Open code and preview"}</small></span>
                  </button>}
                  {message.state === "success" && <Link href="/app/tasks">Open Task Factory</Link>}
                </div>
              </div>
            ))}
            {busy && <p className="thinking"><LoaderCircle size={15}/>Compiling objective…</p>}
          </div>
        </div>
        <form className="builder-composer" onSubmit={event => { void submit(event); }}>
          <textarea value={prompt} onChange={event => setPrompt(event.target.value)}
            placeholder={organization ? "Describe what you want to build…" : "Set up an organization to send objectives"}
            aria-label="Product prompt" disabled={!organization} minLength={20} maxLength={8000} rows={3}/>
          {fileError && <p className="builder-file-error" role="alert">{fileError}</p>}
          <div>
            <input ref={fileInput} type="file" accept=".html,.htm,text/html" hidden onChange={event => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (file) void attachFile(file);
            }}/>
            <button className="builder-attach" type="button" onClick={() => fileInput.current?.click()} aria-label="Attach HTML file" title="Attach HTML file"><Paperclip size={18}/></button>
            <button className="composer-send" type="submit" disabled={!organization || prompt.trim().length < 20 || busy} aria-label="Send prompt">
              {busy ? <LoaderCircle size={18}/> : <Send size={18}/>}
            </button>
          </div>
        </form>
      </section>
      {artifact && <section className="builder-canvas" aria-label={artifact.name + " code and preview"}>
        <header className="canvas-head">
          <div className="mode-switch" role="group" aria-label="Canvas mode">
            <button className={mode === "code" ? "active" : ""} aria-pressed={mode === "code"} onClick={() => setMode("code")} type="button"><Code2 size={16}/>Code</button>
            <button className={mode === "preview" ? "active" : ""} aria-pressed={mode === "preview"} onClick={() => setMode("preview")} type="button"><Eye size={16}/>Preview</button>
          </div>
          <div className="canvas-actions">
            {mode === "code" && <button type="button" aria-pressed={editing} aria-label="Edit HTML" title="Edit HTML" onClick={() => setEditing(current => !current)}><Pencil size={17}/></button>}
            <button type="button" onClick={() => void copyCode()} aria-label={copied ? "Code copied" : "Copy code"}>{copied ? <Check size={17}/> : <Copy size={17}/>}</button>
            <button type="button" onClick={downloadCode} aria-label="Download HTML"><Download size={17}/></button>
            <button type="button" onClick={() => setArtifact(undefined)} aria-label="Close artifact"><X size={18}/></button>
          </div>
        </header>
        <div className="file-tabs"><span className="active"><FileCode2 size={15}/>{artifact.name}</span></div>
        {mode === "code"
          ? editing ? <textarea className="artifact-editor" aria-label="Edit HTML source" spellCheck={false}
              maxLength={maxFileSize} value={artifact.source} onChange={event => editSource(event.target.value)}/>
            : <div className="code-stage" tabIndex={0} aria-label="HTML source">
              <div className="code-lines" aria-hidden="true">{artifact.source.split("\n").map((_, index) => <span key={index}>{index + 1}</span>)}</div>
              <pre><code>{artifact.source}</code></pre>
            </div>
          : <div className="preview-stage"><iframe title={"Preview of " + artifact.name} sandbox="" srcDoc={previewPolicy + artifact.source}/></div>}
      </section>}
    </main>
  );
}
