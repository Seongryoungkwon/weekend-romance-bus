import { z } from "zod";
export const topics = ["사진", "미식", "산책", "친목", "기타"] as const;
const groupId = z.string().uuid();
const listing = z.object({
  id: groupId,
  title: z.string().trim().min(1).max(36),
  topic: z.enum(topics),
  intro: z.string().trim().min(1).max(120),
});
export type Listing = z.infer<typeof listing>;
export type Photo = { id: string; caption: string; image: string; canDelete: boolean };
export const exploreOp = z.discriminatedUnion("type", [
  z.object({ type: z.literal("list") }),
  listing.omit({ id: true }).extend({ type: z.literal("publish"), groupId }),
  z.object({ type: z.literal("hide"), groupId }),
  z.object({ type: z.literal("apply"), groupId, nickname: z.string().trim().min(1).max(16) }),
  z.object({ type: z.literal("photos"), groupId, page: z.number().int().min(0).max(9) }),
  z.object({
    type: z.literal("upload"),
    groupId,
    caption: z.string().trim().max(60),
    image: z
      .string()
      .max(400000)
      .regex(/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*$/),
  }),
  z.object({ type: z.literal("remove"), groupId, id: groupId }),
]);
export type ExploreOp = z.infer<typeof exploreOp>;
type Option = {
  price: number;
  remaining_seats: number;
  depart_date: string;
  status: string;
  group_managed?: boolean;
};
export function recommend<T extends Option>(
  options: T[],
  today: string,
  count: number,
  budget: number,
) {
  if (!Number.isInteger(count) || count < 1 || budget <= 0) return [];
  return options
    .filter(
      (t) =>
        t.status === "open" &&
        !t.group_managed &&
        t.depart_date > today &&
        t.remaining_seats >= count &&
        t.price * count <= budget,
    )
    .sort((a, b) => a.depart_date.localeCompare(b.depart_date) || a.price - b.price)
    .slice(0, 3);
}
export function monthGrid(month: string) {
  const start = new Date(month + "-01T00:00:00Z");
  const days = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0)).getUTCDate();
  return Array.from({ length: start.getUTCDay() + days }, (_, i) =>
    i < start.getUTCDay() ? null : i - start.getUTCDay() + 1,
  );
}
