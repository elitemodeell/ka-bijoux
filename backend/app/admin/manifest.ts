import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { id: "/admin", name: "KA Bijoux — Painel", short_name: "KA Painel", start_url: "/admin/dashboard", scope: "/admin/", display: "standalone", lang: "pt-BR", background_color: "#ffffff", theme_color: "#FF4D6D", icons: [{ src: "/favicon.ico", sizes: "any", type: "image/x-icon" }] };
}
