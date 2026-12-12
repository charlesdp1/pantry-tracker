export type Bindings = {
  DB: D1Database;
  PHOTOS: R2Bucket;
  ASSETS: Fetcher;
  // JSON Web Key of the VAPID key pair; the public half is derived from it.
  VAPID_PRIVATE_KEY: string;
  ACCESS_DISABLED?: string;
  ACCESS_TEAM_DOMAIN?: string;
  ACCESS_AUD?: string;
};
export type AppEnv = { Bindings: Bindings };
