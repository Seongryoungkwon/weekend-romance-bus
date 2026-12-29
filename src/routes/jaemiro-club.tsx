import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/jaemiro-club")({
  staticData: { sitemap: false },
  beforeLoad: () => {
    throw redirect({ to: "/club", search: {} });
  },
});
