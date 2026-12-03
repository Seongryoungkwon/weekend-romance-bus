import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ExternalLink,
  ImagePlus,
  Images,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatShortDate } from "@/lib/format";
import { THEMES } from "@/lib/tours";
import {
  MAX_GALLERY_PHOTOS,
  linesToList,
  moveItem,
  tagsToList,
  tourContentSchema,
  type TourContent,
} from "@/lib/tour-content";
import {
  createTourImageUploadUrl,
  listTourContentGroups,
  saveTourContent,
  type AdminTourContentGroup,
} from "@/lib/tour-content.functions";
import { UPLOAD_STATUS_LABEL, uploadTourImages, type UploadItem } from "@/lib/tour-image-upload";

type StopDraft = {
  place: string;
  startTime: string;
  endTime: string;
  description: string;
  tags: string;
};
type Draft = {
  gallery: string[];
  summary: string;
  theme: string;
  region: string;
  stops: StopDraft[];
  included: string;
  excluded: string;
  dismissalPlace: string;
  dismissalTime: string;
};

function toDraft(content: TourContent): Draft {
  return {
    gallery: [...content.gallery],
    summary: content.summary,
    theme: content.theme,
    region: content.region,
    stops: content.stops.map((s) => ({ ...s, tags: s.tags.join(", ") })),
    included: content.included.join("\n"),
    excluded: content.excluded.join("\n"),
    dismissalPlace: content.dismissalPlace,
    dismissalTime: content.dismissalTime,
  };
}

const emptyStop = (): StopDraft => ({
  place: "",
  startTime: "",
  endTime: "",
  description: "",
  tags: "",
});
const selectClass =
  "mt-1.5 flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm font-medium shadow-2xs focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20";

/** 관리자: 사진 묶음 · 코스 · 포함사항 등 상세페이지 콘텐츠를 제목 단위로 편집합니다. */
export function AdminTourContent({
  focusTitle,
  focusKey,
}: {
  focusTitle: string;
  focusKey: number;
}) {
  const listFn = useServerFn(listTourContentGroups);
  const saveFn = useServerFn(saveTourContent);
  const getUrl = useServerFn(createTourImageUploadUrl);
  const queryClient = useQueryClient();
  const sectionRef = useRef<HTMLElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [groups, setGroups] = useState<AdminTourContentGroup[] | null>(null);
  const [title, setTitle] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [applied, setApplied] = useState<number | null>(null);

  const group = groups?.find((g) => g.title === title) ?? null;

  function pick(list: AdminTourContentGroup[], nextTitle: string) {
    const next = list.find((g) => g.title === nextTitle) ?? null;
    setTitle(next ? next.title : "");
    setDraft(next ? toDraft(next.content) : null);
    setUploads([]);
    setApplied(null);
  }

  async function reload(selectTitle: string) {
    try {
      const list = await listFn({ data: {} });
      setGroups(list);
      pick(list, selectTitle);
      return list;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "투어 목록을 불러오지 못했어요.");
      return null;
    }
  }

  useEffect(() => {
    void reload(focusTitle).then((list) => {
      if (focusKey > 0 && list)
        sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey]);

  const patch = (next: Partial<Draft>) => setDraft((prev) => (prev ? { ...prev, ...next } : prev));
  const patchStop = (index: number, next: Partial<StopDraft>) =>
    setDraft((prev) =>
      prev
        ? { ...prev, stops: prev.stops.map((s, i) => (i === index ? { ...s, ...next } : s)) }
        : prev,
    );

  async function handleFiles(fileList: FileList | null) {
    if (!draft || !fileList || fileList.length === 0) return;
    const room = MAX_GALLERY_PHOTOS - draft.gallery.length;
    const files = Array.from(fileList).slice(0, Math.max(0, room));
    if (files.length < fileList.length)
      toast.error(`사진은 ${MAX_GALLERY_PHOTOS}장까지 등록할 수 있어요.`);
    if (files.length === 0) return;
    setUploading(true);
    try {
      let latest: UploadItem[] = [];
      const uploaded = await uploadTourImages(
        files,
        (contentType) => getUrl({ data: { contentType, kind: "tour" } }),
        (items) => {
          latest = items;
          setUploads(items);
        },
      );
      if (uploaded.length > 0) {
        setPreviews((prev) => ({
          ...prev,
          ...Object.fromEntries(uploaded.map((u) => [u.url, u.previewUrl])),
        }));
        setDraft((prev) =>
          prev ? { ...prev, gallery: [...prev.gallery, ...uploaded.map((u) => u.url)] } : prev,
        );
      }
      const failed = latest.filter((i) => i.status === "failed");
      if (failed.length > 0)
        toast.error(`올리지 못한 사진 ${failed.length}장: ${failed.map((f) => f.name).join(", ")}`);
      else toast.success(`사진 ${uploaded.length}장을 올렸어요. 저장을 눌러야 반영돼요.`);
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    if (!draft || !group) return;
    const parsed = tourContentSchema.safeParse({
      title: group.title,
      gallery: draft.gallery,
      summary: draft.summary,
      theme: draft.theme,
      region: draft.region,
      stops: draft.stops.map((s) => ({ ...s, tags: tagsToList(s.tags) })),
      included: linesToList(draft.included),
      excluded: linesToList(draft.excluded),
      dismissalPlace: draft.dismissalPlace,
      dismissalTime: draft.dismissalTime,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "입력한 내용을 다시 확인해 주세요.");
      return;
    }
    setSaving(true);
    try {
      const result = await saveFn({ data: { ...parsed.data } });
      toast.success(`저장했어요. 적용된 회차 ${result.appliedCount}개`);
      await queryClient.invalidateQueries({ queryKey: ["tours"] });
      await queryClient.invalidateQueries({ queryKey: ["tour"] });
      await queryClient.invalidateQueries({ queryKey: ["tour-rounds"] });
      await queryClient.invalidateQueries({ queryKey: ["tour-stops"] });
      await reload(group.title);
      setApplied(result.appliedCount);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "콘텐츠를 저장하지 못했어요.");
    } finally {
      setSaving(false);
    }
  }

  const doneCount = uploads.filter((u) => u.status === "done" || u.status === "failed").length;
  const themeOptions =
    draft && !(THEMES as readonly string[]).includes(draft.theme) && draft.theme
      ? [draft.theme, ...THEMES]
      : [...THEMES];

  return (
    <section
      ref={sectionRef}
      className="mt-8 scroll-mt-24 rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6"
    >
      <div className="border-b border-border pb-3.5">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Images className="h-5 w-5 text-primary" aria-hidden="true" />
          상품별 상세 콘텐츠 통합 편집
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
          동일 제목의 예정 회차 전체에 갤러리·코스·포함사항이 일괄 동기화됩니다 (종료·취소 회차
          제외).
        </p>
      </div>

      {groups === null ? (
        <p className="mt-4 rounded-lg bg-secondary/45 p-4 text-sm text-muted-foreground">
          노선 그룹을 불러오는 중입니다...
        </p>
      ) : groups.length === 0 ? (
        <p className="mt-4 rounded-lg bg-secondary/45 p-4 text-sm text-muted-foreground">
          편집 가능한 예정 노선이 없습니다. 위 &lsquo;신규 투어 노선 개설&rsquo;에서 먼저 등록해
          주세요.
        </p>
      ) : (
        <ul className="mt-4 grid gap-2 sm:grid-cols-2" aria-label="콘텐츠를 편집할 투어">
          {groups.map((g) => (
            <li key={g.title}>
              <button
                type="button"
                aria-pressed={g.title === title}
                onClick={() => pick(groups, g.title)}
                className={`grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border p-3.5 text-left tabular-nums transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/35 ${
                  g.title === title
                    ? "border-primary bg-accent/60 shadow-2xs"
                    : "border-border bg-secondary/25 hover:bg-secondary/55"
                }`}
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold text-foreground">
                    {g.title}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    예정 {g.upcomingCount}개 회차 · 다음 출발 {formatShortDate(g.nextDepartDate)}
                  </span>
                </span>
                {g.missingPhoto && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded bg-destructive/10 px-2 py-0.5 text-[11px] font-bold text-destructive">
                    <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                    사진 미등록
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      {group && draft && (
        <div className="mt-5 space-y-5 border-t border-border pt-5 tabular-nums">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="min-w-0 text-base font-bold">{group.title}</h3>
            <Link
              to="/tours/$tourId"
              params={{ tourId: group.firstTourId }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              고객 상세화면 미리보기
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>

          <fieldset className="space-y-3 rounded-lg border border-border/80 bg-secondary/20 p-4">
            <legend className="px-1 text-xs font-bold tracking-wider text-muted-foreground uppercase">
              갤러리 사진 ({draft.gallery.length}/{MAX_GALLERY_PHOTOS})
            </legend>
            <p className="text-xs text-muted-foreground">
              1번 이미지가 대표 썸네일로 지정되며, 업로드 시 리사이징 및 위치 메타데이터(EXIF) 자동
              삭제가 적용됩니다.
            </p>
            {draft.gallery.length === 0 && (
              <p className="rounded-lg bg-destructive/10 p-3 text-xs font-semibold text-destructive">
                등록된 사진이 없습니다. 최소 1장 이상 업로드해 주세요.
              </p>
            )}
            <ul className="grid gap-2 sm:grid-cols-2">
              {draft.gallery.map((url, index) => (
                <li
                  key={url}
                  className="grid grid-cols-[5rem_minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-border bg-card p-2"
                >
                  <img
                    src={previews[url] ?? url}
                    alt={`사진 ${index + 1}`}
                    className="h-14 w-20 rounded-md object-cover"
                  />
                  <span className="min-w-0 text-xs">
                    {index === 0 ? (
                      <span className="rounded bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">
                        대표 이미지
                      </span>
                    ) : (
                      <span className="font-medium text-muted-foreground">
                        {index + 1}번 이미지
                      </span>
                    )}
                  </span>
                  <span className="flex shrink-0">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      aria-label={`사진 ${index + 1} 위로`}
                      disabled={index === 0}
                      onClick={() => patch({ gallery: moveItem(draft.gallery, index, -1) })}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      aria-label={`사진 ${index + 1} 아래로`}
                      disabled={index === draft.gallery.length - 1}
                      onClick={() => patch({ gallery: moveItem(draft.gallery, index, 1) })}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      aria-label={`사진 ${index + 1} 삭제`}
                      disabled={draft.gallery.length <= 1}
                      onClick={() =>
                        patch({ gallery: draft.gallery.filter((_, i) => i !== index) })
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </span>
                </li>
              ))}
            </ul>
            {draft.gallery.length === 1 && (
              <p className="text-[11px] text-muted-foreground">
                최소 1장의 사진이 유지되어야 합니다. 교체 시 새 사진을 먼저 추가한 뒤 기존 사진을
                삭제해 주세요.
              </p>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              aria-label="투어 사진 파일 선택"
              onChange={(e) => {
                void handleFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={uploading || draft.gallery.length >= MAX_GALLERY_PHOTOS}
              onClick={() => fileRef.current?.click()}
            >
              <ImagePlus className="h-4 w-4" />
              {uploading
                ? `이미지 업로드 중... (${doneCount}/${uploads.length})`
                : "이미지 파일 추가 (복수 선택 가능)"}
            </Button>
            {uploads.length > 0 && (
              <div className="space-y-2" role="status" aria-label="사진 업로드 진행 상황">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${Math.round((doneCount / uploads.length) * 100)}%` }}
                  />
                </div>
                <ul className="space-y-1 text-xs">
                  {uploads.map((u, i) => (
                    <li
                      key={`${u.name}-${i}`}
                      className={`grid grid-cols-[minmax(0,1fr)_auto] gap-2 ${
                        u.status === "failed" ? "text-destructive" : "text-muted-foreground"
                      }`}
                    >
                      <span className="truncate">
                        {u.name}
                        {u.error ? ` — ${u.error}` : ""}
                      </span>
                      <span className="shrink-0 font-semibold">
                        {UPLOAD_STATUS_LABEL[u.status]}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </fieldset>

          <div className="grid gap-3.5 sm:grid-cols-[1.6fr_1fr_1fr]">
            <div>
              <Label htmlFor="tc-summary">한 줄 소개</Label>
              <Input
                id="tc-summary"
                className="mt-1.5"
                value={draft.summary}
                maxLength={200}
                onChange={(e) => patch({ summary: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="tc-theme">테마</Label>
              <select
                id="tc-theme"
                className={selectClass}
                value={draft.theme}
                onChange={(e) => patch({ theme: e.target.value })}
              >
                {themeOptions.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="tc-region">지역</Label>
              <Input
                id="tc-region"
                className="mt-1.5"
                value={draft.region}
                maxLength={50}
                onChange={(e) => patch({ region: e.target.value })}
              />
            </div>
          </div>

          <fieldset className="space-y-3 rounded-lg border border-border/80 bg-secondary/20 p-4">
            <legend className="px-1 text-xs font-bold tracking-wider text-muted-foreground uppercase">
              상세 코스 타임라인
            </legend>
            {draft.stops.length === 0 && (
              <p className="text-xs text-muted-foreground">등록된 경유 코스가 없습니다.</p>
            )}
            {draft.stops.map((stop, index) => (
              <div key={index} className="space-y-2 rounded-lg border border-border bg-card p-3.5">
                <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_8rem_8rem]">
                  <Input
                    aria-label={`코스 ${index + 1} 장소`}
                    placeholder="장소명 (예: 아침고요수목원)"
                    maxLength={100}
                    value={stop.place}
                    onChange={(e) => patchStop(index, { place: e.target.value })}
                  />
                  <Input
                    aria-label={`코스 ${index + 1} 시작 시각`}
                    type="time"
                    value={stop.startTime}
                    onChange={(e) => patchStop(index, { startTime: e.target.value })}
                  />
                  <Input
                    aria-label={`코스 ${index + 1} 종료 시각`}
                    type="time"
                    value={stop.endTime}
                    onChange={(e) => patchStop(index, { endTime: e.target.value })}
                  />
                </div>
                <Textarea
                  aria-label={`코스 ${index + 1} 설명`}
                  placeholder="코스 상세 설명"
                  maxLength={500}
                  rows={2}
                  value={stop.description}
                  onChange={(e) => patchStop(index, { description: e.target.value })}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Input
                    aria-label={`코스 ${index + 1} 태그`}
                    className="min-w-52 flex-1"
                    placeholder="태그 (쉼표 구분: 포토스팟, 자유시간)"
                    value={stop.tags}
                    onChange={(e) => patchStop(index, { tags: e.target.value })}
                  />
                  <div className="flex gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      aria-label={`코스 ${index + 1} 위로`}
                      disabled={index === 0}
                      onClick={() => patch({ stops: moveItem(draft.stops, index, -1) })}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      aria-label={`코스 ${index + 1} 아래로`}
                      disabled={index === draft.stops.length - 1}
                      onClick={() => patch({ stops: moveItem(draft.stops, index, 1) })}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      aria-label={`코스 ${index + 1} 삭제`}
                      onClick={() => patch({ stops: draft.stops.filter((_, i) => i !== index) })}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full"
              disabled={draft.stops.length >= 30}
              onClick={() => patch({ stops: [...draft.stops, emptyStop()] })}
            >
              <Plus className="h-3.5 w-3.5" />
              경유 코스 추가
            </Button>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="tc-included">포함 사항 (줄바꿈 구분)</Label>
              <Textarea
                id="tc-included"
                rows={4}
                className="mt-1.5"
                value={draft.included}
                onChange={(e) => patch({ included: e.target.value })}
                placeholder={"왕복 전용버스\n수목원 입장권"}
              />
            </div>
            <div>
              <Label htmlFor="tc-excluded">불포함 사항 (줄바꿈 구분)</Label>
              <Textarea
                id="tc-excluded"
                rows={4}
                className="mt-1.5"
                value={draft.excluded}
                onChange={(e) => patch({ excluded: e.target.value })}
                placeholder={"중식 및 개인 식음료\n여행자 보험"}
              />
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-[minmax(0,1fr)_9rem]">
            <div>
              <Label htmlFor="tc-dismissal-place">해산 장소</Label>
              <Input
                id="tc-dismissal-place"
                className="mt-1.5"
                maxLength={100}
                value={draft.dismissalPlace}
                onChange={(e) => patch({ dismissalPlace: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="tc-dismissal-time">예정 해산 시각</Label>
              <Input
                id="tc-dismissal-time"
                className="mt-1.5"
                maxLength={10}
                placeholder="18:30"
                value={draft.dismissalTime}
                onChange={(e) => patch({ dismissalTime: e.target.value })}
              />
            </div>
          </div>

          <Button
            type="button"
            size="lg"
            className="w-full"
            disabled={saving || uploading}
            onClick={save}
          >
            {saving ? "일괄 반영 중..." : `콘텐츠 저장 및 예정 회차 ${group.upcomingCount}개 반영`}
          </Button>
          {applied !== null && (
            <p
              className="rounded-lg border border-forest/25 bg-forest/10 p-3 text-xs font-semibold text-forest sm:text-sm"
              role="status"
            >
              저장이 완료되었습니다 (적용 회차 {applied}개).
            </p>
          )}
        </div>
      )}
    </section>
  );
}
