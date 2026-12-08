import Link from "next/link";
import { MarketingNav } from "@/components/marketing-nav";
export const metadata = { title: "Documentation" };
export default function DocsPage() {
  return <>
    <MarketingNav />
    <main>
      <section className="shell hero" style={{ minHeight: 560, gridTemplateColumns: "1fr" }}>
        <div><h1>Autera documentation</h1><p className="hero-copy">Set up a workspace, connect an AI provider, and review proposed tasks and execution evidence.</p><div className="hero-actions"><Link className="button" href="/architecture">Architecture</Link><Link className="button secondary" href="/login">Open workspace</Link></div></div>
      </section>
      <section className="section" id="usage-policies"><div className="shell">
        <h2>Usage policies</h2>
        <p>Submit work only for organizations, repositories, and systems you are authorized to use. Keep credentials out of prompts and attachments.</p>
        <p>Review proposed tasks and verify their evidence before relying on results. Keep organization access, budgets, and approval requirements in place when connecting an integration.</p>
      </div></section>
      <section className="section" id="local-ai"><div className="shell">
        <h2>Use AI without deploying Autera</h2>
        <p>Netlify AI Gateway requires an eligible plan and at least one production deploy for the linked project. After activation, Netlify Dev can access the gateway locally.</p>
        <p>For a project that has never deployed, use a direct provider key. Add these settings to the server-side <code>.env</code> and restart Netlify Dev.</p>
        <pre>{`AUTERA_AI_PROVIDER=openrouter
OPENROUTER_API_KEY=your-server-only-key
AUTERA_PLANNING_MODEL=provider/model`}</pre>
        <p>Replace <code>provider/model</code> with a model that supports JSON output. Keep API keys in the server environment.</p>
        <h3>Use Tinker with Inkling 2 Small</h3>
        <p>Replace the provider, key, and model entries in your <code>.env</code> and restart the local server.</p>
        <pre>{`AUTERA_AI_PROVIDER=tinker
TINKER_API_KEY=your-server-only-key
AUTERA_PLANNING_MODEL=thinkingmachines/Inkling-2-Small`}</pre>
        <p>Autera validates Tinker’s text response before creating tasks. <a href="https://tinker-docs.thinkingmachines.ai/inference/openai/overview/">Tinker inference documentation</a></p>
        <p><a href="https://docs.netlify.com/build/ai-gateway/overview/">Netlify AI Gateway documentation</a></p>
      </div></section>
    </main>
  </>;
}
