import Link from "next/link";
import { MarketingNav } from "@/components/marketing-nav";
export const metadata = { title: "Documentation" };
export default function DocsPage() { return <><MarketingNav /><main><section className="shell hero" style={{ minHeight: 560, gridTemplateColumns: "1fr" }}><div><span className="eyebrow">Documentation</span><h1>From objective to evidence.</h1><p className="hero-copy">The product documentation is versioned with the source. Start with architecture, security and environment configuration.</p><div className="hero-actions"><Link className="button" href="/architecture">Architecture</Link><Link className="button secondary" href="/login">Open Mission Control</Link></div></div></section></main></>; }
