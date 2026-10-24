import { z } from "zod";

// Missing input is opt-out; never coerce strings such as "false" into consent.
export const marketingConsentSchema = z.boolean().default(false);