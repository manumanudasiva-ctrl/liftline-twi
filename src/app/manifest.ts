import type { MetadataRoute } from "next";
import { designTokens } from "@/lib/design-tokens";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LiftLine",
    short_name: "LiftLine",
    description: "Progress, not likes.",
    start_url: "/feed",
    display: "standalone",
    background_color: designTokens.bg,
    theme_color: designTokens.bg,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
