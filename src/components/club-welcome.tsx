import type { ReactNode } from "react";
import { Plus, Link2, ChevronDown, UsersRound } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { action } from "./group-ui";
import { ClubPreview } from "./club-preview";

export function ClubWelcome({
  guest = false,
  form,
  open,
  close,
}: {
  guest?: boolean;
  form: ReactNode;
  open: () => void;
  close: () => void;
}) {
  return (
    <div className="space-y-9 break-keep">
      {form ? (
        <div className="space-y-3">
          <button className="min-h-11 text-base font-bold text-primary" onClick={close}>
            ← 클럽 소개로 돌아가기
          </button>
          {form}
        </div>
      ) : (
        <>
          <section className="relative isolate overflow-hidden rounded-3xl bg-navy px-6 py-9 text-navy-foreground sm:px-12 sm:py-12">
            <img
              alt=""
              src="/images/tour-paju.jpg"
              className="absolute inset-0 -z-20 size-full object-cover object-[70%_55%]"
            />
            <div className="absolute inset-0 -z-10 bg-linear-to-r from-[#071e41]/95 via-[#071e41]/80 to-[#071e41]/40 sm:via-[#071e41]/70 sm:to-transparent" />
            <p className="inline-flex items-center gap-2 text-base font-bold text-amber-200">
              <UsersRound size={21} /> 여행 예약 없이 무료로 이용해요
            </p>
            <h2 className="mt-5 text-[clamp(1.5rem,7vw,1.875rem)] leading-tight font-bold tracking-tight sm:text-5xl">
              매달 돌아오는 모임, <br />
              출석부터 결산까지
            </h2>
            <p className="mt-3 text-base leading-relaxed sm:text-xl">
              총무는 출석과 회비를 한곳에 기록하고,
              <br />
              회원은 내 회비와 모임 잔액을 확인해요.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                className="min-h-14 rounded-xl bg-white px-5 font-bold text-navy max-sm:w-full sm:text-lg"
                onClick={() => document.getElementById("club-demo")?.scrollIntoView()}
              >
                모임 장부 미리 보기 ↓
              </button>
              <button
                className={action + " min-h-14 px-5 text-base max-sm:w-full sm:text-lg"}
                onClick={open}
              >
                <Plus size={19} />
                {guest ? "로그인하고 시작하기" : "무료로 모임 만들기"}
              </button>
            </div>
          </section>
          <details className="group rounded-2xl bg-secondary px-5 text-base">
            <summary className="flex min-h-15 cursor-pointer list-none items-center gap-3 font-bold">
              <Link2 className="text-primary" size={20} />
              친구에게 초대를 받으셨나요?
              <ChevronDown size={18} className="ml-auto group-open:rotate-180" />
            </summary>
            <p className="pb-5 leading-relaxed">
              카페나 밴드에서 받은 초대 링크를 열고 별명을 입력해 참여를 요청하세요. 총무가 승인하면
              여기에서 내 모임을 볼 수 있어요.
            </p>
          </details>
          <ClubPreview />
          <div className="mt-5 space-y-3 rounded-2xl bg-secondary p-5 leading-relaxed">
            <p>
              <b>휴대폰 사용이 어려운 회원은요?</b> 동의를 받고 총무가 별명으로 등록해 출석과 납부를
              대신 기록할 수 있어요.
            </p>
            <p>
              <b>친구가 대신 낸 식비는요?</b> 함께 먹은 사람끼리 나눠 계산해요. 모임 공금에서 또
              빼지 않아요.
            </p>
            <p>
              <b>여행을 가기로 했다면</b> 같은 모임으로 날짜를 고르세요. 여행비는 각자 여행사에
              결제하고 모임 회비와 따로 관리해요.
            </p>
            <Link className="inline-flex min-h-12 items-center font-bold text-primary" to="/groups">
              모임여행 날짜 고르기 체험 →
            </Link>
          </div>
          {guest && (
            <section>
              <h2 className="text-xl font-bold">함께 떠날 친구를 찾고, 추억도 남겨요</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {[
                  [
                    "people",
                    "모임 찾기",
                    "로그인하면 관심사별로 모집 중인 모임을 찾아 별명으로 가입을 신청할 수 있어요.",
                  ],
                  [
                    "album",
                    "우리만의 사진첩",
                    "여행에서 서로 찍어 준 사진을 최대 40장까지 올려요. 승인된 활동 회원끼리만 볼 수 있어요.",
                  ],
                  [
                    "passport",
                    "나의 여행여권",
                    "결제 후 왕복 탑승을 마치면 여행 도장이 쌓여요. 예약 정보로 재참여 할인과 초대 혜택도 확인해 보세요.",
                  ],
                ].map(([image, title, body]) => (
                  <article key={title} className="overflow-hidden rounded-2xl border bg-card">
                    <img
                      alt=""
                      loading="lazy"
                      width="900"
                      height="600"
                      className="aspect-[3/2] w-full object-cover"
                      src={`/images/club-${image}.webp`}
                    />
                    <div className="p-4">
                      <h3 className="font-bold">{title}</h3>
                      <p className="mt-2 text-base leading-relaxed text-muted-foreground">{body}</p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
