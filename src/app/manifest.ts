import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ActiveX Sports Club",
    short_name: "ActiveX",
    description:
      "Train, compete, volunteer and climb the leaderboard with the ActiveX sports club at MIU.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#203FD7",
    orientation: "portrait",
    categories: ["sports", "education", "social"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
