import { ExternalLink, MessagesSquare } from "lucide-react";
import { Button } from "@/components/ui/button";

/** 회차별 오픈채팅방 입장 안내 (링크가 등록된 투어에서만 보입니다). */
export function OpenChatCard({ url, tourTitle }: { url: string; tourTitle?: string }) {
  if (!url) return null;

  return (
    <div className="rounded-xl border border-primary/20 bg-accent/55 p-4 text-left sm:p-5">
      <h3 className="flex items-center gap-2 text-sm font-bold text-foreground sm:text-base">
        <MessagesSquare className="h-4.5 w-4.5 text-primary" aria-hidden="true" />
        예약자 전용 오픈채팅방
      </h3>
      <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
        동승 참가자 및 인솔자와 출발 전 집결 안내·현장 공지를 실시간으로 확인할 수 있습니다.
      </p>
      <Button asChild className="mt-3 w-full gap-1.5">
        <a href={url} target="_blank" rel="noopener noreferrer">
          {tourTitle ? `${tourTitle} 오픈채팅 입장` : "오픈채팅방 입장하기"}
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </Button>
    </div>
  );
}
