import { ZodError } from "zod";

export function apiError(error: unknown): Response {
  if (error instanceof ZodError) return Response.json({ error: { code: "invalid_request", message: "Request validation failed", details: error.flatten() } }, { status: 400 });
  const message = error instanceof Error ? error.message : "Unexpected error";
  if (message.includes("not configured") || message.includes("Set DATABASE_URL")) return Response.json({ error: { code: "service_unconfigured", message } }, { status: 503 });
  console.error(error);
  return Response.json({ error: { code: "internal_error", message: "The operation could not be completed" } }, { status: 500 });
}
