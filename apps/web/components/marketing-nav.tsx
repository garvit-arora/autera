import Link from "next/link";
import { Logo } from "./logo";

export function MarketingNav() {
  return <header className="marketing-nav"><div className="shell nav-inner"><Logo /><nav className="nav-links" aria-label="Primary"><Link href="/#system">System</Link><Link href="/architecture">Architecture</Link><Link href="/research">Research</Link><Link href="/docs">Docs</Link><Link className="button secondary" href="/login">Sign in</Link><Link className="button" href="/signup">Build your factory</Link></nav></div></header>;
}
