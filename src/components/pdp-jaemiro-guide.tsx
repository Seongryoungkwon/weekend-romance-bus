import { Link } from "@tanstack/react-router";

/** 투어 상세 페이지(PDP) 하단 연한 회색 단색 안내 블록 (아너드투어 상세 하단 스타일) */
export function PdpJaemiroGuide({ isSocial }: { isSocial: boolean }) {
  return (
    <section className="rounded-2xl bg-secondary/65 p-5 break-keep sm:p-6">
      <h2 className="text-base font-bold tracking-tight text-foreground sm:text-lg">
        {isSocial
          ? "혼자 신청해도 편안한 소셜 회차입니다"
          : "일행과 함께 가시나요? 총무가 여행비를 걷지 않아도 됩니다"}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
        {isSocial
          ? "차내 자기소개 부담 없이 식사 동행과 자유 관람을 즐기는 회차입니다. 원래 아는 지인 모임끼리 오붓하게 다녀오시려면 모임여행을 살펴보세요."
          : "모임방을 만들어 가능한 날짜만 함께 고르면 출발 확정 후 각자 본인 자리만 결제·취소할 수 있어요. 평소 모임 출석과 회비 장부도 재미로클럽에서 무료로 관리해 보세요."}
      </p>
      <div className="mt-2 flex flex-wrap gap-5 text-sm font-semibold text-foreground sm:text-base">
        <Link
          to="/groups"
          search={{}}
          className="inline-flex min-h-11 items-center underline underline-offset-4 transition-opacity hover:opacity-75"
        >
          모임여행 알아보기 →
        </Link>
        <Link
          to="/club"
          search={{}}
          className="inline-flex min-h-11 items-center underline underline-offset-4 transition-opacity hover:opacity-75"
        >
          재미로클럽 무료 장부 →
        </Link>
      </div>
    </section>
  );
}
