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
    <div
      className="xuper-app-shell fixed inset-x-0 top-0 w-full bg-foreground"
      style={{
        height: "100vh",
        minHeight: "100vh",
        paddingTop: "env(safe-area-inset-top, 0px)",
        paddingBottom: "env(safe-area-inset-bottom, 0px)",
        paddingLeft: "env(safe-area-inset-left, 0px)",
        paddingRight: "env(safe-area-inset-right, 0px)",
      }}
    >
      <iframe
        src="/app/index.html"
        title="Xuper Eclectic"
        allow="autoplay; fullscreen; encrypted-media"
        allowFullScreen
        className="block h-full w-full border-0"
        style={{ height: "100%", width: "100%" }}
      />
    </div>
  );
}
