"use client";
import { useState, type FormEvent } from "react";

export function OnboardingForm({ requestId, initialError }: { requestId: string; initialError?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(undefined);
    const values = new URLSearchParams();
    for (const [name, value] of new FormData(event.currentTarget)) {
      if (typeof value === "string") values.set(name, value);
    }
    try {
      const response = await fetch("/api/v1/organizations", {
        method: "POST",
        headers: { accept: "application/json" },
        body: values,
      });
      const result = await response.json() as { organization?: { slug: string }; error?: { message?: string } };
      if (!response.ok || !result.organization) throw new Error(result.error?.message ?? "Organization creation failed");
      window.location.replace("/app/builder");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Organization creation failed"); } finally { setBusy(false); }
  }
  return <form className="onboarding-form" method="post" action="/api/v1/organizations" onSubmit={(event) => { void submit(event); }}>
    <input type="hidden" name="requestId" value={requestId} />
    <label>Organization name<input name="name" minLength={2} maxLength={100} required placeholder="Acme Engineering" /></label>
    <label>Organization slug<input name="slug" pattern="[a-z0-9]+(?:\x2d[a-z0-9]+)*" minLength={2} maxLength={50} required placeholder="acme-engineering" /></label>
    <label className="full">Description<textarea name="description" maxLength={1000} placeholder="What does this engineering organization build?" /></label>
    <label className="full">Primary engineering objective<textarea name="objective" minLength={10} maxLength={4000} required placeholder="Improve the reliability of our API while keeping delivery cost bounded." /></label>
    <label className="full">Technology stack<input name="technologyStack" placeholder="TypeScript, Next.js, PostgreSQL" /></label>
    <label>Daily AI budget (USD)<input name="dailyBudgetUsd" type="number" min="0.1" max="10000" step="0.01" defaultValue="2.00" required /></label>
    <label>Maximum concurrent workers<select name="maxConcurrentWorkers" defaultValue="2"><option value="1">1 worker</option><option value="2">2 workers</option><option value="3">3 workers</option><option value="5">5 workers</option></select></label>
    {error && <div className="form-error full" role="alert">{error}</div>}
    <div className="onboarding-actions"><button className="button" disabled={busy}>{busy ? "Creating factory…" : "Create organization"}</button></div>
  </form>;
}
