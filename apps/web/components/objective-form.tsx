"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function ObjectiveForm({ organizations }: { organizations: Array<{ id: string; name: string }> }) {
  const router = useRouter(); const [busy, setBusy] = useState(false); const [error, setError] = useState<string>();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(undefined);
    try {
      const body = Object.fromEntries(new FormData(event.currentTarget));
      const response = await fetch("/api/v1/objectives/compile", { method: "POST", headers: { "content-type": "application/json", "idempotency-key": crypto.randomUUID() }, body: JSON.stringify(body) });
      const result = await response.json() as { objective?: { id: string }; tasks?: unknown[]; error?: { message?: string } };
      if (!response.ok) throw new Error(result.error?.message ?? "Objective compilation failed");
      router.push("/app/tasks"); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Objective compilation failed"); } finally { setBusy(false); }
  }
  return <form className="onboarding-form" onSubmit={(event) => { void submit(event); }}>
    <label>Organization<select name="organizationId" required>{organizations.map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}</select></label>
    <label>Priority<select name="priority" defaultValue="50"><option value="25">Low</option><option value="50">Normal</option><option value="75">High</option><option value="100">Critical</option></select></label>
    <label className="full">Objective title<input name="title" minLength={3} maxLength={160} required placeholder="Add cursor-based API pagination" /></label>
    <label className="full">Engineering objective<textarea name="statement" minLength={20} maxLength={8000} required placeholder="Implement cursor-based pagination for the orders API without changing existing default behavior. Add contract tests and documentation." /></label>
    {error && <div className="form-error full" role="alert">{error}</div>}
    <div className="onboarding-actions"><button className="button" disabled={busy || organizations.length === 0}>{busy ? "Compiling objective…" : "Compile into tasks"}</button></div>
  </form>;
}
