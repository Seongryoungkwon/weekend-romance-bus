import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { BellRing } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { joinWaitlist } from "@/lib/waitlist.functions";

/** 마감임박 · 마감 투어의 빈자리 알림 신청 폼 */
export function WaitlistCard({ tourId, soldOut }: { tourId: string; soldOut: boolean }) {
  const submit = useServerFn(joinWaitlist);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[0-9-]{9,20}$/.test(phone.trim())) {
      toast.error("연락처를 숫자로 정확히 입력해 주세요.");
      return;
    }
    setSaving(true);
    try {
      await submit({ data: { tourId, name: name.trim(), phone: phone.trim() } });
      setDone(true);
      toast.success("빈자리가 생기면 순서대로 연락드릴게요.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "신청에 실패했어요.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-2xl border-l-4 border-destructive bg-card p-6 shadow-soft">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <BellRing className="h-5 w-5 text-destructive" aria-hidden="true" />
        {soldOut ? "예약이 마감된 투어예요" : "잔여 좌석이 얼마 남지 않았어요"}
      </h2>
      <p className="mt-1.5 text-sm text-muted-foreground">
        빈자리 알림을 신청하면 취소 좌석이 생겼을 때 신청 순서대로 연락드려요.
      </p>

      {done ? (
        <p className="mt-4 rounded-xl bg-secondary p-4 text-sm">
          빈자리 알림 신청이 완료됐어요. 좌석이 생기면 등록하신 연락처로 안내드릴게요.
        </p>
      ) : open ? (
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <Label htmlFor="waitlist-name">이름 (선택)</Label>
            <Input
              id="waitlist-name"
              value={name}
              maxLength={30}
              onChange={(e) => setName(e.target.value)}
              placeholder="홍길동"
            />
          </div>
          <div>
            <Label htmlFor="waitlist-phone">연락처</Label>
            <Input
              id="waitlist-phone"
              value={phone}
              maxLength={20}
              inputMode="tel"
              onChange={(e) => setPhone(e.target.value)}
              placeholder="010-1234-5678"
            />
          </div>
          <Button type="submit" className="w-full" disabled={saving}>
            {saving ? "신청 중..." : "빈자리 알림 신청하기"}
          </Button>
        </form>
      ) : (
        <Button type="button" variant="outline" className="mt-4 w-full gap-2" onClick={() => setOpen(true)}>
          <BellRing className="h-4 w-4" aria-hidden="true" />
          빈자리 알림 신청하기
        </Button>
      )}
    </section>
  );
}
