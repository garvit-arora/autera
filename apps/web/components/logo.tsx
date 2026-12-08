import Link from "next/link";

export function Logo({ href = "/" }: { href?: string }) {
  return <Link className="brand" href={href} aria-label="Autera home"><span className="brand-mark">A</span><span>AUTERA</span></Link>;
}
