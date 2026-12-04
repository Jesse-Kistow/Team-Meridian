import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LYME",
    short_name: "LYME",
    description: "Discover, buy and manage event tickets.",
    start_url: "/",
    display: "standalone",
    background_color: "#F7F5F1",
    theme_color: "#386631",
    icons: [
      { src: "/icon.svg", type: "image/svg+xml", sizes: "any" },
      { src: "/apple-icon.png", type: "image/png", sizes: "180x180" },
    ],
  };
}
