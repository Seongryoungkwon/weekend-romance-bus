import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/group-tour")({
  staticData: { sitemap: false },
  beforeLoad: () => {
    throw redirect({ to: "/groups", search: {} });
  },
});
