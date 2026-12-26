import type { Context, Lang } from "../contracts";
import { requestSource } from "../data/request-source";

/** The only way for a page or action to learn where a request comes from. */
export const getRequestContext = async (lang: Lang): Promise<Context> => ({
  source: await requestSource(),
  lang,
});
