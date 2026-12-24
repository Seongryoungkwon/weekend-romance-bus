import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

type Setup = { factorId: string; qrCode: string; secret: string };

/** 인증 앱(TOTP) 등록과 6자리 코드 확인. 관리자 계정은 이 단계를 마쳐야 서버 기능을 쓸 수 있습니다. */
export function AdminSecondFactor({
  email,
  onVerified,
  onSignOut,
}: {
  email: string;
  onVerified: () => Promise<void>;
  onSignOut: () => void;
}) {
  // undefined: 확인 중, null: 등록된 인증 앱 없음
  const [factorId, setFactorId] = useState<string | null>();
  const [failed, setFailed] = useState(false);
  const [setup, setSetup] = useState<Setup | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    setFailed(false);
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (error) setFailed(true);
    else setFactorId(data.totp[0]?.id ?? null);
  }

  useEffect(() => {
    void load();
  }, []);

  async function startSetup() {
    setBusy(true);
    try {
      // 등록하다 만 항목이 남아 있으면 새로 등록할 수 없어 먼저 지웁니다.
      const { data, error: listError } = await supabase.auth.mfa.listFactors();
      if (listError) throw listError;
      for (const f of data.all)
        if (f.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: f.id });
      const { data: created, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        issuer: "재미로여행 관리자",
        friendlyName: "관리자 인증 앱",
      });
      if (error) throw error;
      setSetup({
        factorId: created.id,
        qrCode: created.totp.qr_code,
        secret: created.totp.secret,
      });
    } catch (e) {
      console.error(e);
      toast.error("2단계 인증 등록을 시작하지 못했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    const id = setup?.factorId ?? factorId;
    if (!id) return;
    setBusy(true);
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: id, code });
    if (error) {
      setBusy(false);
      setCode("");
      toast.error("코드가 맞지 않아요. 인증 앱에 지금 보이는 숫자를 입력해 주세요.");
      return;
    }
    toast.dismiss();
    await onVerified();
  }

  const showCode = Boolean(setup ?? factorId);

  return (
    <div className="space-y-4 text-sm">
      <div>
        <h2 className="text-base font-bold">2단계 인증</h2>
        <p className="mt-1 leading-relaxed break-keep text-muted-foreground">
          <span className="break-all">{email}</span> 계정으로 로그인했습니다.{" "}
          {factorId
            ? "인증 앱에 보이는 6자리 숫자를 입력해 주세요."
            : factorId === null &&
              "고객 정보를 보호하기 위해 휴대폰 인증 앱을 한 번 등록해야 합니다."}
        </p>
      </div>

      {failed && (
        <p role="alert">
          인증 상태를 확인하지 못했어요.{" "}
          <button type="button" className="underline" onClick={() => void load()}>
            다시 시도
          </button>
        </p>
      )}
      {factorId === undefined && !failed && <p role="status">인증 상태를 확인하는 중…</p>}

      {factorId === null && !setup && (
        <Button type="button" size="lg" className="w-full" disabled={busy} onClick={startSetup}>
          {busy ? "준비 중..." : "인증 앱 등록하기"}
        </Button>
      )}

      {setup && (
        <ol className="list-decimal space-y-3 pl-5">
          <li>휴대폰에 Google Authenticator 같은 인증 앱을 설치합니다.</li>
          <li>
            앱에서 아래 QR 코드를 찍습니다.
            <img
              src={setup.qrCode}
              alt="인증 앱 등록 QR 코드"
              className="mt-2 h-44 w-44 rounded-lg border border-border bg-white p-2"
            />
            <span className="mt-2 block text-muted-foreground">
              이 휴대폰으로 등록한다면 앱에서 설정 키 입력을 골라 아래 값을 넣어 주세요.
            </span>
            <span className="mt-1 block rounded-lg bg-secondary/60 p-2 font-mono text-xs break-all select-all">
              {setup.secret}
            </span>
          </li>
          <li>앱에 보이는 6자리 숫자를 입력합니다.</li>
        </ol>
      )}

      {showCode && (
        <form onSubmit={verify} className="space-y-3">
          <div>
            <Label htmlFor="admin-totp">인증 앱 코드</Label>
            <Input
              id="admin-totp"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              value={code}
              maxLength={6}
              placeholder="6자리 숫자"
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              className="mt-1.5 h-12 text-center font-mono text-lg font-bold tracking-widest tabular-nums"
            />
          </div>
          <Button type="submit" size="lg" className="w-full" disabled={busy || code.length !== 6}>
            {busy ? "확인 중..." : "확인"}
          </Button>
        </form>
      )}

      <Button type="button" variant="ghost" className="w-full" onClick={onSignOut}>
        다른 계정으로 로그인
      </Button>
    </div>
  );
}
