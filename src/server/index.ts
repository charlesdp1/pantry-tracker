import { Hono } from 'hono';
import { photoContentTypes } from '../shared/schemas/items';
import { requireAccess } from './access';
import { sendExpirationReminders } from './application/expiration-reminder';
import type { AppEnv, Bindings } from './bindings';
import { fail, mediaType } from './http';
import { itemRoutes } from './routes/items';
import { reminderRoutes } from './routes/reminders';

export const app = new Hono<AppEnv>();

const bodyTypes = new Set(['application/json', ...photoContentTypes]);

app.use('/api/*', requireAccess);
app.use('/api/*', async (c, next) => {
  c.header('Cache-Control', 'no-store');
  c.header('X-Content-Type-Options', 'nosniff');
  // Open tabs compare it with their own build to offer a reload after a deploy.
  if (__APP_VERSION__) {
    c.header('X-App-Version', __APP_VERSION__);
  }
  if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method)) {
    const origin = c.req.header('Origin');
    if (
      (origin && origin !== new URL(c.req.url).origin) ||
      c.req.header('Sec-Fetch-Site') === 'cross-site'
    ) {
      return fail(c, 'forbidden', 403);
    }
    // DELETE has no body and is preflighted cross-origin anyway.
    if (c.req.method !== 'DELETE' && !bodyTypes.has(mediaType(c))) {
      return fail(c, 'invalidRequest', 415);
    }
  }
  await next();
});

app.route('/api', itemRoutes);
app.route('/api', reminderRoutes);
app.all('/api/*', (c) => fail(c, 'notFound', 404));
app.get('*', (c) => c.env.ASSETS.fetch(c.req.raw));
app.onError((_error, c) => fail(c, 'serverError', 500));

export default {
  fetch: app.fetch,
  scheduled: (controller, env, ctx) => {
    ctx.waitUntil(sendExpirationReminders(env, new Date(controller.scheduledTime)));
  },
} satisfies ExportedHandler<Bindings>;
