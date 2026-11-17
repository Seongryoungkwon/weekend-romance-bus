import { z } from "zod";

export const ageGroupSchema = z.enum(["10s", "20s", "30s", "40s", "50s", "60s+"], {
  message: "나이대를 선택해 주세요.",
});
export const genderSchema = z.enum(["male", "female", "na"], {
  message: "성별을 선택해 주세요.",
});

export const reservationDemographicsSchema = z.object({
  ageGroup: ageGroupSchema,
  gender: genderSchema,
});

export type AgeGroup = z.infer<typeof ageGroupSchema>;
export type Gender = z.infer<typeof genderSchema>;
