/** 서버 전용 TossPayments API 클라이언트. 시크릿 키는 이 파일 안에서만 읽습니다. */

const TOSS_API = "https://api.tosspayments.com/v1/payments";

function authHeader() {
  const secretKey = process.env["TOSS_SECRET_KEY"];
  if (!secretKey) throw new Error("결제 설정이 완료되지 않았어요. 잠시 후 다시 시도해 주세요.");
  return `Basic ${Buffer.from(`${secretKey}:`).toString("base64")}`;
}

export type TossPayment = {
  paymentKey: string;
  orderId: string;
  totalAmount: number;
  method?: string;
  status: string;
  approvedAt?: string | null;
};

type TossError = { code?: string; message?: string };

async function request(url: string, body: unknown): Promise<TossPayment> {
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: authHeader(), "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const payload = (await response.json().catch(() => ({}))) as TossPayment & TossError;

  if (!response.ok) {
    console.error("TossPayments API error", response.status, payload.code, payload.message);
    throw new Error(payload.message || "결제 처리에 실패했어요. 다시 시도해 주세요.");
  }
  return payload;
}

/** 결제 승인 (POST /v1/payments/confirm) */
export function confirmTossPayment(input: { paymentKey: string; orderId: string; amount: number }) {
  return request(`${TOSS_API}/confirm`, input);
}

/**
 * 결제 취소 · 환불 (POST /v1/payments/{paymentKey}/cancel)
 * cancelAmount를 넘기면 부분 환불로 처리됩니다.
 */
export function cancelTossPayment(paymentKey: string, cancelReason: string, cancelAmount?: number) {
  const body: Record<string, unknown> = { cancelReason };
  if (typeof cancelAmount === "number" && cancelAmount > 0) body["cancelAmount"] = cancelAmount;
  return request(`${TOSS_API}/${encodeURIComponent(paymentKey)}/cancel`, body);
}
