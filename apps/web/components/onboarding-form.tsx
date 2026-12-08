"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import styles from "./onboarding-form.module.css";

const steps = [
  { title: "About the organization", help: "Give your workspace a name and an address-friendly slug." },
  { title: "Engineering objective", help: "Describe what you want your team to accomplish." },
  { title: "Budget and workers", help: "Set the daily spending and parallel worker limits." },
] as const;

const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export function OnboardingForm({ requestId, initialError }: { requestId: string; initialError?: string }) {
  const enhanced = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  const headings = useRef<Array<HTMLHeadingElement | null>>([]);

  function goTo(index: number) {
    setStep(index);
    requestAnimationFrame(() => headings.current[index]?.focus());
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const form = event.currentTarget;
    const invalid = Array.from(form.elements).find((field): field is HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement =>
      (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement) &&
      field.willValidate && !field.validity.valid,
    );
    if (step < steps.length - 1) {
      const currentFields = form.querySelector('[data-step="' + step + '"]');
      const invalidHere = Array.from(currentFields?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("input, textarea, select") ?? [])
        .find(field => !field.validity.valid);
      if (invalidHere) invalidHere.reportValidity();
      else goTo(step + 1);
      return;
    }
    if (invalid) {
      const invalidStep = Number(invalid.closest<HTMLElement>("[data-step]")?.dataset.step ?? step);
      setStep(invalidStep);
      requestAnimationFrame(() => invalid.reportValidity());
      return;
    }

    setBusy(true);
    setError(undefined);
    const values = new URLSearchParams();
    for (const [name, value] of new FormData(form)) {
      if (typeof value === "string") values.set(name, value);
    }
    try {
      const response = await fetch("/api/v1/organizations", {
        method: "POST",
        headers: { accept: "application/json" },
        body: values,
      });
      const result = await response.json() as { organization?: { slug: string }; error?: { code?: string; message?: string } };
      if (!response.ok || !result.organization) {
        if (result.error?.code === "slug_exists") goTo(0);
        throw new Error(result.error?.message ?? "Organization creation failed");
      }
      window.location.replace("/app/builder");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Organization creation failed");
    } finally {
      setBusy(false);
    }
  }

  return <main className={styles.page}>
    <div className={styles.frame}>
      <aside className={styles.guide} aria-label="Organization setup progress">
        <Link href="/app/builder" className={styles.backLink} aria-label="Back to builder" title="Back to builder"><ChevronLeft size={19}/></Link>
        <span className={styles.brand}>Autera</span>
        <ol className={styles.steps}>
          {steps.map(({ title }, index) => (
            <li key={title} className={styles.step} aria-current={index === step ? "step" : undefined} data-complete={index < step || undefined}>
              <span className={styles.marker} aria-hidden="true" />
              {enhanced && index < step ? <button type="button" onClick={() => goTo(index)}>{title}</button> : <span>{title}</span>}
            </li>
          ))}
        </ol>
        <Link className={styles.help} href="/docs">Setup documentation</Link>
      </aside>

      <form className={styles.card} method="post" action="/api/v1/organizations" noValidate={enhanced}
        onSubmit={event => { void submit(event); }}>
        <input type="hidden" name="requestId" value={requestId} />
        {error && <div className={styles.error} role="alert">{error}</div>}
        {steps.map(({ title, help }, index) => (
          <section data-step={index} key={title} hidden={enhanced && step !== index} className={styles.stage}>
            <header className={styles.heading}>
              <p>Step {index + 1} of {steps.length}</p>
              <h1 tabIndex={-1} ref={element => { headings.current[index] = element; }}>{title}</h1>
              <span>{help}</span>
            </header>

            <div className={styles.fields}>
              {index === 0 && <>
                <label>Organization name<input name="name" autoComplete="organization" minLength={2} maxLength={100} required placeholder="Acme Engineering" /></label>
                <label>Organization slug<input name="slug" pattern="[a-z0-9]+(?:\x2d[a-z0-9]+)*" minLength={2} maxLength={50} required placeholder="acme-engineering" /></label>
                <label className={styles.full}><span>Description <small>(optional)</small></span><textarea name="description" maxLength={1000} placeholder="What does your organization build?" /></label>
              </>}
              {index === 1 && <>
                <label className={styles.full}>Primary engineering objective<textarea name="objective" minLength={10} maxLength={4000} required placeholder="Improve the reliability of our API." /></label>
                <label className={styles.full}><span>Technology stack <small>(optional)</small></span><input name="technologyStack" placeholder="TypeScript, Next.js, PostgreSQL" /></label>
              </>}
              {index === 2 && <>
                <label>Daily AI budget (USD)<input name="dailyBudgetUsd" type="number" min="0.1" max="10000" step="0.01" defaultValue="2.00" required /></label>
                <label>Maximum concurrent workers<select name="maxConcurrentWorkers" defaultValue="2">{[1, 2, 3, 5].map(count => <option value={count} key={count}>{count} {count === 1 ? "worker" : "workers"}</option>)}</select></label>
              </>}
            </div>
          </section>
        ))}
        <div className={styles.actions}>
          {enhanced && step > 0 && <button type="button" className={styles.previous} onClick={() => goTo(step - 1)} disabled={busy}>Back</button>}
          <button type="submit" className={styles.next} disabled={busy}>
            {enhanced && step < steps.length - 1 ? "Next" : busy ? "Creating organization…" : "Create organization"}
          </button>
        </div>
      </form>
    </div>
  </main>;
}
