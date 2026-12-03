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
    <section className="rounded-xl border border-destructive/25 bg-card p-5 shadow-soft sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-bold">
          <BellRing className="h-4.5 w-4.5 text-destructive" aria-hidden="true" />
          {soldOut ? "현재 예약이 마감된 회차입니다" : "잔여 좌석이 곧 마감됩니다"}
        </h2>
        <span className="rounded bg-destructive/10 px-2 py-0.5 text-[11px] font-semibold text-destructive">
          대기 신청
        </span>
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground sm:text-sm">
        빈자리 알림을 등록해 두시면 취소 좌석 발생 시 접수 순서대로 안내해 드립니다.
      </p>

      {done ? (
        <p className="mt-4 rounded-lg border border-border bg-secondary/60 p-3.5 text-xs font-medium text-foreground sm:text-sm">
          빈자리 알림 접수가 완료되었습니다. 여석 발생 시 등록하신 번호로 안내해 드립니다.
        </p>
      ) : open ? (
        <form onSubmit={handleSubmit} className="mt-4 space-y-3 border-t border-border pt-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="waitlist-name">신청자 성함 (선택)</Label>
              <Input
                id="waitlist-name"
                className="mt-1.5"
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
                className="mt-1.5 tabular-nums"
                value={phone}
                maxLength={20}
                inputMode="tel"
                onChange={(e) => setPhone(e.target.value)}
                placeholder="010-1234-5678"
              />
            </div>
          </div>
          <Button type="submit" className="w-full" disabled={saving}>
            {saving ? "접수 중..." : "빈자리 알림 등록하기"}
          </Button>
        </form>
      ) : (
        <Button
          type="button"
          variant="outline"
          className="mt-4 w-full gap-2"
          onClick={() => setOpen(true)}
        >
          <BellRing className="h-4 w-4" aria-hidden="true" />
          빈자리 대기 알림 신청
        </Button>
      )}
    </section>
  );
}
