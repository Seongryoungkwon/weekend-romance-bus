import { expect, it } from "vitest";
import { friendlyRewardError } from "./reward-config";

it("explains that another person's reward code cannot be used", () => {
  expect(friendlyRewardError("REWARD_CODE_OWNER_MISMATCH"))
    .toBe("이 할인코드는 발급받은 분의 예약에만 사용할 수 있어요.");
});