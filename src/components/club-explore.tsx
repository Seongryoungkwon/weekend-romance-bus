import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { exploreClub } from "@/lib/club-explore.functions";
import { topics, type ExploreOp, type Listing } from "@/lib/club-explore";
import { type Workspace, str } from "@/lib/group-travel";
import { Panel, field, ghost, action, note } from "./group-ui";
import { fitWithin } from "@/lib/image-resize";

type Group = Workspace["groups"][number];
const covers = ["gapyeong", "paju", "yangpyeong", "ganghwa", "gapyeong"];
function cover(id: string, listing?: Listing) {
  const i = listing ? topics.indexOf(listing.topic) : parseInt(id.slice(0, 2), 16) % 4;
  return "/images/tour-" + covers[i] + ".jpg";
}

function useExplore(uid: string) {
  const call = useServerFn(exploreClub),
    client = useQueryClient();
  const update = useMutation({
    mutationFn: (op: ExploreOp) => call({ data: op }),
    retry: false,
    gcTime: 0,
    onSuccess: async (_, op) => {
      toast.success(
        op.type === "apply" ? "가입을 요청했어요. 총무 승인을 기다려 주세요." : "저장했어요.",
      );
      await Promise.all(
        ["explore", "travel", "club"].map((key) =>
          client.invalidateQueries({ queryKey: [key, uid] }),
        ),
      );
    },
    onError: (err) => toast.error(err.message),
  });
  return { call, update };
}

export function ClubDirectory({
  uid,
  groups,
  current,
  choose,
}: {
  uid: string;
  groups: Group[];
  current: Group | undefined;
  choose: (id: string) => void;
}) {
  const { call, update } = useExplore(uid);
  const q = useQuery({
    queryKey: ["explore", uid, "list"],
    queryFn: () => call({ data: { type: "list" } }),
    retry: false,
    gcTime: 0,
    refetchInterval: 60000,
  });
  const [topic, pick] = useState("");
  const [keyword, search] = useState("");
  const list = q.data?.list ?? [];
  const my = groups.filter((g) => g.approved);
  const available = list.filter(
    (c) =>
      !groups.some((g) => g.id === c.id) &&
      (!topic || topic === c.topic) &&
      (c.title + " " + c.intro).toLowerCase().includes(keyword.trim().toLowerCase()),
  );
  const listing = list.find((c) => c.id === current?.id);
  return (
    <>
      {my.length > 0 && (
        <section aria-label="내 모임" className="space-y-3">
          <h2 className="text-lg font-bold">내 모임 · {my.length}</h2>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {my.map((g) => (
              <button
                key={g.id}
                aria-pressed={current?.id === g.id}
                onClick={() => choose(g.id)}
                className="flex w-56 shrink-0 items-center gap-3 rounded-2xl border-2 p-2 text-left aria-pressed:border-primary aria-pressed:bg-accent"
              >
                <img
                  className="size-16 rounded-xl object-cover"
                  src={cover(
                    g.id,
                    list.find((c) => c.id === g.id),
                  )}
                  alt=""
                />
                <span className="min-w-0">
                  <b className="block truncate">{g.name}</b>
                  <small>
                    {g.leader ? "총무" : "회원"} · {g.id === current?.id ? "선택됨" : "열기"}
                  </small>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
      {current?.leader && q.isSuccess && (
        <details className="rounded-xl border p-4" key={current.id + JSON.stringify(listing)}>
          <summary className="cursor-pointer font-semibold">
            {listing ? "공개 모집 중 · 수정 또는 중단" : "비공개 모임 · 공개 모집 설정"}
          </summary>
          <form
            className="mt-4 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const topic = topics.find((t) => t === f.get("topic"));
              if (topic)
                update.mutate({
                  type: "publish",
                  groupId: current.id,
                  title: str(f, "title"),
                  topic,
                  intro: str(f, "intro"),
                });
            }}
          >
            <p className={note}>
              모집 목록에는 아래 내용만 표시해요. 가입 신청자는 기존 모임 이름도 볼 수 있어요.
              연락처나 초대 링크는 넣지 마세요. 가입은 총무가 승인합니다.
            </p>
            <label className="block">
              공개용 모임 이름
              <input
                required
                name="title"
                className={field}
                maxLength={36}
                defaultValue={listing?.title}
              />
            </label>
            <label className="block">
              관심사
              <select name="topic" className={field} defaultValue={listing?.topic}>
                {topics.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label className="block">
              공개 소개
              <input
                required
                name="intro"
                className={field}
                maxLength={120}
                defaultValue={listing?.intro}
              />
            </label>
            <button className={action} disabled={update.isPending}>
              공개 모집 {listing ? "수정" : "시작"}
            </button>
            {listing && (
              <button
                className={ghost}
                type="button"
                disabled={update.isPending}
                onClick={() => update.mutate({ type: "hide", groupId: current.id })}
              >
                모집 중단
              </button>
            )}
          </form>
        </details>
      )}
      <details open={!current} className="rounded-2xl border p-5">
        <summary className="cursor-pointer text-lg font-bold">모임 둘러보기</summary>
        {q.isError ? (
          <button className={ghost} onClick={() => void q.refetch()}>
            공개 모임 다시 불러오기
          </button>
        ) : q.isPending ? (
          <p role="status">모임을 찾고 있어요…</p>
        ) : (
          <>
            <div className="my-4 flex gap-2">
              <select
                className={field + " max-w-28"}
                aria-label="관심사"
                value={topic}
                onChange={(e) => pick(e.target.value)}
              >
                <option value="">전체</option>
                {topics.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <input
                className={field}
                type="search"
                aria-label="공개 모임 검색"
                placeholder="모임 이름이나 소개 검색"
                value={keyword}
                onChange={(e) => search(e.target.value)}
              />
            </div>
            {!available.length && (
              <p className={note}>
                {keyword || topic
                  ? "다른 검색어나 관심사를 골라 보세요."
                  : "현재 새로 신청할 수 있는 공개 모임이 없어요."}
              </p>
            )}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {available.map((c) => (
                <article
                  key={c.id}
                  className="min-w-0 space-y-2 rounded-2xl border p-3 break-words"
                >
                  <img
                    alt=""
                    className="h-32 w-full rounded-xl object-cover"
                    src={cover(c.id, c)}
                  />
                  <span className="text-xs font-bold text-primary">{c.topic}</span>
                  <h3 className="font-bold">{c.title}</h3>
                  <p className={note}>{c.intro}</p>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      update.mutate({
                        type: "apply",
                        groupId: c.id,
                        nickname: str(new FormData(e.currentTarget), "nickname"),
                      });
                    }}
                  >
                    <input
                      required
                      maxLength={16}
                      className={field}
                      aria-label={c.title + "에서 쓸 별명"}
                      placeholder="모임에서 쓸 별명"
                      name="nickname"
                    />
                    <button disabled={update.isPending} className={action + " mt-2 w-full"}>
                      가입 요청하기
                    </button>
                  </form>
                </article>
              ))}
            </div>
          </>
        )}
      </details>
    </>
  );
}

async function encode(file: File) {
  if (
    file.size > 12 * 1024 * 1024 ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  )
    throw new Error("12MB 이하 JPG, PNG, WebP 사진을 골라 주세요.");
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    for (const edge of [1200, 900, 600]) {
      const size = fitWithin(image.width, image.height, edge);
      canvas.width = size.width;
      canvas.height = size.height;
      canvas.getContext("2d")!.drawImage(image, 0, 0, size.width, size.height);
      const jpeg = canvas.toDataURL("image/jpeg", 0.8);
      if (jpeg.length <= 400000) return jpeg;
    }
    throw new Error("더 작은 사진을 선택해 주세요.");
  } finally {
    image.close();
  }
}

export function ClubAlbum({ uid, groupId }: { uid: string; groupId: string }) {
  const [page, turn] = useState(0);
  const { call, update } = useExplore(uid);
  const [encoding, setEncoding] = useState(false);
  const q = useQuery({
    queryKey: ["explore", uid, "album", groupId, page],
    queryFn: () => call({ data: { type: "photos", groupId, page } }),
    gcTime: 0,
    retry: false,
    refetchInterval: 20000,
  });
  const photos = q.data?.photos ?? [];
  const busy = encoding || update.isPending;
  return (
    <Panel title="우리 여행 앨범">
      <p className={note}>
        승인된 회원끼리만 볼 수 있어요. 공유에 동의한 사진만 올려 주세요. 모임당 최대 40장, 탈퇴
        후에도 남으므로 원치 않으면 먼저 삭제하세요.
      </p>
      <form
        className="space-y-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const f = new FormData(form),
            file = f.get("photo");
          if (!(file instanceof File) || !file.size) return;
          setEncoding(true);
          try {
            const image = await encode(file);
            update.mutate(
              { type: "upload", groupId, caption: str(f, "caption"), image },
              {
                onSuccess: () => {
                  form.reset();
                  turn(0);
                },
              },
            );
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "사진을 읽지 못했어요.");
          } finally {
            setEncoding(false);
          }
        }}
      >
        <input
          type="file"
          name="photo"
          aria-label="여행 사진"
          required
          accept="image/png,image/jpeg,image/webp"
          className={field}
        />
        <input
          name="caption"
          className={field}
          aria-label="사진 설명"
          placeholder="여행지와 추억 한 줄"
          maxLength={60}
        />
        <button className={action} disabled={busy}>
          사진 올리기
        </button>
      </form>
      {q.isError ? (
        <button className={ghost} onClick={() => void q.refetch()}>
          앨범 다시 불러오기
        </button>
      ) : q.isPending ? (
        <p>사진을 불러오고 있어요.</p>
      ) : !photos.length ? (
        <p>{page ? "마지막 페이지입니다." : "첫 여행 사진을 올려 보세요."}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {photos.map((p) => (
            <figure key={p.id}>
              <img
                alt={p.caption || "여행 사진"}
                src={p.image}
                className="max-h-96 w-full rounded-xl object-contain"
              />
              <figcaption className="break-words">{p.caption}</figcaption>
              {p.canDelete && (
                <button
                  className={ghost}
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm("이 사진을 삭제할까요?"))
                      update.mutate({ type: "remove", groupId, id: p.id });
                  }}
                >
                  삭제
                </button>
              )}
            </figure>
          ))}
        </div>
      )}
      <div className="flex justify-between">
        <button className={ghost} disabled={!page || busy} onClick={() => turn(page - 1)}>
          이전
        </button>
        <button
          className={ghost}
          disabled={photos.length < 4 || page >= 9 || busy}
          onClick={() => turn(page + 1)}
        >
          다음
        </button>
      </div>
    </Panel>
  );
}
