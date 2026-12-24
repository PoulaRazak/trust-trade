import { z } from "zod";

export const review = z.strictObject({
  text: z.string().trim(),
});
