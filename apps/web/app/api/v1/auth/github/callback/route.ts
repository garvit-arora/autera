import { cookies } from "next/headers";
import { database } from "@autera/database";
import { createSession } from "@/lib/session";

interface GitHubUser { id: number; login: string; name: string | null; email: string | null; avatar_url: string | null }
interface GitHubEmail { email: string; primary: boolean; verified: boolean }

export async function GET(request: Request) {
  const appUrl = process.env.APP_URL ?? new URL(request.url).origin;
  const url = new URL(request.url); const code = url.searchParams.get("code"); const state = url.searchParams.get("state");
  const cookieStore = await cookies(); const expectedState = cookieStore.get("github_oauth_state")?.value; cookieStore.delete("github_oauth_state");
  if (!code || !state || !expectedState || state !== expectedState) return Response.redirect(`${appUrl}/login?error=invalid_oauth_state`);
  if (!process.env.GITHUB_CLIENT_ID || !process.env.GITHUB_CLIENT_SECRET) return Response.redirect(`${appUrl}/login?error=github_unconfigured`);
  const tokenResponse = await fetch("https://github.com/login/oauth/access_token", { method: "POST", headers: { accept: "application/json", "content-type": "application/json" }, body: JSON.stringify({ client_id: process.env.GITHUB_CLIENT_ID, client_secret: process.env.GITHUB_CLIENT_SECRET, code }) });
  const tokenResult = await tokenResponse.json() as { access_token?: string; error?: string };
  if (!tokenResult.access_token) return Response.redirect(`${appUrl}/login?error=${encodeURIComponent(tokenResult.error ?? "oauth_exchange_failed")}`);
  const headers = { authorization: `Bearer ${tokenResult.access_token}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28" };
  const [userResponse, emailsResponse] = await Promise.all([fetch("https://api.github.com/user", { headers }), fetch("https://api.github.com/user/emails", { headers })]);
  if (!userResponse.ok || !emailsResponse.ok) return Response.redirect(`${appUrl}/login?error=github_profile_failed`);
  const profile = await userResponse.json() as GitHubUser; const emails = await emailsResponse.json() as GitHubEmail[];
  const email = profile.email ?? emails.find((item) => item.primary && item.verified)?.email;
  if (!email) return Response.redirect(`${appUrl}/login?error=verified_email_required`);
  const sql = database();
  const [existingByGitHub] = await sql<Array<{ id: string; email: string; name: string }>>`SELECT id, email, name FROM users WHERE github_user_id=${profile.id}`;
  let user = existingByGitHub;
  if (!user) {
    const [emailOwner] = await sql<Array<{ id: string }>>`SELECT id FROM users WHERE email=${email.toLowerCase()}`;
    if (emailOwner) return Response.redirect(`${appUrl}/login?error=sign_in_to_link_github`);
    [user] = await sql<Array<{ id: string; email: string; name: string }>>`INSERT INTO users (email, name, github_user_id, avatar_url) VALUES (${email.toLowerCase()}, ${profile.name ?? profile.login}, ${profile.id}, ${profile.avatar_url}) RETURNING id, email, name`;
  }
  if (!user) return Response.redirect(`${appUrl}/login?error=account_creation_failed`);
  await createSession({ userId: user.id, email: user.email, name: user.name });
  return Response.redirect(`${appUrl}/app`);
}
