import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ArrowDown, ArrowUp, ImagePlus, Images, Plus, Trash2 } from "lucide-react";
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

type StopDraft = { place: string; startTime: string; endTime: string; description: string; tags: string };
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

const emptyStop = (): StopDraft => ({ place: "", startTime: "", endTime: "", description: "", tags: "" });
const field = "h-12 text-base";

/** 관리자: 사진 묶음 · 코스 · 포함사항 등 상세페이지 콘텐츠를 제목 단위로 편집합니다. */
export function AdminTourContent({ code, focusTitle, focusKey }: { code: string; focusTitle: string; focusKey: number }) {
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
      const list = await listFn({ data: { code: code.trim() } });
      setGroups(list);
      pick(list, selectTitle);
      return list;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "투어 목록을 불러오지 못했어요.");
      return null;
    }
  }

  // 처음 열 때와, 새 투어 등록 직후(focusKey 변경) 목록을 불러와 해당 투어를 바로 엽니다.
  useEffect(() => {
    void reload(focusTitle).then((list) => {
      if (focusKey > 0 && list) sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey]);

  const patch = (next: Partial<Draft>) => setDraft((prev) => (prev ? { ...prev, ...next } : prev));
  const patchStop = (index: number, next: Partial<StopDraft>) =>
    setDraft((prev) => (prev ? { ...prev, stops: prev.stops.map((s, i) => (i === index ? { ...s, ...next } : s)) } : prev));

  async function handleFiles(fileList: FileList | null) {
    if (!draft || !fileList || fileList.length === 0) return;
    const room = MAX_GALLERY_PHOTOS - draft.gallery.length;
    const files = Array.from(fileList).slice(0, Math.max(0, room));
    if (files.length < fileList.length) toast.error(`사진은 ${MAX_GALLERY_PHOTOS}장까지 등록할 수 있어요.`);
    if (files.length === 0) return;
    setUploading(true);
    try {
      let latest: UploadItem[] = [];
      const uploaded = await uploadTourImages(
        files,
        (contentType) => getUrl({ data: { code: code.trim(), contentType, kind: "tour" } }),
        (items) => {
          latest = items;
          setUploads(items);
        },
      );
      if (uploaded.length > 0) {
        setPreviews((prev) => ({ ...prev, ...Object.fromEntries(uploaded.map((u) => [u.url, u.previewUrl])) }));
        setDraft((prev) => (prev ? { ...prev, gallery: [...prev.gallery, ...uploaded.map((u) => u.url)] } : prev));
      }
      const failed = latest.filter((i) => i.status === "failed");
      if (failed.length > 0) toast.error(`올리지 못한 사진 ${failed.length}장: ${failed.map((f) => f.name).join(", ")}`);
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
      const result = await saveFn({ data: { code: code.trim(), ...parsed.data } });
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
  const themeOptions = draft && !(THEMES as readonly string[]).includes(draft.theme) && draft.theme ? [draft.theme, ...THEMES] : [...THEMES];

  return (
    <section ref={sectionRef} className="mt-10 scroll-mt-24 space-y-4">
      <h2 className="flex items-center gap-2 text-2xl">
        <Images className="h-5 w-5 text-primary" aria-hidden="true" />
        투어 콘텐츠 관리
      </h2>
      <p className="text-sm text-muted-foreground">
        상세페이지에 보이는 사진 · 코스 · 포함사항을 입력해요. 저장하면 같은 제목의 예정 회차 전체에 적용되고, 종료 · 취소된 회차는 바뀌지 않아요.
      </p>

      {groups === null ? (
        <p className="rounded-2xl bg-card p-6 text-sm text-muted-foreground shadow-soft">투어 목록을 불러오는 중이에요...</p>
      ) : groups.length === 0 ? (
        <p className="rounded-2xl bg-card p-6 text-sm text-muted-foreground shadow-soft">
          예정된 투어가 없어요. 먼저 &lsquo;새 투어 등록&rsquo;에서 투어를 만들어 주세요.
        </p>
      ) : (
        <ul className="space-y-2" aria-label="콘텐츠를 편집할 투어">
          {groups.map((g) => (
            <li key={g.title}>
              <button
                type="button"
                aria-pressed={g.title === title}
                onClick={() => pick(groups, g.title)}
                className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl p-4 text-left shadow-soft transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring ${
                  g.title === title ? "bg-primary/10 ring-2 ring-primary" : "bg-card hover:bg-secondary/60"
                }`}
              >
                <span className="min-w-0">
                  <span className="block truncate font-bold">{g.title}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    예정 회차 {g.upcomingCount}개 · 다음 출발 {formatShortDate(g.nextDepartDate)}
                  </span>
                </span>
                {g.missingPhoto && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-semibold text-destructive">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    사진 미등록
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      {group && draft && (
        <div className="space-y-6 rounded-2xl bg-card p-6 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="min-w-0 text-lg font-bold">{group.title}</h3>
            <Link to="/tours/$tourId" params={{ tourId: group.firstTourId }} className="text-sm text-primary underline">
              상세페이지 보기
            </Link>
          </div>

          <fieldset className="space-y-3">
            <legend className="text-base font-semibold">사진 묶음 ({draft.gallery.length}/{MAX_GALLERY_PHOTOS})</legend>
            <p className="text-sm text-muted-foreground">
              맨 앞 사진이 대표사진이에요. 올리는 사진은 자동으로 크기를 줄이고, 휴대폰 사진의 위치정보를 지워요.
            </p>
            {draft.gallery.length === 0 && (
              <p className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">등록된 사진이 없어요. 사진을 1장 이상 올려 주세요.</p>
            )}
            <ul className="space-y-2">
              {draft.gallery.map((url, index) => (
                <li key={url} className="grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-3 rounded-xl bg-secondary p-2">
                  <img src={previews[url] ?? url} alt={`사진 ${index + 1}`} className="h-16 w-22 rounded-lg object-cover" />
                  <span className="min-w-0 text-sm">
                    {index === 0 ? (
                      <span className="rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground">대표</span>
                    ) : (
                      <span className="text-muted-foreground">{index + 1}번째 사진</span>
                    )}
                  </span>
                  <span className="flex shrink-0">
                    <Button type="button" variant="ghost" size="icon" aria-label={`사진 ${index + 1} 위로`} disabled={index === 0} onClick={() => patch({ gallery: moveItem(draft.gallery, index, -1) })}>
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" aria-label={`사진 ${index + 1} 아래로`} disabled={index === draft.gallery.length - 1} onClick={() => patch({ gallery: moveItem(draft.gallery, index, 1) })}>
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" aria-label={`사진 ${index + 1} 삭제`} disabled={draft.gallery.length <= 1} onClick={() => patch({ gallery: draft.gallery.filter((_, i) => i !== index) })}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </span>
                </li>
              ))}
            </ul>
            {draft.gallery.length === 1 && <p className="text-xs text-muted-foreground">사진은 최소 1장이 필요해요. 바꾸려면 새 사진을 먼저 올린 뒤 지워 주세요.</p>}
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
            <Button type="button" variant="outline" className="h-12 w-full" disabled={uploading || draft.gallery.length >= MAX_GALLERY_PHOTOS} onClick={() => fileRef.current?.click()}>
              <ImagePlus className="h-4 w-4" />
              {uploading ? `사진 올리는 중... (${doneCount}/${uploads.length})` : "사진 올리기 (여러 장 선택 가능)"}
            </Button>
            {uploads.length > 0 && (
              <div className="space-y-2" role="status" aria-label="사진 업로드 진행 상황">
                <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                  <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.round((doneCount / uploads.length) * 100)}%` }} />
                </div>
                <ul className="space-y-1 text-sm">
                  {uploads.map((u, i) => (
                    <li key={`${u.name}-${i}`} className={`grid grid-cols-[minmax(0,1fr)_auto] gap-2 ${u.status === "failed" ? "text-destructive" : "text-muted-foreground"}`}>
                      <span className="truncate">{u.name}{u.error ? ` — ${u.error}` : ""}</span>
                      <span className="shrink-0 font-medium">{UPLOAD_STATUS_LABEL[u.status]}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </fieldset>

          <div className="space-y-4">
            <div>
              <Label htmlFor="tc-summary">한 줄 소개</Label>
              <Input id="tc-summary" className={field} value={draft.summary} maxLength={200} onChange={(e) => patch({ summary: e.target.value })} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="tc-theme">테마</Label>
                <select id="tc-theme" className="h-12 w-full rounded-md border border-input bg-background px-3 text-base" value={draft.theme} onChange={(e) => patch({ theme: e.target.value })}>
                  {themeOptions.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <Label htmlFor="tc-region">지역</Label>
                <Input id="tc-region" className={field} value={draft.region} maxLength={50} onChange={(e) => patch({ region: e.target.value })} />
              </div>
            </div>
          </div>

          <fieldset className="space-y-3">
            <legend className="text-base font-semibold">코스 타임라인</legend>
            {draft.stops.length === 0 && <p className="text-sm text-muted-foreground">등록된 코스가 없어요. 아래에서 추가해 주세요.</p>}
            {draft.stops.map((stop, index) => (
              <div key={index} className="space-y-2 rounded-xl bg-secondary p-3">
                <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_8rem_8rem]">
                  <Input aria-label={`코스 ${index + 1} 장소`} className={field} placeholder="장소 (예: 아침고요수목원)" maxLength={100} value={stop.place} onChange={(e) => patchStop(index, { place: e.target.value })} />
                  <Input aria-label={`코스 ${index + 1} 시작 시각`} className={field} type="time" value={stop.startTime} onChange={(e) => patchStop(index, { startTime: e.target.value })} />
                  <Input aria-label={`코스 ${index + 1} 종료 시각`} className={field} type="time" value={stop.endTime} onChange={(e) => patchStop(index, { endTime: e.target.value })} />
                </div>
                <Textarea aria-label={`코스 ${index + 1} 설명`} placeholder="설명" maxLength={500} rows={2} value={stop.description} onChange={(e) => patchStop(index, { description: e.target.value })} />
                <Input aria-label={`코스 ${index + 1} 태그`} className={field} placeholder="태그 (쉼표로 구분. 예: 포토스팟, 자유시간)" value={stop.tags} onChange={(e) => patchStop(index, { tags: e.target.value })} />
                <div className="flex gap-1">
                  <Button type="button" variant="ghost" size="icon" aria-label={`코스 ${index + 1} 위로`} disabled={index === 0} onClick={() => patch({ stops: moveItem(draft.stops, index, -1) })}>
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" aria-label={`코스 ${index + 1} 아래로`} disabled={index === draft.stops.length - 1} onClick={() => patch({ stops: moveItem(draft.stops, index, 1) })}>
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" aria-label={`코스 ${index + 1} 삭제`} onClick={() => patch({ stops: draft.stops.filter((_, i) => i !== index) })}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
            <Button type="button" variant="outline" className="h-12 w-full" disabled={draft.stops.length >= 30} onClick={() => patch({ stops: [...draft.stops, emptyStop()] })}>
              <Plus className="h-4 w-4" />
              코스 추가
            </Button>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="tc-included">포함 사항 (한 줄에 하나씩)</Label>
              <Textarea id="tc-included" rows={5} className="text-base" value={draft.included} onChange={(e) => patch({ included: e.target.value })} placeholder={"왕복 버스\n입장료"} />
            </div>
            <div>
              <Label htmlFor="tc-excluded">불포함 사항 (한 줄에 하나씩)</Label>
              <Textarea id="tc-excluded" rows={5} className="text-base" value={draft.excluded} onChange={(e) => patch({ excluded: e.target.value })} placeholder={"점심 식사\n개인 경비"} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_9rem]">
            <div>
              <Label htmlFor="tc-dismissal-place">해산 장소</Label>
              <Input id="tc-dismissal-place" className={field} maxLength={100} value={draft.dismissalPlace} onChange={(e) => patch({ dismissalPlace: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="tc-dismissal-time">해산 시각</Label>
              <Input id="tc-dismissal-time" className={field} maxLength={10} placeholder="18:30" value={draft.dismissalTime} onChange={(e) => patch({ dismissalTime: e.target.value })} />
            </div>
          </div>

          <Button type="button" className="h-14 w-full text-base" disabled={saving || uploading} onClick={save}>
            {saving ? "저장 중..." : `콘텐츠 저장 (예정 회차 ${group.upcomingCount}개에 적용)`}
          </Button>
          {applied !== null && (
            <p className="rounded-xl bg-secondary p-3 text-sm font-medium" role="status">
              저장했어요. 적용된 회차 {applied}개
            </p>
          )}
        </div>
      )}
    </section>
  );
}
