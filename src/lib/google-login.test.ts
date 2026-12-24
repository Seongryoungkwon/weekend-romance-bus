import { afterEach, describe, expect, it, vi } from "vitest";
import { startGoogleLogin } from "./google-login";

const { direct, managed } = vi.hoisted(() => ({ direct: vi.fn(), managed: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { signInWithOAuth: direct } },
}));
vi.mock("@/integrations/lovable", () => ({
  lovable: { auth: { signInWithOAuth: managed } },
}));

describe("Google 로그인 연결", () => {
  const origin = "https://example.test";
  afterEach(() => {
    vi.resetAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });
  it("기존 빌드는 Lovable 인증을 유지한다", async () => {
    vi.stubGlobal("window", { location: { origin } });
    vi.stubEnv("VITE_GOOGLE_AUTH", "");
    managed.mockResolvedValue({ redirected: true });
    expect(await startGoogleLogin()).toEqual({ redirected: true });
    expect(managed).toHaveBeenCalledWith("google", {
      redirect_uri: origin,
      extraParams: { prompt: "select_account" },
    });
    expect(direct).not.toHaveBeenCalled();
  });
  it("독립 빌드는 해당 도메인으로 되돌아오는 Supabase 인증을 요청한다", async () => {
    vi.stubGlobal("window", { location: { origin } });
    vi.stubEnv("VITE_GOOGLE_AUTH", "supabase");
    direct.mockResolvedValue({ data: { url: "https://example.test/auth" }, error: null });
    expect(await startGoogleLogin()).toEqual({ redirected: true, error: null });
    expect(direct).toHaveBeenCalledWith({
      provider: "google",
      options: { redirectTo: origin, queryParams: { prompt: "select_account" } },
    });
    expect(managed).not.toHaveBeenCalled();
  });
});
