import { NextRequest } from "next/server";

export function getAppUrl(req: NextRequest): string {
  // Env var takes priority
  const env = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL;
  if (env) return env.replace(/\/$/, "");

  // Use forwarded host from reverse proxy
  const proto = req.headers.get("x-forwarded-proto") ?? "https";
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "dm.goodpeople.tr";
  return `${proto}://${host}`.replace(/\/$/, "");
}
