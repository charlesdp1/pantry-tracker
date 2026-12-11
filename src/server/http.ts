import type { Context, Input } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { z } from 'zod';
import type { ErrorCode } from '../shared/schemas/errors';
import type { AppEnv } from './bindings';

export function fail<P extends string, I extends Input>(
  c: Context<AppEnv, P, I>,
  code: Exclude<ErrorCode, 'network'>,
  status: ContentfulStatusCode,
) {
  return c.json({ error: { code } }, status);
}

// A missing or malformed body fails validation like any invalid input.
export async function readJson<T, P extends string, I extends Input>(
  c: Context<AppEnv, P, I>,
  schema: z.ZodType<T>,
) {
  return schema.safeParse(await c.req.json().catch(() => null));
}

// `Content-Type` without parameters, lowercased: `image/WEBP; q=1` is `image/webp`.
export function mediaType<P extends string, I extends Input>(c: Context<AppEnv, P, I>) {
  return c.req.header('Content-Type')?.split(';')[0].trim().toLowerCase() ?? '';
}

export function uuidParam<P extends string, I extends Input>(
  c: Context<AppEnv, P, I>,
  name: string,
) {
  return z.uuid().safeParse(c.req.param(name));
}
