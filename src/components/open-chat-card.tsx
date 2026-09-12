import { MessagesSquare } from "lucide-react";
import { Button } from "@/components/ui/button";

/** 회차별 오픈채팅방 입장 안내 (링크가 등록된 투어에서만 보입니다). */
export function OpenChatCard({ url, tourTitle }: { url: string; tourTitle?: string }) {
  if (!url) return null;

  return (
    <div className="rounded-2xl bg-secondary p-5 text-left">
      <h3 className="flex items-center gap-2 text-base font-bold">
        <MessagesSquare className="h-5 w-5 text-primary" aria-hidden="true" />
        참가자 오픈채팅방
      </h3>
      <p className="mt-1.5 text-sm text-muted-foreground">
        이번 투어 참가자들과 미리 인사하고 정보 나눠보세요.
      </p>
      <Button asChild className="mt-3 w-full">
        <a href={url} target="_blank" rel="noopener noreferrer">
          {tourTitle ? `${tourTitle} 채팅방 입장하기` : "오픈채팅방 입장하기"}
        </a>
      </Button>
    </div>
  );
}
