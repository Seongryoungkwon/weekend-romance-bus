import { z } from "zod";

/** 계좌이체 결제 공용 규칙 (화면과 서버가 같이 씁니다). */
export const paymentModeSchema = z.enum(["toss", "bank_transfer"]);
export type PaymentMode = z.infer<typeof paymentModeSchema>;

export type BankAccount = { bankName: string; accountNumber: string; accountHolder: string };
export type PaymentSettings = BankAccount & { mode: PaymentMode };

export const depositorSchema = z
  .string()
  .trim()
  .min(1, { message: "입금자명을 입력해 주세요." })
  .max(30, { message: "입금자명은 30자 이내로 입력해 주세요." });

export const paymentSettingsSchema = z
  .object({
    mode: paymentModeSchema,
    bankName: z.string().trim().max(30),
    accountNumber: z
      .string()
      .trim()
      .max(40)
      .regex(/^[0-9-]*$/, { message: "계좌번호는 숫자와 - 만 입력해 주세요." }),
    accountHolder: z.string().trim().max(40),
  })
  .refine((v) => v.mode === "toss" || (v.bankName && v.accountNumber && v.accountHolder), {
    message: "계좌이체를 켜려면 은행, 계좌번호, 예금주를 모두 입력해 주세요.",
  });

export function accountOf(settings: PaymentSettings): BankAccount {
  const { bankName, accountNumber, accountHolder } = settings;
  return { bankName, accountNumber, accountHolder };
}

/** 토스 테스트 키로는 실제 돈이 들어오지 않습니다. */
export function isTestTossKey(clientKey: string) {
  return clientKey.startsWith("test_");
}

export type AdminReservationFilter = "deposit" | "refund" | "paid" | "cancelled" | "all";

export type AdminReservation = {
  reservationNumber: string;
  tourTitle: string;
  departDate: string;
  customerName: string;
  phone: string;
  headcount: number;
  totalPrice: number;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  createdAt: string;
  holdExpiresAt: string | null;
  depositorName: string;
  depositReportedAt: string | null;
  refundAmount: number;
  refundRate: number;
  refundTransfer: string | null;
  cancelReason: string;
};

type StateFields = Pick<
  AdminReservation,
  "status" | "paymentStatus" | "paymentMethod" | "depositReportedAt" | "refundTransfer"
>;

/** 관리자 목록에 보여 줄 예약 상태 한 줄 */
export function reservationStateLabel(r: StateFields) {
  if (r.status === "cancelled") {
    if (r.refundTransfer === "needed") return "환불 송금 필요";
    if (r.refundTransfer === "done") return "환불 송금 완료";
    if (r.paymentStatus === "expired")
      return r.depositReportedAt ? "입금 알림 뒤 기한 만료" : "기한 만료";
    return r.paymentStatus === "refunded" ? "취소 · 환불됨" : "취소됨";
  }
  if (r.paymentStatus === "paid") return "결제 완료";
  if (r.paymentMethod === "bank_transfer")
    return r.depositReportedAt ? "입금 확인 필요" : "입금 대기";
  return "카드 결제 대기";
}

export function canConfirmDeposit(r: StateFields) {
  return (
    r.paymentMethod === "bank_transfer" && r.status === "pending" && r.paymentStatus !== "paid"
  );
}
