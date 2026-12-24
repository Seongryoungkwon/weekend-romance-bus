import { useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { LogOut, Mail, ShieldAlert, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { AdminPasswordDialog } from "@/components/admin-password-dialog";
import { AdminSecondFactor } from "@/components/admin-second-factor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { startGoogleLogin } from "@/lib/google-login";
import { ADMIN_DENIED_MESSAGE } from "@/lib/admin-access";
import { getMyAdminStatus } from "@/lib/admin-session.functions";
import {
  ADMIN_AUTH_RETURN_PATH,
  clearAuthReturnPath,
  rememberAuthReturnPath,
} from "@/lib/auth-return";

type Stage =
  | { kind: "checking" }
  | { kind: "signedOut" }
  | { kind: "denied"; email: string }
  | { kind: "secondFactor"; email: string }
  | { kind: "admin"; email: string };

function authErrorMessage(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials"))
    return "이메일이나 비밀번호가 맞지 않아요. 비밀번호를 정한 적이 없다면 이메일 코드로 로그인해 주세요.";
  if (m.includes("rate limit") || m.includes("security purposes"))
    return "메일을 너무 자주 요청했어요. 1분쯤 뒤에 다시 시도해 주세요.";
  if (m.includes("expired") || m.includes("invalid"))
    return "코드가 맞지 않거나 시간이 지났어요. 코드를 다시 받아 주세요.";
  return "로그인을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.";
}

/** 관리자 화면 입구: 로그인(Google, 비밀번호, 이메일 코드) → 허용 목록 확인 → 2단계 인증 → 통과하면 children 표시 */
export function AdminGate({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const checkAdmin = useServerFn(getMyAdminStatus);
  const [stage, setStage] = useState<Stage>({ kind: "checking" });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
          ? { kind: status.secondFactor ? "admin" : "secondFactor", email: status.email }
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

  async function signInWithGoogle() {
    setBusy(true);
    rememberAuthReturnPath(ADMIN_AUTH_RETURN_PATH);
    const result = await startGoogleLogin().catch(() => ({ error: true, redirected: false }));
    if (result.error) {
      clearAuthReturnPath();
      setBusy(false);
      toast.error("Google 로그인을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.");
      return;
    }
    if (result.redirected) return;

    setStage({ kind: "checking" });
    await refresh();
    setBusy(false);
  }

  async function signInWithPassword(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) {
      setBusy(false);
      toast.error(authErrorMessage(error.message));
      return;
    }
    setPassword("");
    setStage({ kind: "checking" });
    await refresh();
    setBusy(false);
  }

  async function sendCode() {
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
            <div className="flex gap-2">
              <AdminPasswordDialog />
              <Button variant="outline" size="sm" onClick={signOut}>
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> 로그아웃
              </Button>
            </div>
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
          <h1 className="text-xl font-bold tracking-tight text-white">재미로여행 운영 관리 콘솔</h1>
          <p className="mt-1 text-xs text-navy-foreground/75">
            승인된 관리자 이메일로 로그인한 뒤 인증 앱 코드를 확인합니다.
          </p>
        </div>

        <div className="p-6">
          {stage.kind === "checking" && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              관리자 인증 세션을 확인하는 중…
            </p>
          )}

          {stage.kind === "secondFactor" && (
            <AdminSecondFactor
              email={stage.email}
              onVerified={() => {
                setStage({ kind: "checking" });
                return refresh();
              }}
              onSignOut={signOut}
            />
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
            <>
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="w-full gap-2.5 border-[#747775] bg-white px-3 font-medium text-[#1F1F1F] shadow-none hover:bg-[#F8F8F8]"
                disabled={busy}
                onClick={signInWithGoogle}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  className="!size-[18px]"
                  aria-hidden="true"
                >
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
                <span className="text-sm leading-5">Google로 로그인</span>
              </Button>
              <div className="my-5 flex items-center gap-3" aria-hidden="true">
                <span className="h-px flex-1 bg-border" />
                <span className="text-xs text-muted-foreground">또는 이메일로 로그인</span>
                <span className="h-px flex-1 bg-border" />
              </div>
              <form onSubmit={signInWithPassword} className="space-y-4">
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
                <div>
                  <Label htmlFor="admin-password">비밀번호</Label>
                  <Input
                    id="admin-password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    maxLength={72}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1.5 h-11"
                  />
                </div>
                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={busy || !email.includes("@") || !password}
                >
                  {busy ? "처리 중..." : "로그인"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  disabled={busy || !email.includes("@")}
                  onClick={sendCode}
                >
                  <Mail className="h-4 w-4" aria-hidden="true" /> 비밀번호 없이 이메일 코드 받기
                </Button>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  처음 로그인하거나 비밀번호를 잊었다면 이메일 코드를 받아 주세요. 비밀번호는 로그인
                  후 정할 수 있습니다.
                </p>
              </form>
            </>
          )}

          {stage.kind === "signedOut" && sentTo && (
            <form onSubmit={verifyCode} className="space-y-4">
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
                {busy ? "인증 검증 중..." : "확인"}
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
