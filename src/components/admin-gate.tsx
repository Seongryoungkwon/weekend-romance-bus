import { useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { LogOut, Mail, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { ADMIN_DENIED_MESSAGE } from "@/lib/admin-access";
import { getMyAdminStatus } from "@/lib/admin-session.functions";

type Stage =
  | { kind: "checking" }
  | { kind: "signedOut" }
  | { kind: "denied"; email: string }
  | { kind: "admin"; email: string };

function authErrorMessage(message: string) {
  const m = message.toLowerCase();
  if (m.includes("rate limit") || m.includes("security purposes")) return "메일을 너무 자주 요청했어요. 1분쯤 뒤에 다시 시도해 주세요.";
  if (m.includes("expired") || m.includes("invalid")) return "코드가 맞지 않거나 시간이 지났어요. 코드를 다시 받아 주세요.";
  return "로그인을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.";
}

/** 관리자 화면 입구: 이메일 코드 로그인 → 관리자 허용 목록 확인 → 통과하면 children 표시 */
export function AdminGate({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const checkAdmin = useServerFn(getMyAdminStatus);
  const [stage, setStage] = useState<Stage>({ kind: "checking" });
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [busy, setBusy] = useState(false);

  async function refresh() {
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      setStage({ kind: "signedOut" });
      return;
    }
    try {
      const status = await checkAdmin();
      setStage(status.isAdmin ? { kind: "admin", email: status.email } : { kind: "denied", email: status.email || data.session.user.email || "" });
    } catch {
      // 만료되었거나 검증할 수 없는 로그인은 로그아웃 상태로 돌립니다.
      await supabase.auth.signOut();
      setStage({ kind: "signedOut" });
    }
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    const target = email.trim().toLowerCase();
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: target,
      options: { shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/admin` },
    });
    setBusy(false);
    if (error) {
      toast.error(authErrorMessage(error.message));
      return;
    }
    setSentTo(target);
    setOtp("");
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ email: sentTo, token: otp.trim(), type: "email" });
    if (error) {
      setBusy(false);
      toast.error(authErrorMessage(error.message));
      return;
    }
    setStage({ kind: "checking" });
    await refresh();
    setBusy(false);
  }

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    setSentTo("");
    setOtp("");
    setStage({ kind: "signedOut" });
  }

  if (stage.kind === "admin") {
    return (
      <>
        <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-3 px-4 pt-6">
          <p className="min-w-0 truncate text-sm text-muted-foreground">관리자 {stage.email}</p>
          <Button variant="outline" onClick={signOut}>
            <LogOut className="h-4 w-4" aria-hidden="true" /> 로그아웃
          </Button>
        </div>
        {children}
      </>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-12">
      <h1 className="text-3xl font-bold">운영 관리</h1>

      {stage.kind === "checking" && <p className="mt-6 text-muted-foreground">로그인 상태를 확인하는 중…</p>}

      {stage.kind === "denied" && (
        <div className="mt-6 space-y-4 rounded-2xl bg-card p-6 shadow-soft" role="alert">
          <p className="flex items-center gap-2 text-lg font-bold">
            <ShieldAlert className="h-5 w-5 text-destructive" aria-hidden="true" /> {ADMIN_DENIED_MESSAGE}
          </p>
          <p className="break-all text-sm text-muted-foreground">
            지금 로그인한 계정: {stage.email || "알 수 없음"}. 관리자 이메일로 다시 로그인해 주세요.
          </p>
          <Button className="h-14 w-full" onClick={signOut}>
            <LogOut className="h-4 w-4" aria-hidden="true" /> 로그아웃
          </Button>
        </div>
      )}

      {stage.kind === "signedOut" && !sentTo && (
        <form onSubmit={sendCode} className="mt-6 space-y-4 rounded-2xl bg-card p-6 shadow-soft">
          <p className="text-sm text-muted-foreground">관리자 이메일을 입력하면 로그인 코드를 메일로 보내 드려요. 비밀번호는 쓰지 않아요.</p>
          <div>
            <Label htmlFor="admin-email">관리자 이메일</Label>
            <Input
              id="admin-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              value={email}
              maxLength={200}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="h-14 text-base"
            />
          </div>
          <Button type="submit" className="h-14 w-full" disabled={busy || !email.includes("@")}>
            <Mail className="h-4 w-4" aria-hidden="true" /> {busy ? "보내는 중..." : "로그인 코드 받기"}
          </Button>
        </form>
      )}

      {stage.kind === "signedOut" && sentTo && (
        <form onSubmit={verifyCode} className="mt-6 space-y-4 rounded-2xl bg-card p-6 shadow-soft">
          <p className="break-all text-sm text-muted-foreground">
            <strong className="text-foreground">{sentTo}</strong> 으로 메일을 보냈어요. 메일에 적힌 코드를 입력하거나, 메일 안의 로그인 링크를 눌러 주세요. 메일이
            안 보이면 스팸함도 확인해 주세요.
          </p>
          <div>
            <Label htmlFor="admin-otp">로그인 코드</Label>
            <Input
              id="admin-otp"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              value={otp}
              maxLength={8}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              placeholder="메일로 받은 숫자 코드"
              className="h-14 text-center text-xl tracking-widest"
            />
          </div>
          <Button type="submit" className="h-14 w-full" disabled={busy || otp.length < 6}>
            {busy ? "확인 중..." : "로그인"}
          </Button>
          <Button type="button" variant="ghost" className="w-full" disabled={busy} onClick={() => setSentTo("")}>
            이메일 다시 입력 · 코드 다시 받기
          </Button>
        </form>
      )}
    </div>
  );
}
