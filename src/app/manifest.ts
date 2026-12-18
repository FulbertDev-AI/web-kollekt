import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KOLLEKT",
    short_name: "KOLLEKT",
    description: "Gestion de la collecte d'epargne KOLLEKT",
    start_url: "/collecte",
    display: "standalone",
    background_color: "#F4F6F5",
    theme_color: "#1C4A3E",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/kollekt-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/kollekt-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
