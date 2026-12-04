import { describe, expect, it } from "vitest";
import { contactPhone, ftcBusinessInfoUrl, mailOrderLabel } from "./business-info";

describe("business info display rules", () => {
  it("shows 'in progress' while the mail-order number is empty", () => {
    expect(mailOrderLabel("")).toBe("통신판매업 신고 진행 중");
    expect(mailOrderLabel("  ")).toBe("통신판매업 신고 진행 중");
  });
  it("shows the number once it is filled in", () => {
    expect(mailOrderLabel("제2026-인천서구-0001호")).toBe("통신판매업 신고번호 제2026-인천서구-0001호");
  });
  it("links the FTC lookup with digits only", () => {
    expect(ftcBusinessInfoUrl("289-04-04024")).toBe(
      "https://www.ftc.go.kr/bizCommPop.do?wrkr_no=2890404024",
    );
  });
  it("hides an empty phone number", () => {
    expect(contactPhone("")).toBe("");
    expect(contactPhone(" 032-000-0000 ")).toBe("032-000-0000");
  });
});
