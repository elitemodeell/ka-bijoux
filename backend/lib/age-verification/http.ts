import { NextRequest } from "next/server";

export function isSameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  const allowed = process.env.AGE_PUBLIC_ORIGIN ?? "https://kabijoux.com.br";
  return origin === allowed && req.headers.get("sec-fetch-site") !== "cross-site";
}
