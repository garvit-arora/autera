import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";

export async function GET() {
  const clientId = process.env.GITHUB_CLIENT_ID; const appUrl = process.env.APP_URL;
  if (!clientId || !appUrl) return Response.json({ error: { code: "github_unconfigured", message: "GitHub OAuth is not configured" } }, { status: 503 });
  const state = randomBytes(24).toString("base64url");
  (await cookies()).set("github_oauth_state", state, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 600 });
  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", clientId); url.searchParams.set("redirect_uri", `${appUrl}/api/v1/auth/github/callback`); url.searchParams.set("scope", "read:user user:email"); url.searchParams.set("state", state);
  return Response.redirect(url);
}
