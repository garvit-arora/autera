import { hash } from "bcryptjs";
import { z } from "zod";
import { database } from "@autera/database";
import { assertSessionConfigured, createSession } from "@/lib/session";
import { apiError, readAuthBody, rejectCrossOriginAuth } from "@/lib/http";

const githubUsername = /^[a-z0-9]+(?:-[a-z0-9]+)*$/i;
const SignupSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(12).max(200),
  githubUsername: z.string().trim().toLowerCase().max(39)
    .refine(value => value === "" || githubUsername.test(value), "Enter a valid GitHub username.")
    .optional(),
});

export async function POST(request: Request) {
  const forbidden = rejectCrossOriginAuth(request);
  if (forbidden) return forbidden;
  try {
    const { fields, nativeForm } = await readAuthBody(request);
    const input = SignupSchema.parse(fields);
    assertSessionConfigured();
    const passwordHash = await hash(input.password, 12);
    const [user] = await database()<[{ id: string; email: string; name: string }]>`
      INSERT INTO users (email, name, password_hash, github_username)
      VALUES (${input.email}, ${input.name}, ${passwordHash}, ${input.githubUsername || null})
      ON CONFLICT (email) DO NOTHING RETURNING id, email, name
    `;
    if (!user) return Response.json({ error: { code: "email_exists", message: "An account already exists for that email" } }, { status: 409 });
    await createSession({ userId: user.id, email: user.email, name: user.name });
    if (nativeForm) return new Response(null, { status: 303, headers: { Location: "/app/builder" } });
    return Response.json({ user: { id: user.id, email: user.email, name: user.name } }, { status: 201 });
  } catch (error) { return apiError(error); }
}
