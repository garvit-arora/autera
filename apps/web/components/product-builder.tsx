"use client";

import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Code2, Copy, Download, Eye, FileCode2, LoaderCircle, Paperclip, Pencil, Send, X } from "lucide-react";

type Artifact = { id: string; name: string; source: string };
type Message = {
  role: "assistant" | "user";
  text?: string;
  state?: "error" | "success";
  planned?: boolean;
  fresh?: boolean;
  artifact?: Artifact;
};
type SavedTurn = { id: string; prompt: string; reply: string | null; status: "pending" | "success" | "error"; mode: "chat" | "plan" };

const previewPolicy = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; font-src data:; form-action \'none\'; base-uri \'none\'">';
const maxFileSize = 1024 * 1024;

export function ProductBuilder({ organizations, inferenceReady, chatId, initialTurns }: {
  organizations: Array<{ id: string; name: string }>;
  inferenceReady: boolean;
  chatId?: string;
  initialTurns: SavedTurn[];
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"code" | "preview">("code");
  const [artifact, setArtifact] = useState<Artifact>();
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<Message[]>(() => initialTurns.flatMap((turn): Message[] => [
    { role: "user", text: turn.prompt },
    { role: "assistant", text: turn.reply ?? "No reply has been saved for this request.", state: turn.status === "pending" ? undefined : turn.status, planned: turn.mode === "plan" },
  ]));
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedReply, setCopiedReply] = useState<number>();
  const [editing, setEditing] = useState(false);
  const [fileError, setFileError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const promptInput = useRef<HTMLTextAreaElement>(null);
  const thread = useRef<HTMLDivElement>(null);
  const organization = organizations[0];
  const [intent, setIntent] = useState<"chat" | "plan">("chat");
  const canSend = Boolean(organization) && prompt.trim().length >= 2 && !busy;
  const empty = messages.length === 0;

  useLayoutEffect(() => {
    const field = promptInput.current;
    if (!field || CSS.supports("field-sizing", "content")) return;
    field.style.height = "auto";
    field.style.height = field.scrollHeight + "px";
  }, [prompt]);

  useLayoutEffect(() => {
    const list = thread.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length, busy]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = prompt.trim();
    if (!organization || !canSend) return;
    const selectedChat = chatId ?? crypto.randomUUID();

    setMessages(current => [...current, { role: "user", text: value }]);
    setPrompt("");
    setBusy(true);
    try {
      const response = await fetch("/api/v1/objectives/compile", {
        method: "POST",
        headers: { "content-type": "application/json", "idempotency-key": crypto.randomUUID() },
        body: JSON.stringify({ organizationId: organization.id, title: value.slice(0, 120), statement: value, priority: 50, chatId: selectedChat, mode: intent }),
      });
      const result = await response.json() as {
        error?: { message?: string };
        history?: { chatId: string; reply: string | null; status: SavedTurn["status"]; mode: SavedTurn["mode"] };
      };
      if (result.history) {
        const { reply, status } = result.history;
        setMessages(current => [...current, {
          role: "assistant",
          text: reply ?? result.error?.message ?? "No reply has been saved for this request.",
          state: status === "pending" ? undefined : status,
          planned: result.history?.mode === "plan",
          fresh: true,
        }]);
        const location = new URL(window.location.href);
        if (location.pathname === "/app/builder" && (location.searchParams.get("chat") ?? undefined) === chatId) {
          if (!chatId) router.replace("/app/builder?chat=" + selectedChat, { scroll: false });
          router.refresh();
        }
        return;
      }
      if (!response.ok) throw new Error(result.error?.message ?? "Objective compilation failed");
      throw new Error("The server did not return a saved chat.");
    } catch (cause) {
      setMessages(current => [...current, { role: "assistant", text: cause instanceof Error ? cause.message : "Objective compilation failed", state: "error" }]);
      setPrompt(current => current || value);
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

  async function copyReply(index: number, reply: string) {
    try {
      await navigator.clipboard.writeText(reply);
      setCopiedReply(index);
      setFileError("");
    } catch {
      setFileError("Clipboard access is unavailable.");
    }
  }

  return (
    <main className={"builder-workspace " + (artifact ? "canvas-open" : "canvas-closed")}>
      <section className={empty ? "builder-chat builder-empty" : "builder-chat"} aria-label="Product conversation">
        <div className="builder-thread" ref={thread}>
          <div className="message-list" aria-live="polite">
            {messages.map((message, index) => (
              <div className={`builder-message ${message.role} ${message.state ?? ""} ${message.fresh ? "builder-message-new" : ""}`} key={index}>
                {message.role === "assistant" && <span className="message-avatar" aria-hidden="true"><Code2 size={20}/></span>}
                <div>
                  <strong className={message.role === "user" ? "sr-only" : "builder-speaker"}>{message.role === "assistant" ? "Autera" : "You"}</strong>
                  {message.text && <p className="builder-reply-text">{message.text}</p>}
                  {message.artifact && <button className="artifact-card" type="button"
                    onClick={() => { if (message.artifact) toggleArtifact(message.artifact); }}
                    aria-expanded={artifact?.id === message.artifact.id}>
                    <span className="artifact-icon"><Code2 size={22}/></span>
                    <span><strong>{message.artifact.name}</strong><small>{artifact?.id === message.artifact.id ? "Close file" : "Open code and preview"}</small></span>
                  </button>}
                  {message.state === "success" && message.planned && <Link href="/app/tasks">Review proposed tasks</Link>}
                  {message.role === "assistant" && message.text && message.state !== "error" && <div className="builder-reply-actions">
                    <button type="button" aria-label={copiedReply === index ? "Reply copied" : "Copy reply"} title="Copy reply"
                      onClick={() => { void copyReply(index, message.text ?? ""); }}>
                      {copiedReply === index ? <Check size={16}/> : <Copy size={16}/>}
                    </button>
                  </div>}
                </div>
              </div>
            ))}
            {busy && <div className="builder-message assistant builder-message-new">
              <span className="message-avatar" aria-hidden="true"><Code2 size={20}/></span>
              <div><strong className="builder-speaker">Autera</strong><p className="builder-reply-pending">{intent === "plan" ? "Preparing a workflow…" : "Thinking…"}</p></div>
            </div>}
          </div>
        </div>
        <div className="builder-compose-area">
        {empty && <h1>What can I help you with?</h1>}
        <form className="builder-composer" onSubmit={event => { void submit(event); }}>
          <textarea ref={promptInput} value={prompt} onChange={event => setPrompt(event.target.value)}
            onKeyDown={event => {
              if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
              event.preventDefault();
              if (canSend) event.currentTarget.form?.requestSubmit();
            }}
            placeholder="Describe what you want to build…"
            aria-label="Product prompt" aria-describedby="builder-prompt-help" minLength={2} maxLength={8000} rows={1}/>
          {fileError && <p className="builder-file-error" role="alert">{fileError}</p>}
          <div>
            <input ref={fileInput} type="file" accept=".html,.htm,text/html" hidden onChange={event => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (file) void attachFile(file);
            }}/>
            <button className="builder-attach" type="button" onClick={() => fileInput.current?.click()} aria-label="Attach HTML file" title="Attach HTML file"><Paperclip size={18}/></button>
            <select className="builder-intent" aria-label="Prompt mode" value={intent} disabled={busy}
              onChange={event => setIntent(event.target.value === "plan" ? "plan" : "chat")}>
              <option value="chat">Chat</option><option value="plan">Plan workflow</option>
            </select>
            <button className="composer-send" type="submit" disabled={!canSend} aria-label="Send prompt">
              {busy ? <LoaderCircle size={18}/> : <Send size={18}/>}
            </button>
          </div>
        </form>
        <p id="builder-prompt-help" className="builder-prompt-help">{!organization
          ? <Link href="/onboarding">Set up an organization to send objectives</Link>
          : intent === "plan" ? "Describe a goal in at least 20 characters. Autera proposes tasks for review."
            : !inferenceReady ? <Link href="/docs#local-ai">Connect an AI provider for model replies</Link>
              : "Enter to send · Shift+Enter for a new line"}</p>
        </div>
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
