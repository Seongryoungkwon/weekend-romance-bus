/** 관리자 접속 코드를 확인합니다. 서버 함수 안에서만 호출하세요. */
export function assertAdminCode(code: string) {
  const expected = process.env["ADMIN_ACCESS_CODE"];
  if (!expected) throw new Error("관리자 접속 코드가 설정되지 않았어요.");
  if (code !== expected) throw new Error("관리자 접속 코드가 올바르지 않아요.");
}
