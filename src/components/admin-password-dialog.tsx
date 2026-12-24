import { useState } from "react";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { adminPasswordProblem, MIN_ADMIN_PASSWORD } from "@/lib/admin-access";

function passwordErrorMessage(code: string | undefined) {
  if (code === "same_password") return "지금 쓰는 비밀번호와 다른 것으로 정해 주세요.";
  if (code === "weak_password") return "너무 쉬운 비밀번호예요. 더 길고 복잡하게 정해 주세요.";
  if (code === "reauthentication_needed" || code === "session_expired")
    return "로그인한 지 오래됐어요. 로그아웃한 뒤 다시 로그인하고 바꿔 주세요.";
  return "비밀번호를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.";
}

/** 로그인한 관리자가 비밀번호를 정하거나 바꿉니다. */
export function AdminPasswordDialog() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [busy, setBusy] = useState(false);

  function change(next: boolean) {
    setOpen(next);
    setPassword("");
    setRepeat("");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const problem = adminPasswordProblem(password, repeat);
    if (problem) {
      toast.error(problem);
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error(passwordErrorMessage(error.code));
      return;
    }
    change(false);
    toast.success("비밀번호를 저장했어요. 다음부터 비밀번호로 로그인할 수 있습니다.");
  }

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <KeyRound className="h-3.5 w-3.5" aria-hidden="true" /> 비밀번호 설정
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>비밀번호 설정</DialogTitle>
          <DialogDescription>
            {MIN_ADMIN_PASSWORD}자 이상으로 정해 주세요. 로그인할 때 인증 앱 코드도 함께 확인합니다.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <div>
            <Label htmlFor="new-password">새 비밀번호</Label>
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              className="mt-1.5 h-11"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="new-password-repeat">새 비밀번호 다시 입력</Label>
            <Input
              id="new-password-repeat"
              type="password"
              autoComplete="new-password"
              className="mt-1.5 h-11"
              value={repeat}
              onChange={(e) => setRepeat(e.target.value)}
            />
          </div>
          <Button type="submit" className="w-full" disabled={busy || !password || !repeat}>
            {busy ? "저장 중..." : "비밀번호 저장"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
