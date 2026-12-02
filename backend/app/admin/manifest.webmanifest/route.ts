import type { MetadataRoute } from "next";

// Next recognizes metadata manifests only at the app root; keep the shop's
// existing root manifest untouched and serve the admin manifest explicitly.
export function GET() {
  const manifest: MetadataRoute.Manifest = {
    id: "/admin",
    name: "KA Bijoux — Painel",
    short_name: "KA Painel",
    start_url: "/admin/dashboard",
    scope: "/admin/",
    display: "standalone",
    lang: "pt-BR",
    background_color: "#ffffff",
    theme_color: "#FF4D6D",
    icons: [{ src: "/images/brand/ka-bijoux-logo-story-icon.png", sizes: "512x512", type: "image/png", purpose: "any" }],
  };
  return Response.json(manifest, { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=300" } });
}
