import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { MiddlewareHandler } from 'hono';
import type { AppEnv } from './bindings';
import { fail } from './http';

// Access already blocks unauthenticated requests at the edge; this check refuses any request
// that reached the Worker some other way. Fails closed when the Access settings are missing.
let jwks: { teamDomain: string; keys: ReturnType<typeof createRemoteJWKSet> } | undefined;

export const requireAccess: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (c.env.ACCESS_DISABLED === 'true') {
    return next();
  }
  const teamDomain = c.env.ACCESS_TEAM_DOMAIN;
  const audience = c.env.ACCESS_AUD;
  if (!teamDomain || !audience) {
    return fail(c, 'serverError', 500);
  }
  const token = c.req.header('Cf-Access-Jwt-Assertion');
  if (!token) {
    return fail(c, 'unauthorized', 401);
  }
  if (jwks?.teamDomain !== teamDomain) {
    jwks = {
      teamDomain,
      keys: createRemoteJWKSet(new URL('/cdn-cgi/access/certs', teamDomain)),
    };
  }
  try {
    await jwtVerify(token, jwks.keys, { issuer: teamDomain, audience });
  } catch {
    return fail(c, 'unauthorized', 401);
  }
  return next();
};
