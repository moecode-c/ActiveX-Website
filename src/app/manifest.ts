import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ActiveX Sports Club",
    short_name: "ActiveX",
    description:
      "Train, compete, volunteer and climb the leaderboard with the ActiveX sports club at MIU.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#0B1033",
    theme_color: "#203FD7",
    orientation: "portrait",
    categories: ["sports", "education", "social"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
