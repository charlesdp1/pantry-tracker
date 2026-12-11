import type { D1Migration } from 'cloudflare:test';
import type { Bindings } from './bindings';

declare global {
  namespace Cloudflare {
    interface Env extends Bindings {
      TEST_MIGRATIONS: Array<D1Migration>;
    }
  }
}
