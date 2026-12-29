import { describe, expect, it } from "vitest";
import { BUSINESS } from "@/lib/business-info";
import { buildMailtoHref, formatInquirySummary, makeInquiryCode } from "@/lib/jaemiro-inquiries";

describe("jaemiro-inquiries", () => {
  it("generates uppercase inquiry codes with expected prefix", () => {
    const grp = makeInquiryCode("GRP");
    const clb = makeInquiryCode("CLB");
    expect(grp).toMatch(/^JMR-GRP-[A-Z0-9]+$/);
    expect(clb).toMatch(/^JMR-CLB-[A-Z0-9]+$/);
  });

  it("formats non-empty fields into a clean receipt summary", () => {
    const text = formatInquirySummary({
      code: "JMR-GRP-TEST01",
      kindLabel: "소모임 합승 사전 수요조사",
      fields: [
        { label: "모임명", value: "부평 사진모임" },
        { label: "메모", value: "   " },
        { label: "인원", value: "5~7명" },
      ],
    });
    expect(text).toContain(`[${BUSINESS.serviceName} 소모임 합승 사전 수요조사 접수서]`);
    expect(text).toContain("접수코드: JMR-GRP-TEST01");
    expect(text).toContain("• 모임명: 부평 사진모임");
    expect(text).toContain("• 인원: 5~7명");
    expect(text).not.toContain("메모");
  });

  it("builds encoded mailto links using BUSINESS.email", () => {
    const href = buildMailtoHref("[재미로여행] 문의", "안녕하세요\n테스트");
    expect(href.startsWith(`mailto:${BUSINESS.email}?subject=`)).toBe(true);
    expect(href).toContain(encodeURIComponent("안녕하세요\n테스트"));
  });
});
