import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

/** 홈 화면 내 모임여행 · 재미로클럽 단색 1카드 소개 블록 */
export function JaemiroShowcaseSection() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-4 sm:py-8">
      <div className="flex flex-col justify-between gap-6 rounded-3xl bg-secondary/65 px-6 py-8 sm:px-9 sm:py-10 lg:flex-row lg:items-center">
        <div className="max-w-2xl break-keep">
          <h2 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
            친구들과 함께라면, 차 대절 없이 모임여행으로 떠나 보세요
          </h2>
          <p className="mt-2.5 text-base leading-relaxed text-muted-foreground sm:text-[17px]">
            2~10명 소모임도 28인승 버스를 나눠 타고 현지에서는 일행끼리 자유롭게 다닙니다. 평소 모임
            출석과 회비 정리도 재미로클럽에서 무료로 이용해 보세요.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-4">
          <Link
            to="/groups"
            search={{}}
            className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-border bg-card px-5 text-base font-bold text-foreground transition-colors hover:bg-background"
          >
            모임여행 알아보기
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            to="/club"
            search={{}}
            className="text-base font-semibold text-foreground/80 underline underline-offset-4 hover:text-foreground"
          >
            재미로클럽 무료 장부
          </Link>
        </div>
      </div>
    </section>
  );
}
