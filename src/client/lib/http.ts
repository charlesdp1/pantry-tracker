import { z } from 'zod';
import { errorCodes } from '../../shared/schemas/errors';
import type { ErrorCode } from '../../shared/schemas/errors';
import { checkVersion } from '../app/new-version';

export class ApiError extends Error {
  constructor(
    public readonly code: ErrorCode,
    public readonly status = 0,
  ) {
    super(code);
  }
}

async function requestResponse(path: string, init?: RequestInit): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(path, { credentials: 'same-origin', ...init });
  } catch {
    throw new ApiError('network');
  }
  checkVersion(response);
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const error = z.object({ error: z.object({ code: z.enum(errorCodes) }) }).safeParse(body);
    throw new ApiError(error.success ? error.data.error.code : 'serverError', response.status);
  }
  return response;
}

export async function request<T>(
  path: string,
  schema: z.ZodType<T>,
  init?: RequestInit,
): Promise<T> {
  const response = await requestResponse(path, init);
  const parsed = schema.safeParse(await response.json().catch(() => null));
  if (!parsed.success) {
    throw new ApiError('serverError');
  }
  return parsed.data;
}

export async function send(path: string, init: RequestInit) {
  await requestResponse(path, init);
}

export function sendJson(method: 'POST' | 'PUT' | 'DELETE', body: unknown): RequestInit {
  return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}

const errorMessages: Record<ErrorCode, string> = {
  invalidRequest: 'Certaines informations sont invalides.',
  unauthorized: 'Votre session a expiré. Rechargez la page pour vous reconnecter.',
  forbidden: 'Action refusée.',
  notFound: 'Cet article n’existe plus. Il a peut-être été supprimé.',
  tooLarge: 'La photo est trop volumineuse.',
  serverError: 'Une erreur est survenue. Réessayez.',
  network: 'Connexion impossible. Vérifiez votre réseau et réessayez.',
};

export function errorMessage(error: unknown) {
  return errorMessages[error instanceof ApiError ? error.code : 'serverError'];
}
