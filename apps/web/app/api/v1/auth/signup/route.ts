import { hash } from "bcryptjs";
import { z } from "zod";
import { database } from "@autera/database";
import { createSession } from "@/lib/session";
import { apiError } from "@/lib/http";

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
  try {
    const input = SignupSchema.parse(await request.json());
    const passwordHash = await hash(input.password, 12);
    const [user] = await database()<[{ id: string; email: string; name: string }]>`
      INSERT INTO users (email, name, password_hash, github_username)
      VALUES (${input.email}, ${input.name}, ${passwordHash}, ${input.githubUsername || null})
      ON CONFLICT (email) DO NOTHING RETURNING id, email, name
    `;
    if (!user) return Response.json({ error: { code: "email_exists", message: "An account already exists for that email" } }, { status: 409 });
    await createSession({ userId: user.id, email: user.email, name: user.name });
    return Response.json({ user: { id: user.id, email: user.email, name: user.name } }, { status: 201 });
  } catch (error) { return apiError(error); }
}
