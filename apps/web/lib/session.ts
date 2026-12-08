import "server-only";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { z } from "zod";

const SessionSchema = z.object({ userId: z.string().uuid(), email: z.string().email(), name: z.string().min(1) });
export type Session = z.infer<typeof SessionSchema>;
const cookieName = "autera_session";

function key(): Uint8Array {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) throw new Error("Authentication is not configured. Set AUTH_SECRET to at least 32 characters.");
  return new TextEncoder().encode(value);
}

export function assertSessionConfigured(): void { key(); }

export async function createSession(session: Session): Promise<void> {
  const token = await new SignJWT(session).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("7d").setSubject(session.userId).sign(key());
  (await cookies()).set(cookieName, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 7 });
}

export async function readSession(): Promise<Session | null> {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return null;
  try {
    const result = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    return SessionSchema.parse(result.payload);
  } catch { return null; }
}

export async function deleteSession(): Promise<void> { (await cookies()).delete(cookieName); }
