import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Xuper Eclectic" },
      { name: "description", content: "TV en vivo, películas y series con reproductor integrado." },
      { property: "og:title", content: "Xuper Eclectic" },
      { property: "og:description", content: "TV en vivo, películas y series con reproductor integrado." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <iframe
      src="/app/index.html"
      title="Xuper Eclectic"
      allow="autoplay; fullscreen; encrypted-media"
      allowFullScreen
      className="fixed inset-0 h-screen w-screen border-0"
    />
  );
}
