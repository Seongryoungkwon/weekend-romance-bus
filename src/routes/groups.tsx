import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { GroupSpace } from "@/components/group-space";

const groupTab = z.enum(["chat", "money", "members"]).optional().catch(undefined);
const optionalId = z.string().uuid().optional().catch(undefined);
const params = z.object({
  invite: optionalId,
  group: optionalId,
  survey: optionalId,
  tab: groupTab,
});
export const Route = createFileRoute("/groups")({
  staticData: { sitemap: "exclude-subtree" },
  ssr: false,
  validateSearch: (d: Record<string, unknown>) => params.parse(d),
  head: () => ({
    meta: [
      { title: "모임여행 · 재미로여행" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "referrer", content: "no-referrer" },
    ],
  }),
  component: () => <GroupSpace />,
});
