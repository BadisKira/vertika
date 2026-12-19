// Secrets du Worker : absents de wrangler.jsonc, donc ignorés par `wrangler types`
// quand .dev.vars n'existe pas (en CI par exemple). Déclarés ici pour le typage.
declare namespace Cloudflare {
  interface Env {
    SUPABASE_ANON_KEY: string;
    SUPABASE_SERVICE_ROLE_KEY: string;
    S3_ACCESS_KEY_ID: string;
    S3_SECRET_ACCESS_KEY: string;
    STRIPE_SECRET_KEY: string;
    STRIPE_WEBHOOK_SECRET: string;
    STRIPE_PRICE_STARTER: string;
    STRIPE_PRICE_PRO: string;
    STRIPE_PRICE_BUSINESS: string;
    MODAL_DISPATCH_TOKEN: string;
    POSTHOG_KEY: string;
  }
}
