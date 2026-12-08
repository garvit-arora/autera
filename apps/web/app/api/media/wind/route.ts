const WIND_VIDEO_URL = "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261204_012027_448324b2-f1f7-48a8-8981-0699adc017d7.mp4";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const upstream = await fetch(WIND_VIDEO_URL, { cache: "force-cache" });
  if (!upstream.ok || !upstream.body) return new Response("Wind asset unavailable", { status: 502 });
  return new Response(upstream.body, {
    headers: {
      "content-type": upstream.headers.get("content-type") ?? "video/mp4",
      "content-length": upstream.headers.get("content-length") ?? "2912226",
      "cache-control": "public, max-age=86400, s-maxage=604800, immutable"
    }
  });
}
