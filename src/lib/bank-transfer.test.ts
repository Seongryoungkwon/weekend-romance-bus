import { describe, expect, it } from "vitest";
import {
  canConfirmDeposit,
  isTestTossKey,
  paymentSettingsSchema,
  reservationStateLabel,
} from "./bank-transfer";
import { formatDeadline } from "./format";

const base = {
  status: "pending",
  paymentStatus: "unpaid",
  paymentMethod: "bank_transfer",
  depositReportedAt: null,
  refundTransfer: null,
};

describe("계좌이체 규칙", () => {
  it("계좌 정보 없이는 계좌이체를 켤 수 없다", () => {
    const account = { bankName: "은행", accountNumber: "123-45", accountHolder: "재미로" };
    expect(paymentSettingsSchema.safeParse({ mode: "bank_transfer", ...account }).success).toBe(
      true,
    );
    expect(
      paymentSettingsSchema.safeParse({ mode: "bank_transfer", ...account, accountNumber: "" })
        .success,
    ).toBe(false);
    expect(
      paymentSettingsSchema.safeParse({
        mode: "toss",
        bankName: "",
        accountNumber: "",
        accountHolder: "",
      }).success,
    ).toBe(true);
  });

  it("예약 상태를 할 일 기준으로 보여준다", () => {
    expect(reservationStateLabel(base)).toBe("입금 대기");
    expect(reservationStateLabel({ ...base, depositReportedAt: "2026-12-25T00:00:00Z" })).toBe(
      "입금 확인 필요",
    );
    const cancelled = { ...base, status: "cancelled" };
    expect(
      reservationStateLabel({ ...cancelled, paymentStatus: "refunded", refundTransfer: "needed" }),
    ).toBe("환불 송금 필요");
    expect(
      reservationStateLabel({
        ...cancelled,
        paymentStatus: "expired",
        depositReportedAt: "2026-12-25T00:00:00Z",
      }),
    ).toBe("입금 알림 뒤 기한 만료");
    expect(reservationStateLabel({ ...base, paymentMethod: "toss" })).toBe("카드 결제 대기");
  });

  it("입금 확인은 대기 중인 계좌이체 예약에만 한다", () => {
    expect(canConfirmDeposit(base)).toBe(true);
    expect(canConfirmDeposit({ ...base, paymentMethod: "toss" })).toBe(false);
    expect(canConfirmDeposit({ ...base, status: "cancelled" })).toBe(false);
    expect(canConfirmDeposit({ ...base, status: "confirmed", paymentStatus: "paid" })).toBe(false);
  });

  it("토스 테스트 키를 구별한다", () => {
    expect(isTestTossKey("test_gck_abc")).toBe(true);
    expect(isTestTossKey("live_gck_abc")).toBe(false);
  });

  it("입금 기한은 한국시간으로 표시한다", () => {
    expect(formatDeadline("2027-01-08T14:59:00Z")).toBe("1월 8일 (금) 23:59");
    expect(formatDeadline("2027-01-08T15:30:00Z")).toBe("1월 9일 (토) 00:30");
  });
});
