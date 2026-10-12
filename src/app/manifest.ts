import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LiftLine",
    short_name: "LiftLine",
    description: "Progress, not likes.",
    start_url: "/feed",
    display: "standalone",
    background_color: "#09090b",
    theme_color: "#a3e635",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
