/** zod schemas for every API request body. */
import { z } from "zod";
import { TurnSchema } from "@/ai/contracts";
import { ProfileSchema } from "@/core/types";

/** Body of /api/plan and /api/narrate: the household profile. */
export const PlanRequest = z.object({ profile: ProfileSchema });

/** Body of /api/chat: the profile plus 1 to 12 chat turns. */
export const ChatRequest = z.object({
  profile: ProfileSchema,
  history: z.array(TurnSchema).min(1).max(12),
});
