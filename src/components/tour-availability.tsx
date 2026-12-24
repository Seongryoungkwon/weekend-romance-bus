import { Link } from "@tanstack/react-router";
import { ArrowRight, Users } from "lucide-react";

export function GroupTripPrompt() {
  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-primary/20 bg-accent p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <Users className="mt-0.5 size-6 shrink-0 text-primary" aria-hidden="true" />
        <div className="space-y-1.5 break-keep">
          <h2 className="text-lg font-bold">지금은 예약 가능한 투어가 없어요</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            친구들과 모임을 만들고 다음 여행 날짜와 회비를 미리 준비해 보세요.
          </p>
        </div>
      </div>
      <Link
        to="/groups"
        search={{}}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 font-bold text-primary-foreground hover:bg-primary/90 sm:w-auto"
      >
        모임 여행 준비하기 <ArrowRight size={18} aria-hidden="true" />
      </Link>
    </section>
  );
}

export function TourLoadError({ retry }: { retry: () => void }) {
  return (
    <div role="alert" className="mt-5 rounded-2xl border bg-card p-6 text-center">
      <p>투어 정보를 불러오지 못했어요. 연결을 확인하고 다시 시도해 주세요.</p>
      <button className="mt-3 min-h-11 rounded-xl border px-5 font-semibold" onClick={retry}>
        다시 불러오기
      </button>
    </div>
  );
}
