import { ZodError } from "zod";

export async function readAuthBody(request: Request) {
  const nativeForm = request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded") ?? false;
  return { nativeForm, fields: nativeForm ? Object.fromEntries(await request.formData()) : await request.json() as unknown };
}

export function rejectCrossOriginAuth(request: Request): Response | undefined {
  const site = request.headers.get("sec-fetch-site");
  if (site === "cross-site" || site === "same-site") {
    return Response.json({ error: { code: "forbidden", message: "Open this form from Autera to continue" } }, { status: 403 });
  }
}

export function apiError(error: unknown): Response {
  if (error instanceof ZodError) return Response.json({ error: { code: "invalid_request", message: "Request validation failed", details: error.flatten() } }, { status: 400 });
  const message = error instanceof Error ? error.message : "Unexpected error";
  if (message.includes("not configured") || message.includes("Set DATABASE_URL")) return Response.json({ error: { code: "service_unconfigured", message } }, { status: 503 });
  console.error(error);
  return Response.json({ error: { code: "internal_error", message: "The operation could not be completed" } }, { status: 500 });
}
