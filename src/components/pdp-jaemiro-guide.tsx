import { Link } from "@tanstack/react-router";
import { ArrowRight, Building2, Sparkles, Stamp, TicketCheck, Users } from "lucide-react";

/** 투어 상세 페이지(PDP) 하단 재미로클럽 & 모임여행 안내 카드 (아너드투어 PDP 클럽 가이드 패턴) */
export function PdpJaemiroGuide({ isSocial }: { isSocial: boolean }) {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-navy px-5 py-3.5 text-navy-foreground sm:px-6">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-200">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          재미로클럽 & 모임여행 컨시어지 안내
        </span>
        <span className="rounded bg-white/12 px-2 py-0.5 text-[11px] font-medium text-white/90">
          총무 일괄 수금 제로
        </span>
      </div>

      <div className="space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="text-base font-bold tracking-tight break-keep text-foreground sm:text-lg">
            {isSocial
              ? "1~2인 교류형 소셜트립과 소모임 합승 투어는 분리 운영됩니다"
              : "일행과 함께 가시나요? 총무님이 여행비를 걷지 않아도 됩니다"}
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed break-keep text-muted-foreground sm:text-sm">
            {isSocial
              ? "소셜트립은 차내 자기소개와 성비 맞춤 부담 없이 식사 동행과 자율 관람을 즐기는 회차입니다. 지인 모임끼리 오붓하게 다녀오시려면 합승형 '재미로 투어'나 단독 '프라이빗'을 살펴보세요."
              : "재미로클럽에서 우리 모임을 만들면 평소 회비·출석 관리부터 여행 날짜 투표까지 무료로 이용할 수 있고, 출발일이 정해지면 회원이 각자 본인 자리만 결제·취소합니다."}
          </p>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3 tabular-nums">
          <div className="rounded-lg border border-border/80 bg-secondary/45 p-3">
            <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
              <TicketCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              최대 6석 · 24h 보류
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              승인 총무 한정 무료 좌석 확보 후 회원별 1석씩 개별 결제 전환
            </p>
          </div>
          <div className="rounded-lg border border-border/80 bg-secondary/45 p-3">
            <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
              <Stamp className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              디지털 여행여권
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              왕복 탑승 확인 시 스탬프 적립 · 3/6/9/12곳 단계별 혜택
            </p>
          </div>
          <div className="rounded-lg border border-border/80 bg-secondary/45 p-3">
            <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
              <Building2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              전용 출발지 · 단독 버스
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              우리 단체만의 일정이 필요할 땐 1영업일 맞춤 제안서 제공
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-1 sm:flex-row">
          <Link
            to="/club"
            search={{}}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/92 sm:text-sm"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            재미로클럽 무료 장부 · 혜택 보기
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link
            to="/groups"
            search={{}}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-input bg-card px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary sm:text-sm"
          >
            <Users className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            모임여행 · 프라이빗 안내
          </Link>
        </div>
      </div>
    </section>
  );
}
