import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { PaymentSettings } from "@/lib/bank-transfer";

/** 결제 방식과 입금 계좌 (서버 전용 표 payment_settings의 한 줄) */
export async function readPaymentSettings(db: SupabaseClient<Database>): Promise<PaymentSettings> {
  const { data, error } = await db
    .from("payment_settings")
    .select("mode, bank_name, account_number, account_holder")
    .single();
  if (error) throw new Error("결제 설정을 읽지 못했어요. 잠시 후 다시 시도해 주세요.");
  return {
    mode: data.mode === "bank_transfer" ? "bank_transfer" : "toss",
    bankName: data.bank_name,
    accountNumber: data.account_number,
    accountHolder: data.account_holder,
  };
}
