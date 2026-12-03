import { useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { KeyRound, LogOut, Mail, ShieldAlert, ShieldCheck } from "lucide-react";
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
  if (m.includes("rate limit") || m.includes("security purposes"))
    return "메일을 너무 자주 요청했어요. 1분쯤 뒤에 다시 시도해 주세요.";
  if (m.includes("expired") || m.includes("invalid"))
    return "코드가 맞지 않거나 시간이 지났어요. 코드를 다시 받아 주세요.";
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
      setStage(
        status.isAdmin
          ? { kind: "admin", email: status.email }
          : { kind: "denied", email: status.email || data.session.user.email || "" },
      );
    } catch {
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
    const { error } = await supabase.auth.verifyOtp({
      email: sentTo,
      token: otp.trim(),
      type: "email",
    });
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
        <div className="border-b border-border bg-card">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-forest/12 px-2 py-0.5 text-xs font-bold text-forest">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                인증됨
              </span>
              <p className="min-w-0 truncate text-xs font-semibold text-muted-foreground sm:text-sm">
                관리자 세션 · <span className="font-mono text-foreground">{stage.email}</span>
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={signOut}>
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> 로그아웃
            </Button>
          </div>
        </div>
        {children}
      </>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-14 sm:py-18">
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-lift">
        <div className="bg-navy px-6 py-5 text-navy-foreground">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300">
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            ADMINISTRATION PORTAL
          </span>
          <h1 className="mt-1 text-xl font-bold tracking-tight text-white">
            재미로여행 운영 관리 콘솔
          </h1>
          <p className="mt-1 text-xs text-navy-foreground/75">
            사전 승인된 관리자 이메일 일회용 인증(OTP)으로 접속합니다.
          </p>
        </div>

        <div className="p-6">
          {stage.kind === "checking" && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              관리자 인증 세션을 확인하는 중…
            </p>
          )}

          {stage.kind === "denied" && (
            <div className="space-y-4" role="alert">
              <div className="rounded-lg border border-destructive/25 bg-destructive/8 p-4">
                <p className="flex items-center gap-2 text-sm font-bold text-destructive">
                  <ShieldAlert className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />{" "}
                  {ADMIN_DENIED_MESSAGE}
                </p>
                <p className="mt-1.5 break-all text-xs leading-relaxed text-muted-foreground">
                  현재 로그인 계정:{" "}
                  <strong className="font-mono text-foreground">
                    {stage.email || "알 수 없음"}
                  </strong>
                  . 허용 목록에 등록된 관리자 이메일로 다시 로그인해 주세요.
                </p>
              </div>
              <Button className="w-full" size="lg" onClick={signOut}>
                <LogOut className="h-4 w-4" aria-hidden="true" /> 로그아웃 후 계정 전환
              </Button>
            </div>
          )}

          {stage.kind === "signedOut" && !sentTo && (
            <form onSubmit={sendCode} className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                  1
                </span>
                관리자 이메일 입력 (비밀번호 미사용)
              </div>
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
                  placeholder="admin@example.com"
                  className="mt-1.5 h-11"
                />
              </div>
              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={busy || !email.includes("@")}
              >
                <Mail className="h-4 w-4" aria-hidden="true" />{" "}
                {busy ? "인증 코드 발송 중..." : "로그인 코드 요청"}
              </Button>
            </form>
          )}

          {stage.kind === "signedOut" && sentTo && (
            <form onSubmit={verifyCode} className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                  2
                </span>
                이메일 인증 코드 확인
              </div>
              <p className="break-all rounded-lg bg-secondary/60 p-3 text-xs leading-relaxed text-muted-foreground">
                <strong className="font-mono text-foreground">{sentTo}</strong> 앞으로 일회용 코드를
                발송했습니다. 메일 본문의 숫자 코드를 입력하거나 로그인 링크를 클릭해 주세요.
              </p>
              <div>
                <Label htmlFor="admin-otp">인증 코드</Label>
                <Input
                  id="admin-otp"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  value={otp}
                  maxLength={8}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="6~8자리 숫자 코드"
                  className="mt-1.5 h-12 text-center font-mono text-lg font-bold tracking-widest tabular-nums"
                />
              </div>
              <Button type="submit" size="lg" className="w-full" disabled={busy || otp.length < 6}>
                {busy ? "인증 검증 중..." : "콘솔 접속하기"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-full"
                disabled={busy}
                onClick={() => setSentTo("")}
              >
                이메일 변경 · 코드 재발송
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
