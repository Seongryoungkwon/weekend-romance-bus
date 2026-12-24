import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { GroupSpace } from "@/components/group-space";

const optionalId = z.string().uuid().optional().catch(undefined);
const params = z.object({ invite: optionalId, group: optionalId });
export const Route = createFileRoute("/club")({
  staticData: { sitemap: "exclude-subtree" },
  ssr: false,
  validateSearch: (d: Record<string, unknown>) => params.parse(d),
  head: () => ({
    meta: [
      { title: "재미로클럽 · 우리 모임 관리" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "referrer", content: "no-referrer" },
    ],
  }),
  component: () => <GroupSpace club />,
});
