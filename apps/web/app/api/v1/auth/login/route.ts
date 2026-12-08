import { compare } from "bcryptjs";
import { z } from "zod";
import { database } from "@autera/database";
import { createSession } from "@/lib/session";
import { apiError, readAuthBody, rejectCrossOriginAuth } from "@/lib/http";

const LoginSchema = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(200) });
export async function POST(request: Request) {
  const forbidden = rejectCrossOriginAuth(request);
  if (forbidden) return forbidden;
  try {
    const { fields, nativeForm } = await readAuthBody(request);
    const input = LoginSchema.parse(fields);
    const [user] = await database()<[{ id: string; email: string; name: string; password_hash: string | null }]>`SELECT id, email, name, password_hash FROM users WHERE email = ${input.email}`;
    if (!user?.password_hash || !(await compare(input.password, user.password_hash))) return Response.json({ error: { code: "invalid_credentials", message: "Email or password is incorrect" } }, { status: 401 });
    await createSession({ userId: user.id, email: user.email, name: user.name });
    if (nativeForm) return new Response(null, { status: 303, headers: { Location: "/app/builder" } });
    return Response.json({ user: { id: user.id, email: user.email, name: user.name } });
  } catch (error) { return apiError(error); }
}
