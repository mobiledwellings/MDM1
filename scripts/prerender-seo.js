/**
 * Prerender SEO Meta Tags
 * 
 * Creates a separate HTML file for each route with the correct
 * <title>, meta description, OG tags, canonical URL, and structured data
 * pre-baked into the HTML. This way Google's crawler sees the right
 * SEO content immediately without waiting for JavaScript to execute.
 * 
 * Zero external dependencies — just Node.js built-ins.
 * 
 * Run after build: node scripts/prerender-seo.js
 */

const fs = require('fs');
const path = require('path');

const BUILD_DIR = path.resolve(__dirname, '../build');
const SITE_URL = 'https://mobiledwellings.media';

// ---------------------------------------------------------------------------
// Signature Solar coupon page: schema baked from the shared content module
//
// The coupon page's structured data is generated, not hand-written — it derives
// from the live coupon code, the verification date, the FAQ list, and the build
// photos/videos, all of which change. Hand-copying that JSON into this file
// would guarantee drift the next time the code rotates (roughly every 60 days).
//
// So both consumers read one module: the page component renders from it, and
// this script bakes the schema from it. See src/data/signature-solar-content.mjs.
// ---------------------------------------------------------------------------

/** Read the human + ISO verification dates out of the TS source of truth. */
function readCouponVerification() {
  const file = path.resolve(__dirname, '../src/data/coupon-verification.ts');
  const src = fs.readFileSync(file, 'utf-8');
  const pretty = src.match(/SIGNATURE_SOLAR_LAST_VERIFIED = "([^"]+)"/);
  const iso = src.match(/SIGNATURE_SOLAR_LAST_VERIFIED_DATE = "([^"]+)"/);
  if (!pretty || !iso) {
    throw new Error(
      'Could not read SIGNATURE_SOLAR_LAST_VERIFIED / _DATE from ' + file +
      '\n  Were they renamed? Update readCouponVerification() to match.'
    );
  }
  return { lastVerified: pretty[1], lastVerifiedDate: iso[1] };
}

/**
 * Serialize a schema object into a <script> tag.
 * Escapes < so a literal </script> inside any string can't close the tag early.
 */
function schemaScript(schema) {
  const json = JSON.stringify(schema, null, 2).replace(/</g, '\\u003c');
  return '\n    <script type="application/ld+json">\n' + json + '\n    </script>';
}

// ---------------------------------------------------------------------------
// Page-specific SEO data
// Keep this in sync with the <SEO> components in your React pages.
// When you update a page's SEO component, update the matching entry here.
// ---------------------------------------------------------------------------
const pages = [
  // Homepage — already has the correct meta from index.html, skip it
  {
    route: '/rigs-for-sale',
    title: 'Skoolies For Sale | Converted Buses, Vans & Tiny Homes | Mobile Dwellings',
    description: 'Browse skoolies, converted school buses, camper vans, and tiny homes for sale. Find your perfect mobile dwelling from verified sellers. New listings added weekly.',
    keywords: 'skoolies for sale, school bus conversion for sale, converted bus for sale, skoolie marketplace, buy skoolie, camper van for sale, van conversion for sale, tiny home on wheels, mobile home for sale, RV for sale, bus conversion, skoolie bus, finished skoolie for sale',
    noscript: 'Browse converted school buses, skoolies, camper vans, overland rigs, and tiny homes for sale on Mobile Dwellings, the skoolie marketplace.',
  },
  {
    route: '/sell-your-rig',
    title: 'Sell Your Rig | List Your Skoolie, Van, or Tiny Home | Mobile Dwellings',
    description: 'Reach thousands of buyers in the mobile dwelling community. List your school bus conversion, camper van, or tiny home on Mobile Dwellings today.',
    keywords: 'sell skoolie, sell bus conversion, sell camper van, list skoolie for sale, sell tiny home, skoolie marketplace seller',
    noscript: 'Sell your skoolie, bus conversion, camper van, or tiny home to thousands of active buyers on Mobile Dwellings.',
  },
  {
    route: '/deals',
    title: 'Signature Solar Coupon Code {{COUPON_CODE}} – Best Gear for Skoolies & Overland Rigs | Mobile Dwellings',
    // Description is set in main() so the verification date stays current and
    // the wording tracks the shared 'sitewide' framing. The previous static
    // string still carried the category enumeration replaced everywhere else.
    description: '',
    keywords: 'Signature Solar coupon code, Signature Solar discount code, Signature Solar promo code, EG4 coupon code, Signature Solar deals, best inverter for skoolie, best lithium battery for bus conversion, skoolie solar panels, best mini split for skoolie, overland rig solar setup',
    noscript: 'Signature Solar coupon code {{COUPON_CODE}}. Save on EG4 inverters, lithium batteries, solar panels, and more. Tested gear for skoolies, bus conversions, and overland rigs.',
    // FAQPage schema and the coupon block are both baked in below, from
    // src/data/deals-content.mjs and the SSR bundle. The runtime
    // dangerouslySetInnerHTML injection that used to live in DealsPage.tsx was
    // removed — keeping both would put two FAQPage entries on one URL, which
    // Google flags as a critical error.
  },
  {
    route: '/skoolie-support',
    title: 'Skoolie Support | Bus Conversion Help & Build Consulting | Mobile Dwellings',
    description: 'Need help with your skoolie build? Get one-on-one consulting from professional and amateur bus conversion builders. Expert advice on electrical, plumbing, layout planning, and mechanical issues.',
    keywords: 'skoolie help, bus conversion help, skoolie builder, school bus conversion advice, skoolie electrical, skoolie plumbing, skoolie layout, bus conversion consulting, DIY skoolie, skoolie build guide',
    noscript: 'Skoolie Support: get one-on-one consulting from professional bus conversion builders. Expert advice on electrical, plumbing, layout, and mechanical issues for your skoolie build.',
    extraStructuredData: `
    <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@type": "Service",
      "name": "Skoolie Support - Bus Conversion Consulting",
      "description": "Get expert help with your school bus conversion. One-on-one consultations for skoolie electrical systems, layout planning, plumbing, and mechanical issues.",
      "url": "https://mobiledwellings.media/skoolie-support",
      "provider": { "@type": "Organization", "name": "Mobile Dwellings" },
      "serviceType": "Bus Conversion Consulting",
      "areaServed": "US"
    }
    </script>`,
  },
  {
    // Title, description, noscript, body and schema are all set in main() from
    // src/data/black-friday-content.mjs, so the year and code stay current.
    route: '/signature-solar-black-friday',
    image: 'https://mobiledwellings.media/og-signature-solar.png',
    title: '',
    description: '',
    keywords: 'signature solar black friday, signature solar black friday sale, signature solar cyber monday, EG4 black friday, signature solar coupon code, {{COUPON_CODE}}',
    noscript: '',
  },
  {
    // Title, description, noscript, body and schema are all set in main() from
    // src/data/wattcycle-black-friday-content.mjs.
    route: '/wattcycle-black-friday',
    image: 'https://mobiledwellings.media/wattcycle-12v-314ah-battery.jpg',
    title: '',
    description: '',
    keywords: 'wattcycle black friday, wattcycle black friday sale, wattcycle cyber monday, wattcycle coupon code, wattcycle discount code, DWELLINGS, lifepo4 battery black friday',
    noscript: '',
  },
  {
    route: '/signature-solar-coupon',
    image: 'https://mobiledwellings.media/og-signature-solar.png',
    title: 'Signature Solar Coupon Code 2026 – {{COUPON_CODE}} Gets $50 Off | Mobile Dwellings',
    description: 'The current Signature Solar coupon code is {{COUPON_CODE}}. It takes $50 off at signaturesolar.com and works on its own at checkout. Verified every few days by Justin Smith of Mobile Dwellings, who runs EG4 gear in a 40-foot skoolie.',
    keywords: 'signature solar coupon code, signature solar coupon code 2026, signature solar discount code, {{COUPON_CODE}}, signature solar promo code, EG4 coupon code, signature solar off grid discount, skoolie solar discount, van life solar coupon, mobile dwellings coupon, EG4 battery discount, signature solar deals',
    noscript: 'Mobile Dwellings exclusive Signature Solar coupon code {{COUPON_CODE}}: $50 off at signaturesolar.com. Checked every few days. Works on EG4 batteries, inverters, solar panels, and more.',
    // The full schema graph (WebPage, Person, Organization, Offer, FAQPage,
    // VideoObject(s), ImageObject(s)) is injected at runtime by
    // SignatureSolarCouponPage.tsx via react-helmet-async. Don't duplicate
    // any of those entities here — Google flags duplicate FAQPage / Offer
    // entries on the same URL as a critical structured-data issue.
  },
  {
    route: '/stories',
    title: 'Stories | Skoolie and Van Conversion Tours | Mobile Dwellings',
    description: 'Long-form tours of converted school buses, vans and overland rigs: how they were built, what they cost, and what their owners would do differently.',
    keywords: 'skoolie tour, bus conversion tour, school bus conversion story, van conversion tour, skoolie build cost, mobile dwellings stories',
    noscript: 'Long-form tours of converted school buses, vans and overland rigs on Mobile Dwellings: the builds, the costs, and the people living in them.',
  },
  {
    route: '/partners',
    title: 'Our Partners: Brands We Trust | Mobile Dwellings',
    description: 'The brands Mobile Dwellings partners with for skoolie, van, and overland builds: Signature Solar, onX Offroad, and WattCycle. Most offer an exclusive discount.',
    keywords: 'mobile dwellings partners, skoolie gear, van life brands, overland gear, signature solar, onx offroad, wattcycle, skoolie discount codes, off grid gear deals',
    noscript: 'Mobile Dwellings partners: the brands we trust for skoolie, van, and overland builds, most with an exclusive discount code.',
  },
  {
    route: '/partners/onx-offroad',
    title: 'onX Offroad Discount Code JUICEBOX – 20% Off | Mobile Dwellings',
    description: 'Save 20% on onX Offroad with code JUICEBOX. The GPS trail and route-planning app we use for off-road navigation, dispersed camping, and offline maps.',
    keywords: 'onx offroad, onx offroad discount, onx offroad coupon code, offline trail maps, overland gps app, route planning app, boondocking app, public land map, dispersed camping app, van life navigation, onx offroad review',
    noscript: 'onX Offroad: trail maps, route planning, and offline GPS for overlanding and boondocking, with public land and dispersed-camping layers. A Mobile Dwellings partner with an exclusive discount.',
    image: 'https://mobiledwellings.media/onx-mexican-hat-hero.jpg',
    // Full schema graph baked into the static HTML so non-JS crawlers (incl. AI
    // bots) and Google's first pass see it. The runtime react-helmet injection
    // in PartnerPage.tsx was removed to avoid duplicate FAQPage/Offer entries.
    extraStructuredData: `
    <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebPage",
          "@id": "https://mobiledwellings.media/partners/onx-offroad#webpage",
          "url": "https://mobiledwellings.media/partners/onx-offroad",
          "name": "onX Offroad Discount Code JUICEBOX – 20% Off",
          "description": "Save 20% on onX Offroad with code JUICEBOX. The GPS trail and route-planning app we use for off-road navigation, dispersed camping, and offline maps.",
          "publisher": { "@id": "https://mobiledwellings.media/#organization" }
        },
        {
          "@type": "Organization",
          "@id": "https://mobiledwellings.media/#organization",
          "name": "Mobile Dwellings",
          "url": "https://mobiledwellings.media",
          "logo": "https://mobiledwellings.media/logo.png"
        },
        {
          "@type": "Brand",
          "name": "onX Offroad",
          "description": "Trail maps, route planning & offline GPS for off road adventures."
        },
        {
          "@type": "Offer",
          "name": "onX Offroad discount: code JUICEBOX",
          "description": "20% off any onX Offroad membership, Premium or Elite.",
          "url": "https://www.onxmaps.com/purchase/offroad/membership?promo=juicebox&utm_source=or_ic_partnerships&utm_medium=ambassador&utm_campaign=mobiledwellings",
          "seller": { "@type": "Organization", "name": "onX Offroad" }
        },
        {
          "@type": "FAQPage",
          "@id": "https://mobiledwellings.media/partners/onx-offroad#faq",
          "mainEntity": [
            {
              "@type": "Question",
              "name": "Is there an onX Offroad coupon code?",
              "acceptedAnswer": { "@type": "Answer", "text": "Yes. Use code JUICEBOX at checkout for 20% off an onX Offroad membership. When the checkout survey asks how you heard about onX, please reference Mobile Dwellings so we get the credit. We update this page whenever the offer changes." }
            },
            {
              "@type": "Question",
              "name": "What's the difference between onX Offroad Premium and Elite?",
              "acceptedAnswer": { "@type": "Answer", "text": "Premium covers trail maps, difficulty ratings, offline maps, route planning, and dispersed camping: everything most boondockers need. Elite adds private property boundaries, landowner info, and partner discounts. Your JUICEBOX code takes 20% off either tier; check onX for current pricing." }
            },
            {
              "@type": "Question",
              "name": "Is onX Offroad worth it for Bus Conversions and Skoolies?",
              "acceptedAnswer": { "@type": "Answer", "text": "For just $28 per year with our 20% discount it's absolutely worth it to have a navigation app that will help you find off road adventures and to provide route planning and navigation outside of cell service." }
            }
          ]
        },
        {
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://mobiledwellings.media" },
            { "@type": "ListItem", "position": 2, "name": "Partners", "item": "https://mobiledwellings.media/partners" },
            { "@type": "ListItem", "position": 3, "name": "onX Offroad", "item": "https://mobiledwellings.media/partners/onx-offroad" }
          ]
        }
      ]
    }
    </script>`,
  },
  {
    route: '/partners/wattcycle',
    title: 'WattCycle Coupon Code DWELLINGS – 8% Off (Tested November 2026) | Mobile Dwellings',
    description: 'WattCycle coupon code DWELLINGS takes 8% off sitewide, sale prices included, with no minimum. We tested five WattCycle codes at checkout and none beat 8%.',
    keywords: 'wattcycle, wattcycle coupon code, wattcycle discount code, DWELLINGS, wattcycle promo code, wattcycle review, lifepo4 battery for skoolie, budget lithium battery van, cheap lifepo4 battery, 12v 314ah lifepo4, wattcycle 48v server rack, wattcycle vs eg4, best budget skoolie battery',
    noscript: 'The WattCycle coupon code is DWELLINGS: 8% off sitewide at wattcycle.com, sale prices included, no minimum order. WattCycle takes one code per order; we tested five of the most-listed WattCycle codes at checkout on November 27, 2026 and none beat 8%.',
    image: 'https://mobiledwellings.media/wattcycle-12v-314ah-battery.jpg',
    // Full schema graph baked into the static HTML so non-JS crawlers (incl. AI
    // bots) and Google's first pass see it, matching the onX entry above.
    extraStructuredData: `
    <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebPage",
          "@id": "https://mobiledwellings.media/partners/wattcycle#webpage",
          "url": "https://mobiledwellings.media/partners/wattcycle",
          "name": "WattCycle Coupon Code DWELLINGS – 8% Off (Tested November 2026)",
          "description": "WattCycle coupon code DWELLINGS takes 8% off sitewide, sale prices included, with no minimum. We tested five WattCycle codes at checkout and none beat 8%.",
          "dateModified": "2026-11-27",
          "publisher": { "@id": "https://mobiledwellings.media/#organization" }
        },
        {
          "@type": "Organization",
          "@id": "https://mobiledwellings.media/#organization",
          "name": "Mobile Dwellings",
          "url": "https://mobiledwellings.media",
          "logo": "https://mobiledwellings.media/logo.png"
        },
        {
          "@type": "Brand",
          "name": "WattCycle",
          "description": "Affordable Lithium Batteries for Skoolies, Vans & RVs."
        },
        {
          "@type": "Offer",
          "name": "WattCycle discount: code DWELLINGS",
          "description": "Coupon code DWELLINGS: 8% off sitewide at wattcycle.com, including sale prices. No minimum order. One code per order.",
          "url": "https://www.wattcycle.com/?ref=mobiledwellings",
          "availabilityStarts": "2026-11-19",
          "seller": { "@type": "Organization", "name": "WattCycle" }
        },
        {
          "@type": "FAQPage",
          "@id": "https://mobiledwellings.media/partners/wattcycle#faq",
          "mainEntity": [
            {
              "@type": "Question",
              "name": "What is the WattCycle coupon code?",
              "acceptedAnswer": { "@type": "Answer", "text": "DWELLINGS. It takes 8% off sitewide at wattcycle.com with no minimum order, and it works on sale prices. We last confirmed it at checkout on November 27, 2026, when it took $47.99 off a $599.99 battery. On a bigger order in August it took $87.12 off a $1,088.98 cart." }
            },
            {
              "@type": "Question",
              "name": "Can you stack WattCycle coupon codes?",
              "acceptedAnswer": { "@type": "Answer", "text": "No. WattCycle's checkout takes one discount code per order. When we entered DWELLINGS after WattCycle's Black Friday code WTBF2026, checkout removed WTBF2026 and applied DWELLINGS, and both took the same 8%. A code does stack on top of sale prices, though." }
            },
            {
              "@type": "Question",
              "name": "Is there a WattCycle coupon code better than 8%?",
              "acceptedAnswer": { "@type": "Answer", "text": "Not one we could find. On November 27, 2026 we tested DWELLINGS, WTBF2026, RVLife8, AVERAGEJOE and BLOGEXTRA on the same cart, and 8% was the most any of them took off. WattCycle's newsletter signup offer is 5% off a first order." }
            },
            {
              "@type": "Question",
              "name": "Does the DWELLINGS code work on WattCycle sale items?",
              "acceptedAnswer": { "@type": "Answer", "text": "Yes. The 8% comes off the sale price. We tested it on four Black Friday sale batteries on November 24, 2026, and again on November 27." }
            },
            {
              "@type": "Question",
              "name": "Who is Mobile Dwellings?",
              "acceptedAnswer": { "@type": "Answer", "text": "Mobile Dwellings is a documentary video series about skoolies, van builds and other homes on wheels, made by Justin Smith. WattCycle is a partner, so we earn a commission when you use DWELLINGS, at no extra cost to you. Justin tested WattCycle's 12V 314Ah Mini himself." }
            },
            {
              "@type": "Question",
              "name": "Are WattCycle batteries good for a Skoolie or van build?",
              "acceptedAnswer": { "@type": "Answer", "text": "They're a popular budget LiFePO4 option. The built-in bluetooth, low temperature protection, and compact cases make them a practical choice when you need a lot of storage without paying a premium price." }
            },
            {
              "@type": "Question",
              "name": "Do WattCycle batteries work in cold weather?",
              "acceptedAnswer": { "@type": "Answer", "text": "Standard LiFePO4 batteries shouldn't be charged below freezing, but WattCycle's self-heating models add a low-temperature heating element so they can charge in cold conditions making them well-suited to four-season builds while still being affordable." }
            }
          ]
        },
        {
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://mobiledwellings.media" },
            { "@type": "ListItem", "position": 2, "name": "Partners", "item": "https://mobiledwellings.media/partners" },
            { "@type": "ListItem", "position": 3, "name": "WattCycle", "item": "https://mobiledwellings.media/partners/wattcycle" }
          ]
        }
      ]
    }
    </script>`,
  },
  {
    route: '/about',
    title: 'About | Skoolie & Van Life Documentary Series | Mobile Dwellings',
    description: 'Mobile Dwellings is a documentary video series featuring converted school buses, overland rigs, van conversions, tiny homes, and liveaboard sailboats. Meet the people behind the builds.',
    keywords: 'mobile dwellings, skoolie documentary, van life videos, bus conversion tours, overland rig tours, tiny home videos, alternative living, mobile living stories',
    noscript: 'Mobile Dwellings is a documentary video series exploring alternative ways of living through skoolies, bus conversions, overland rigs, van conversions, tiny homes, and liveaboard sailboats.',
  },
];

// ---------------------------------------------------------------------------
// Build
// ---------------------------------------------------------------------------
function prerender() {
  const template = fs.readFileSync(path.join(BUILD_DIR, 'index.html'), 'utf-8');
  let count = 0;

  for (const page of pages) {
    let html = template;
    const fullUrl = `${SITE_URL}${page.route}`;

    // Replace <title>
    html = html.replace(
      /<title>.*?<\/title>/,
      `<title>${page.title}</title>`
    );

    // Replace meta name="title"
    html = html.replace(
      /<meta name="title" content=".*?" \/>/,
      `<meta name="title" content="${page.title}" />`
    );

    // Replace meta description
    html = html.replace(
      /<meta name="description" content=".*?" \/>/,
      `<meta name="description" content="${page.description}" />`
    );

    // Replace meta keywords (inject if missing)
    if (html.includes('<meta name="keywords"')) {
      html = html.replace(
        /<meta name="keywords" content=".*?" \/>/,
        `<meta name="keywords" content="${page.keywords}" />`
      );
    } else {
      html = html.replace(
        /<meta name="description"/,
        `<meta name="keywords" content="${page.keywords}" />\n    <meta name="description"`
      );
    }

    // Replace OG tags
    html = html.replace(
      /<meta property="og:url" content=".*?" \/>/,
      `<meta property="og:url" content="${fullUrl}" />`
    );
    html = html.replace(
      /<meta property="og:title" content=".*?" \/>/,
      `<meta property="og:title" content="${page.title}" />`
    );
    html = html.replace(
      /<meta property="og:description" content=".*?" \/>/,
      `<meta property="og:description" content="${page.description}" />`
    );

    // Replace Twitter tags
    html = html.replace(
      /<meta property="twitter:url" content=".*?" \/>/,
      `<meta property="twitter:url" content="${fullUrl}" />`
    );
    html = html.replace(
      /<meta property="twitter:title" content=".*?" \/>/,
      `<meta property="twitter:title" content="${page.title}" />`
    );
    html = html.replace(
      /<meta property="twitter:description" content=".*?" \/>/,
      `<meta property="twitter:description" content="${page.description}" />`
    );

    // Replace OG / Twitter image (only when the page specifies its own)
    if (page.image) {
      html = html.replace(
        /<meta property="og:image" content=".*?" \/>/,
        `<meta property="og:image" content="${page.image}" />`
      );
      html = html.replace(
        /<meta property="twitter:image" content=".*?" \/>/,
        `<meta property="twitter:image" content="${page.image}" />`
      );
    }

    // Replace canonical URL
    html = html.replace(
      /<link rel="canonical" href=".*?" \/>/,
      `<link rel="canonical" href="${fullUrl}" />`
    );

    // Inject page-specific structured data before </head>
    if (page.extraStructuredData) {
      html = html.replace('</head>', `${page.extraStructuredData}\n  </head>`);
    }

    // Bake the page's rendered content into #root.
    //
    // The client mounts with createRoot().render(), which replaces #root
    // wholesale, so this is not hydration — it's the same markup React would
    // produce, sitting in the served bytes for crawlers that never run JS.
    // A replacer function (not a string) is required: the copy contains $50,
    // and $ followed by a digit is a capture-group reference in a string
    // replacement, which would silently corrupt the output.
    if (page.bodyHtml) {
      html = html.replace(
        /<div id="root"><\/div>/,
        () => `<div id="root">${page.bodyHtml}</div>`
      );
    }

    // Replace noscript content
    if (page.noscript) {
      html = html.replace(
        /<noscript>.*?<\/noscript>/,
        `<noscript>${page.noscript}</noscript>`
      );
    }

    // Write to build/[route].html (a flat file, NOT [route]/index.html).
    // Cloudflare Pages serves a flat file at its exact extensionless path
    // (e.g. /partners/onx-offroad) with a 200 and no trailing-slash redirect,
    // so the served URL matches our canonical exactly. The directory form
    // (route/index.html) makes Cloudflare 308-redirect /route -> /route/,
    // which — combined with a no-slash canonical — causes Google to report a
    // "Redirect error" and refuse to index.
    const outPath = path.join(BUILD_DIR, `${page.route}.html`);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, html, 'utf-8');

    count++;
    console.log(`   ✅ ${page.route} → build${page.route}.html`);
  }

  console.log(`\n   📄 Prerendered ${count} pages with unique SEO meta tags`);
}

async function main() {
  // Bake the coupon page's schema graph into its static HTML. Previously this
  // graph only existed after react-helmet-async injected it at runtime, so the
  // served bytes carried none of it — invisible to every crawler that doesn't
  // execute JavaScript.
  const content = await import('../src/data/signature-solar-content.mjs');

  // Static strings in pages[] carry {{COUPON_CODE}} rather than a literal code,
  // so a rotation is one edit to COUPON_CODE. When MD50OFF rotated to GET50MD
  // this file held six hardcoded copies, and the deals <title> wasn't covered
  // by any of the dynamic overrides below — it would have kept advertising a
  // dead code in every search result.
  for (const page of pages) {
    for (const [k, v] of Object.entries(page)) {
      if (typeof v === 'string') page[k] = v.split('{{COUPON_CODE}}').join(content.COUPON_CODE);
    }
  }
  const schema = content.buildSignatureSolarSchema(readCouponVerification());
  const couponPage = pages.find((p) => p.route === '/signature-solar-coupon');
  if (!couponPage) {
    throw new Error('No /signature-solar-coupon entry in pages[] — cannot bake its schema.');
  }
  couponPage.extraStructuredData = schemaScript(schema);

  // Title carries the month the code was last verified, derived from the same
  // stamp as everything else on the page — so it can never claim a freshness
  // that isn't real, and never goes stale the way a hardcoded "September 2026"
  // would on October 1.
  const verification = readCouponVerification();
  const monthLabel = content.verifiedMonthLabel(verification.lastVerifiedDate);
  couponPage.title = `${content.pageTitle(verification.lastVerifiedDate)} | Mobile Dwellings`;

  // Description and noscript come from the same shared helper as the on-page
  // copy and the Article schema, so every surface says one thing.
  //
  // The old description ran 225 characters and was truncated at ~155 in the
  // SERP, cutting the author credibility line entirely. The old noscript was
  // written when this page had no prerendered body — it was the first text a
  // crawler read and still described the code as working on "EG4 batteries,
  // inverters, solar panels", the category enumeration replaced by "sitewide"
  // everywhere else.
  couponPage.description = content.pageDescription(verification.lastVerified);
  couponPage.noscript = couponPage.description;

  // Render the page's real React component to HTML so the served bytes carry
  // the actual copy — headings, the coupon code, the FAQ answers. Built by
  // `vite build --config vite.ssr.config.ts` immediately before this script.
  const ssr = await import('../.ssr-build/entry-ssr.mjs');
  couponPage.bodyHtml = ssr.renderSignatureSolarMain();
  console.log(`   🧩 Rendered coupon page content: ${couponPage.bodyHtml.length.toLocaleString()} bytes`);

  // /signature-solar-black-friday — its own page so it can target "signature
  // solar black friday" without competing with the coupon page.
  const bf = await import('../src/data/black-friday-content.mjs');
  const bfPage = pages.find((p) => p.route === bf.BF_PATH);
  if (!bfPage) {
    throw new Error('No ' + bf.BF_PATH + ' entry in pages[] — cannot bake it.');
  }
  bfPage.title = `${bf.bfTitle()} | Mobile Dwellings`;
  bfPage.description = bf.bfDescription();
  bfPage.noscript = bf.bfAnswer();
  bfPage.extraStructuredData = schemaScript(
    bf.buildBlackFridaySchema({ lastVerified: verification.lastVerified })
  );
  bfPage.bodyHtml = ssr.renderBlackFridayMain();
  console.log(`   🧩 Rendered Black Friday page:    ${bfPage.bodyHtml.length.toLocaleString()} bytes`);

  // /wattcycle-black-friday: same pattern, targets "wattcycle black friday".
  const wcbf = await import('../src/data/wattcycle-black-friday-content.mjs');
  const wcbfPage = pages.find((p) => p.route === wcbf.WC_BF_PATH);
  if (!wcbfPage) {
    throw new Error('No ' + wcbf.WC_BF_PATH + ' entry in pages[], cannot bake it.');
  }
  wcbfPage.title =
    `WattCycle Black Friday ${wcbf.WC_BLACK_FRIDAY.year} – ${wcbf.WC_COUPON_CODE} Stacks 8% Off Sale Prices | Mobile Dwellings`;
  wcbfPage.description = wcbf.wcBfDescription();
  wcbfPage.noscript = wcbf.wcBfAnswer();
  wcbfPage.extraStructuredData = schemaScript(wcbf.buildWattCycleBlackFridaySchema());
  wcbfPage.bodyHtml = ssr.renderWattCycleBlackFridayMain();
  console.log(`   🧩 Rendered WattCycle BF page:    ${wcbfPage.bodyHtml.length.toLocaleString()} bytes`);

  // /deals is the site's highest-impression page for "signature solar coupon
  // code" (941 impressions, position 7.2) and served nothing but an empty shell
  // to any crawler that doesn't run JavaScript. Bake its coupon block and FAQ
  // schema the same way.
  //
  // Only the coupon block, not the whole page — the product catalog loads
  // asynchronously from DealsContext, so there's nothing to render at build
  // time. It carries no coupon code, so nothing important is missing.
  const dealsContent = await import('../src/data/deals-content.mjs');
  const dealsPage = pages.find((p) => p.route === '/deals');
  if (!dealsPage) {
    throw new Error('No /deals entry in pages[] — cannot bake its coupon block.');
  }
  dealsPage.extraStructuredData = schemaScript(dealsContent.buildDealsFaqSchema());
  dealsPage.bodyHtml = ssr.renderDealsCouponHero();
  dealsPage.description = content.CODE_ACTIVE
    ? `Signature Solar coupon code ${content.COUPON_CODE}: $50 off sitewide, verified ` +
      `${verification.lastVerified}. Plus the gear we run in real skoolie and overland builds.`
    : `Our Signature Solar code ${content.COUPON_CODE} has expired, and we'll post a new one here. ` +
      `Until then, the gear we run in real skoolie and overland builds.`;
  if (!content.CODE_ACTIVE) {
    dealsPage.title =
      `Signature Solar Coupon Code ${content.COUPON_CODE} Expired – Best Gear for Skoolies & Overland Rigs | Mobile Dwellings`;
  }
  dealsPage.noscript = dealsPage.description;
  console.log(`   🧩 Rendered deals coupon block:   ${dealsPage.bodyHtml.length.toLocaleString()} bytes`);

  // One prerendered page per story, generated from the shared content module
  // rather than hand-listed here — a new story in stories-content.mjs gets its
  // static HTML automatically, with the article's real copy baked into #root.
  //
  // Same reasoning as /deals above: without this, a 1,000-word article would
  // serve crawlers an empty <div id="root"></div> and nothing else.
  const stories = await import('../src/data/stories-content.mjs');
  const storiesIndex = pages.find((p) => p.route === '/stories');
  if (!storiesIndex) {
    throw new Error('No /stories entry in pages[] — cannot bake the index.');
  }
  storiesIndex.extraStructuredData = schemaScript(stories.buildStoriesIndexSchema());
  storiesIndex.bodyHtml = stories.renderStoriesIndexHtml();

  for (const story of stories.STORIES) {
    pages.push({
      route: `/stories/${story.slug}`,
      title: `${story.title} | Mobile Dwellings`,
      description: story.dek,
      keywords: story.keywords,
      noscript: story.dek,
      image: `${SITE_URL}${story.hero}`,
      extraStructuredData: schemaScript(stories.buildStorySchema(story)),
      bodyHtml: stories.renderStoryHtml(story),
    });
  }
  console.log(`   🧩 Rendered ${stories.STORIES.length} story page(s) + index`);

  // Partner pages: same fix as the coupon page and /deals above. Each one
  // carries roughly 1,100 words that only existed after React ran, so the
  // served HTML was an empty shell — invisible to crawlers that don't execute
  // JavaScript, which includes most AI crawlers.
  for (const page of pages.filter((p) => p.route.startsWith('/partners/'))) {
    const slug = page.route.split('/').pop();
    const html = ssr.renderPartnerMain(slug);
    if (!html) {
      throw new Error(`renderPartnerMain("${slug}") returned nothing — is the slug still in src/data/partners.tsx?`);
    }
    page.bodyHtml = html;

    // Title, description and keywords come from src/data/partners.tsx, the same
    // place the runtime <SEO> component reads them, so the static HTML and the
    // rendered page can never disagree about what the URL is for.
    const seo = ssr.partnerSeo(slug);
    if (seo) {
      page.title = `${seo.title} | Mobile Dwellings`;
      page.description = seo.description;
      page.keywords = seo.keywords;
      if (seo.ogImage) page.image = seo.ogImage;
    }
    console.log(`   🧩 Rendered partner page ${slug}: ${html.length.toLocaleString()} bytes`);
  }

  console.log('🔍 Prerendering SEO meta tags...');
  prerender();
}

main().catch((err) => {
  console.error('✗ Prerender failed:', err.message);
  process.exit(1);
});
