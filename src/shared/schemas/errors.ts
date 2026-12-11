// Stable codes the API returns as `{ error: { code } }`; `network` is client-only.
export const errorCodes = [
  'invalidRequest',
  'unauthorized',
  'forbidden',
  'notFound',
  'tooLarge',
  'serverError',
  'network',
] as const;
export type ErrorCode = (typeof errorCodes)[number];
