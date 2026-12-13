/**
 * The header block at the top of /deals.
 *
 * It used to hold the Signature Solar code: a search-intent H1, the coupon
 * ticket, and an at-a-glance facts list. All three were removed on 2026-12-11
 * after GET50MD expired, and the gear shop heading became the page's H1. The
 * old version is in git history (before that date) if a code comes back.
 *
 * It's still a separate component because scripts/prerender-seo.js renders it
 * to a string at build time (via renderDealsCouponHero in entry-ssr.tsx) and
 * bakes it into build/deals.html. Keep it free of router hooks, context and
 * async data so that keeps working.
 */
export function DealsCouponHero() {
  return (
    <>
      <h1 className="text-center mb-4 dark:text-white text-3xl md:text-4xl font-bold text-neutral-800">
        The Mobile Dwellings Gear Shop
      </h1>
      <p className="text-center text-neutral-600 dark:text-neutral-400 max-w-2xl mx-auto mb-4">
        Inverters, batteries, solar panels, water heaters and more, tested in real skoolie and overland builds.
      </p>
      <p className="text-center text-sm text-neutral-500 dark:text-neutral-500 max-w-2xl mx-auto mb-8">
        Affiliate links support the channel at no extra cost to you. Updated regularly with new deals.
      </p>
    </>
  );
}
