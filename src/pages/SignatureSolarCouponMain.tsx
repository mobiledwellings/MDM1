import { useState, useEffect } from "react";
import {
  SIGNATURE_SOLAR_LAST_VERIFIED,
  SIGNATURE_SOLAR_LAST_VERIFIED_DATE,
} from "../data/coupon-verification";
// Copy, gear list, build shots, and FAQ text all live in the shared content
// module. scripts/prerender-seo.js imports the same module at build time to
// bake this page's schema.org graph into the static HTML, so the words a
// crawler reads and the words a browser renders can never drift apart.
//
// That graph used to be injected here at runtime via react-helmet-async, which
// meant the served bytes contained none of it — Googlebot only saw it on its
// deferred render pass, and AI crawlers (GPTBot, ClaudeBot, PerplexityBot,
// OAI-SearchBot), which don't execute JavaScript, never saw it at all.
import {
  COUPON_CODE,
  AFFILIATE_URL,
  AUTHOR,
  FEATURED_VIDEO,
  BUILD_SHOTS,
  GEAR_ITEMS as GEAR_CONTENT,
  FAQ_ITEMS as FAQ_CONTENT,
  verifiedMonthLabel,
  buildFastFacts,
  PURCHASE,
  SALE_CALENDAR,
  CODE_ACTIVE,
  STATUS_UPDATED,
  STATUS_UPDATED_ISO,
  expiredNotice,
  pageHeadline,
} from "../data/signature-solar-content.mjs";
import {
  BF_PATH,
  BLACK_FRIDAY,
  bfIsUpcoming,
  bfCouponPageNote,
} from "../data/black-friday-content.mjs";

// The dates live in src/data/coupon-verification.ts so this page and the coupon
// card on /deals can never disagree. Re-stamp both with `npm run verify-coupon`
// after actually checking the code.
const LAST_VERIFIED = SIGNATURE_SOLAR_LAST_VERIFIED;
const LAST_VERIFIED_DATE = SIGNATURE_SOLAR_LAST_VERIFIED_DATE;

// ──────────────────────────────────────────────────────────
// Rich-text overlays
//
// The prose lives in the shared .mjs module so Node can read it at build time,
// which means it can't carry JSX. Where a paragraph needs an inline link, the
// markup version lives here and is merged onto the shared copy by title /
// question. Keep the two wordings identical — the plain string is what feeds
// the prerendered HTML and the schema description.
// ──────────────────────────────────────────────────────────

type GearItem = {
  title: string;
  body: string;
  bodyNode?: React.ReactNode;
  image?: string;
  imageAlt?: string;
  dealsHref?: string;
  dealsCtaLabel?: string;
};

const GEAR_BODY_NODES: Record<string, React.ReactNode> = {
  "EG4 12000XP, 6000XP, and 3000XP All in One Hybrid Inverters": (
    <>
      EG4's hybrid inverters have become a great option in larger skoolies and full-time off-grid
      builds for running multiple mini-splits, induction cooking, electric water heaters, and
      other high electrical draws all at once in an affordable and reliable package. Helton and
      Erika chose one for their full size transit bus conversion called Capella Bus. Watch the
      full tour here or check out the{" "}
      <a
        href="/deals?filter=featured"
        style={{ color: "inherit", textDecoration: "underline", fontWeight: 600 }}
      >
        All In One Inverter/Charger options in our gear shop
      </a>
      .
    </>
  ),
};

const GEAR_ITEMS: GearItem[] = GEAR_CONTENT.map((g) => ({
  ...g,
  bodyNode: GEAR_BODY_NODES[g.title],
}));

type FaqItem = {
  question: string;
  answer: string;
  answerNode?: React.ReactNode;
};

const FAQ_ANSWER_NODES: Record<string, React.ReactNode> = {
  [`How does the ${COUPON_CODE} code work?`]: (
    <>
      Enter {COUPON_CODE} in the discount code field at checkout on{" "}
      <a
        href={AFFILIATE_URL}
        target="_blank"
        rel="noopener noreferrer sponsored"
        style={{ textDecoration: "underline", color: "inherit" }}
      >
        signaturesolar.com
      </a>
      . You'll save $50 and the discount applies sitewide, including batteries, inverters,
      solar panels, and complete off-grid kits, and it also stacks with other discounts like
      free shipping. Signature Solar's $50 codes, {COUPON_CODE} included, apply to orders of
      $500 or more.
    </>
  ),
  [`Does ${COUPON_CODE} work on Signature Solar's Black Friday sale?`]: (
    <>
      Yes. {COUPON_CODE} stacks on top of Black Friday sale prices for another $50 off.
      Signature Solar's Black Friday sale usually runs from the week before Black Friday
      through Cyber Monday. Our{" "}
      <a href={BF_PATH} style={{ textDecoration: "underline", color: "inherit" }}>
        Signature Solar Black Friday page
      </a>{" "}
      has this year's dates and how to stack the code.
    </>
  ),
};

const faqItems: FaqItem[] = FAQ_CONTENT.map((f) => ({
  ...f,
  answerNode: FAQ_ANSWER_NODES[f.question],
}));


// ──────────────────────────────────────────────────────────
// Color palettes (no dependence on Tailwind utilities)
// ──────────────────────────────────────────────────────────
const HERO = {
  bg: "#0a0a0a",
  text: "#ffffff",
  textSecondary: "#d4d4d4",
  muted: "#a3a3a3",
  subtle: "#737373",
  border: "#404040",
  ctaBg: "#ffffff",
  ctaText: "#0a0a0a",
  ctaHover: "#e5e5e5",
};

const LIGHT = {
  pageBg: "#ffffff",
  sectionBg: "#ffffff",
  altBg: "#fafafa",
  text: "#171717",
  textBody: "#404040",
  textMuted: "#737373",
  textSubtle: "#a3a3a3",
  border: "#e5e5e5",
  stepBorder: "#d4d4d4",
  ctaBg: "#171717",
  ctaText: "#ffffff",
  ctaHover: "#404040",
};

const DARK = {
  pageBg: "#171717",
  sectionBg: "#171717",
  altBg: "#262626",
  text: "#ffffff",
  textBody: "#d4d4d4",
  textMuted: "#a3a3a3",
  textSubtle: "#737373",
  border: "#404040",
  stepBorder: "#525252",
  ctaBg: "#ffffff",
  ctaText: "#171717",
  ctaHover: "#e5e5e5",
};

// Common heading defaults — defeats the global uppercase rule
const HEADING_RESET: React.CSSProperties = {
  textTransform: "none",
  fontFamily: "inherit",
  letterSpacing: "normal",
};

// ──────────────────────────────────────────────────────────
// Hooks
// ──────────────────────────────────────────────────────────
function useIsDarkMode(): boolean {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === "undefined") return false;
    return document.documentElement.classList.contains("dark");
  });
  useEffect(() => {
    if (typeof document === "undefined") return;
    const update = () =>
      setIsDark(document.documentElement.classList.contains("dark"));
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);
  return isDark;
}

// ──────────────────────────────────────────────────────────
// Small components
// ──────────────────────────────────────────────────────────
function CopyButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const [hovered, setHovered] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const active = hovered || copied;
  return (
    <button
      onClick={handleCopy}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-label="Copy coupon code"
      style={{
        paddingLeft: "1.5rem",
        paddingRight: "1.5rem",
        paddingTop: "0.5rem",
        paddingBottom: "0.5rem",
        fontSize: "0.875rem",
        fontWeight: 500,
        lineHeight: 1.4,
        borderRadius: "0.375rem",
        border: `1px solid ${active ? "#d4d4d4" : HERO.border}`,
        color: active ? "#e5e5e5" : HERO.muted,
        backgroundColor: "transparent",
        cursor: "pointer",
        transition: "color 0.15s ease, border-color 0.15s ease",
        fontFamily: "inherit",
      }}
    >
      {copied ? "Copied!" : "Copy Code"}
    </button>
  );
}

function HeroCTA() {
  const [hovered, setHovered] = useState(false);
  return (
    <a
      href={AFFILIATE_URL}
      target="_blank"
      rel="noopener noreferrer sponsored"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "inline-block",
        paddingLeft: "2rem",
        paddingRight: "2rem",
        paddingTop: "0.875rem",
        paddingBottom: "0.875rem",
        fontSize: "0.875rem",
        fontWeight: 600,
        lineHeight: 1.4,
        borderRadius: "0.375rem",
        backgroundColor: hovered ? HERO.ctaHover : HERO.ctaBg,
        color: HERO.ctaText,
        textDecoration: "none",
        transition: "background-color 0.15s ease",
      }}
    >
      Shop Signature Solar →
    </a>
  );
}

function FooterCTA({ palette }: { palette: typeof LIGHT }) {
  const [hovered, setHovered] = useState(false);
  return (
    <a
      href={AFFILIATE_URL}
      target="_blank"
      rel="noopener noreferrer sponsored"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "inline-block",
        paddingLeft: "2rem",
        paddingRight: "2rem",
        paddingTop: "0.875rem",
        paddingBottom: "0.875rem",
        fontSize: "0.875rem",
        fontWeight: 600,
        lineHeight: 1.4,
        borderRadius: "0.375rem",
        backgroundColor: hovered ? palette.ctaHover : palette.ctaBg,
        color: palette.ctaText,
        textDecoration: "none",
        transition: "background-color 0.15s ease",
      }}
    >
      Shop Signature Solar →
    </a>
  );
}

// ──────────────────────────────────────────────────────────
// Page content
//
// This lives apart from the page shell (Header/Footer/SEO) for one reason:
// it has no router hooks, no context, and no browser globals, so it can be
// rendered to a string by Node at build time. scripts/prerender-seo.js does
// exactly that and bakes the result into the static HTML, which is how a
// crawler that never executes JavaScript still reads the whole page.
//
// Keep it self-contained. Adding a useNavigate/useLocation/context hook here
// breaks the prerender — put anything like that in the shell instead.
// ──────────────────────────────────────────────────────────
export function SignatureSolarCouponMain() {
  const isDark = useIsDarkMode();
  const c = isDark ? DARK : LIGHT;

  const sectionPad: React.CSSProperties = {
    paddingTop: "4rem",
    paddingBottom: "4rem",
    paddingLeft: "1.5rem",
    paddingRight: "1.5rem",
  };
  return (
    <main>
      {/* ─────────────── HERO + AT A GLANCE (one card) ───────────────
          Previously two full-height sections: a hero that ran ~1,300px before
          any content, then a separate spec block in its own section. Both are
          now a single card.

          What had to survive the compaction: the H1 text, the direct-answer
          sentence, the code at a size that still reads as the page's focal
          point, the verification stamp, and every row of the <dl>. All of it
          is still here and still visible — the block is for extraction, so
          hiding or collapsing any of it would defeat the purpose. Only the
          spacing changed. */}
      <section
        style={{
          backgroundColor: HERO.bg,
          color: HERO.text,
          paddingTop: "2.75rem",
          paddingBottom: "2.75rem",
          paddingLeft: "1.5rem",
          paddingRight: "1.5rem",
        }}
      >
        <div
          style={{
            maxWidth: "44rem",
            marginLeft: "auto",
            marginRight: "auto",
            border: `1px solid ${HERO.border}`,
            borderRadius: "0.75rem",
            padding: "1.75rem 1.5rem",
            textAlign: "center",
          }}
        >
          <p
            style={{
              fontSize: "0.6875rem",
              textTransform: "uppercase",
              letterSpacing: "0.2em",
              color: HERO.subtle,
              marginTop: 0,
              marginBottom: "0.625rem",
              fontWeight: 500,
            }}
          >
            Mobile Dwellings × Signature Solar
          </p>

          <h1
            style={{
              ...HEADING_RESET,
              color: HERO.text,
              fontSize: "clamp(1.5rem, 3.6vw, 2rem)",
              fontWeight: 700,
              lineHeight: 1.2,
              marginTop: 0,
              marginBottom: "0.625rem",
            }}
          >
            {CODE_ACTIVE ? (
              <>
                Signature Solar Coupon Code {verifiedMonthLabel(LAST_VERIFIED_DATE)}:{" "}
                <span style={{ whiteSpace: "nowrap" }}>{COUPON_CODE}</span>{" "}
                <span style={{ color: HERO.textSecondary }}>for $50 Off</span>
              </>
            ) : (
              pageHeadline(LAST_VERIFIED_DATE)
            )}
          </h1>

          {/* Direct-answer sentence, written to be quotable verbatim by an AI
              Overview or a search snippet: unqualified, matching the query
              phrasing, and ending on a complete clause. */}
          <p
            style={{
              fontSize: "0.875rem",
              color: HERO.muted,
              lineHeight: 1.6,
              marginTop: 0,
              marginBottom: "1.25rem",
              maxWidth: "34rem",
              marginLeft: "auto",
              marginRight: "auto",
            }}
          >
            {CODE_ACTIVE ? (
              <>
                The current Signature Solar coupon code is{" "}
                <strong style={{ color: HERO.textSecondary }}>{COUPON_CODE}</strong>. It takes $50
                off at{" "}
                <a
                  href={AFFILIATE_URL}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  style={{ color: HERO.textSecondary, textDecoration: "underline" }}
                >
                  signaturesolar.com
                </a>
                , works on its own at checkout, and we re-check it every few days.
              </>
            ) : (
              expiredNotice()
            )}
          </p>

          {/* Code and both actions on one row instead of stacked. */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "center",
              gap: "1rem",
              border: `1px solid ${HERO.border}`,
              borderRadius: "0.5rem",
              padding: "1rem 1.25rem",
              marginBottom: "0.875rem",
            }}
          >
            <p
              className="select-all"
              style={{
                color: CODE_ACTIVE ? HERO.text : HERO.subtle,
                textDecoration: CODE_ACTIVE ? "none" : "line-through",
                fontSize: "clamp(1.75rem, 5vw, 2.5rem)",
                fontWeight: 900,
                letterSpacing: "0.12em",
                lineHeight: 1,
                margin: 0,
                userSelect: "all",
              }}
            >
              {COUPON_CODE}
            </p>
            {!CODE_ACTIVE && (
              <span
                style={{
                  fontSize: "0.6875rem",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.12em",
                  color: HERO.textSecondary,
                  border: `1px solid ${HERO.border}`,
                  borderRadius: "0.25rem",
                  padding: "0.25rem 0.5rem",
                }}
              >
                Expired
              </span>
            )}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.625rem",
              }}
            >
              {CODE_ACTIVE && <CopyButton code={COUPON_CODE} />}
              <HeroCTA />
            </div>
          </div>

          <div
            style={{
              fontSize: "0.75rem",
              color: HERO.muted,
              lineHeight: 1.4,
              marginBottom: "1.25rem",
            }}
          >
            {CODE_ACTIVE ? "Verified active" : "Updated"} by{" "}
            <a
              href="/about"
              rel="author"
              style={{ color: HERO.textSecondary, textDecoration: "none", fontWeight: 600 }}
            >
              {AUTHOR.name}
            </a>{" "}
            on{" "}
            <time
              dateTime={CODE_ACTIVE ? LAST_VERIFIED_DATE : STATUS_UPDATED_ISO}
              style={{ color: HERO.textSecondary }}
            >
              {CODE_ACTIVE ? LAST_VERIFIED : STATUS_UPDATED}
            </time>
          </div>

          {/* At a glance — same <dl> as before, now inside the card. Two-up
              grid, still fully visible: this exists to give a model delimited
              label/value pairs, so display:none, sr-only or a collapsed
              <details> would trade away the reason it's here.
              The $500 minimum is deliberately absent — see buildFastFacts(). */}
          <dl
            style={{
              margin: 0,
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(15rem, 1fr))",
              border: `1px solid ${HERO.border}`,
              borderRadius: "0.5rem",
              overflow: "hidden",
              textAlign: "left",
            }}
          >
            {buildFastFacts({
              lastVerified: LAST_VERIFIED,
              lastVerifiedDate: LAST_VERIFIED_DATE,
            }).map((fact) => (
              <div
                key={fact.label}
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  columnGap: "0.5rem",
                  padding: "0.375rem 0.75rem",
                  borderTop: `1px solid ${HERO.border}`,
                }}
              >
                <dt
                  style={{
                    flex: "0 0 6.25rem",
                    fontSize: "0.625rem",
                    fontWeight: 700,
                    color: HERO.subtle,
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                    lineHeight: 1.8,
                  }}
                >
                  {fact.label}
                </dt>
                <dd
                  style={{
                    flex: "1 1 7rem",
                    margin: 0,
                    fontSize: "0.75rem",
                    lineHeight: 1.6,
                    color: HERO.textSecondary,
                    fontWeight: fact.isCode ? 700 : 400,
                  }}
                >
                  {fact.iso ? <time dateTime={fact.iso}>{fact.value}</time> : fact.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ─────────────── WHY SIGNATURE SOLAR ─────────────── */}
      <section
        style={{
          ...sectionPad,
          backgroundColor: c.altBg,
          borderBottom: `1px solid ${c.border}`,
        }}
      >
        <div
          style={{
            maxWidth: "42rem",
            marginLeft: "auto",
            marginRight: "auto",
            textAlign: "center",
          }}
        >
          <h2
            style={{
              ...HEADING_RESET,
              fontSize: "1.5rem",
              fontWeight: 700,
              color: c.text,
              marginTop: 0,
              marginBottom: "1.5rem",
            }}
          >
            Why We Recommend Signature Solar
          </h2>
          <p
            style={{
              color: c.textMuted,
              lineHeight: 1.7,
              fontSize: "0.9375rem",
              marginTop: 0,
              marginBottom: "1rem",
            }}
          >
            After filming a hundred-plus{" "}
            <a
              href="/#videos"
              style={{ color: c.textBody, textDecoration: "underline" }}
            >
              Mobile Dwellings
            </a>{" "}
            and building 2 Skoolies myself, one off-grid component supplier shows up in the
            electrical bay more than any other: Signature Solar. Their{" "}
            <strong style={{ color: c.textBody }}>EG4 server rack battery line</strong> has
            almost become the default for lithium storage and their affordable all-in-one
            inverter/chargers are showing up more and more in the bigger builds for their high
            inverter outputs at a low price.
          </p>
          <p
            style={{
              color: c.textMuted,
              lineHeight: 1.7,
              fontSize: "0.9375rem",
              marginTop: 0,
              marginBottom: 0,
            }}
          >
            On top of that they sell the full Victron lineup, IronRidge racking and one of
            the best mini-split options right alongside 10 solar panel pallets (at industry
            low prices), and they do it all from a Texas, USA home base where you can get
            real support for your products and hold them accountable if anything goes wrong.
            They're practically a one-stop shop for the off-grid components for your School
            Bus Conversion or other Mobile Dwelling.
          </p>
        </div>
      </section>

      {/* ─────────────── GEAR WE'VE SEEN IN BUILDS ─────────────── */}
      <section
        style={{
          ...sectionPad,
          backgroundColor: c.sectionBg,
          borderBottom: `1px solid ${c.border}`,
        }}
      >
        <div style={{ maxWidth: "42rem", marginLeft: "auto", marginRight: "auto" }}>
          <h2
            style={{
              ...HEADING_RESET,
              fontSize: "1.5rem",
              fontWeight: 700,
              color: c.text,
              textAlign: "center",
              marginTop: 0,
              marginBottom: "1rem",
            }}
          >
            Best Signature Solar Gear
          </h2>
          <p
            style={{
              color: c.textMuted,
              fontSize: "0.9375rem",
              lineHeight: 1.7,
              textAlign: "center",
              marginTop: 0,
              marginBottom: "2.5rem",
            }}
          >
            These are the components that show up over and over when we tour Skoolies, Sail
            Boats, and Overland Rigs. You'll find all of them in our{" "}
            <a href="/deals" style={{ color: c.textBody, textDecoration: "underline" }}>
              recommended solar and lithium battery gear for skoolies
            </a>
            , or compare them against{" "}
            <a
              href="/partners/wattcycle"
              style={{ color: c.textBody, textDecoration: "underline" }}
            >
              budget LiFePO4 batteries from WattCycle
            </a>
            .
          </p>

          {/* Hero build-tour video */}
          <figure style={{ margin: "0 0 2.5rem 0" }}>
            <div
              style={{
                position: "relative",
                paddingBottom: "56.25%",
                height: 0,
                borderRadius: "0.5rem",
                overflow: "hidden",
                border: `1px solid ${c.border}`,
                backgroundColor: "#000",
              }}
            >
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${FEATURED_VIDEO.id}?start=${FEATURED_VIDEO.start}`}
                title={FEATURED_VIDEO.title}
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: "100%",
                  border: 0,
                }}
              />
            </div>
            <figcaption
              style={{
                color: c.textSubtle,
                fontSize: "0.8125rem",
                lineHeight: 1.5,
                marginTop: "0.75rem",
                textAlign: "center",
              }}
            >
              {FEATURED_VIDEO.caption}
            </figcaption>
          </figure>

          {/* Build-tour stills + linked-out video evidence */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "2.5rem",
              marginBottom: "2.5rem",
            }}
          >
            {BUILD_SHOTS.map((shot) => (
              <figure key={shot.image} style={{ margin: 0 }}>
                <img
                  src={shot.image}
                  alt={shot.alt}
                  loading="lazy"
                  style={{
                    width: "100%",
                    height: "auto",
                    display: "block",
                    borderRadius: "0.5rem",
                    border: `1px solid ${c.border}`,
                  }}
                />
                <figcaption
                  style={{
                    color: c.textMuted,
                    fontSize: "0.9375rem",
                    lineHeight: 1.7,
                    marginTop: "1rem",
                  }}
                >
                  {shot.blurb}
                  <span
                    style={{
                      marginTop: "0.75rem",
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.4rem",
                    }}
                  >
                    <a
                      href={`https://www.youtube.com/watch?v=${shot.videoId}&t=${shot.videoStart}s`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        color: c.textBody,
                        fontSize: "0.875rem",
                        fontWeight: 600,
                        textDecoration: "underline",
                      }}
                    >
                      Watch the full tour on YouTube →
                    </a>
                    {shot.dealsHref && (
                      <a
                        href={shot.dealsHref}
                        style={{
                          color: c.textBody,
                          fontSize: "0.875rem",
                          fontWeight: 600,
                          textDecoration: "underline",
                        }}
                      >
                        {shot.dealsCtaLabel ??
                          "See current deals & pricing in our gear shop →"}
                      </a>
                    )}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "2rem",
            }}
          >
            {GEAR_ITEMS.map((item) => (
              <div
                key={item.title}
                style={{
                  borderTop: `1px solid ${c.border}`,
                  paddingTop: "1.5rem",
                }}
              >
                {item.image && (
                  <img
                    src={item.image}
                    alt={item.imageAlt ?? item.title}
                    loading="lazy"
                    style={{
                      width: "100%",
                      height: "auto",
                      display: "block",
                      borderRadius: "0.5rem",
                      border: `1px solid ${c.border}`,
                      marginBottom: "1rem",
                    }}
                  />
                )}
                <h3
                  style={{
                    ...HEADING_RESET,
                    fontSize: "1rem",
                    fontWeight: 700,
                    color: c.text,
                    marginTop: 0,
                    marginBottom: "0.5rem",
                  }}
                >
                  {item.title}
                </h3>
                <p
                  style={{
                    color: c.textMuted,
                    fontSize: "0.9375rem",
                    lineHeight: 1.7,
                    margin: 0,
                  }}
                >
                  {item.bodyNode ?? item.body}
                </p>
                {item.dealsHref && (
                  <a
                    href={item.dealsHref}
                    style={{
                      display: "inline-block",
                      marginTop: "0.875rem",
                      color: c.textBody,
                      fontSize: "0.875rem",
                      fontWeight: 600,
                      textDecoration: "underline",
                    }}
                  >
                    {item.dealsCtaLabel ?? "See current deals & pricing in our gear shop →"}
                  </a>
                )}
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* ─────────────── WHAT WE PAID ───────────────
          Promoted out of FAQ answer #6, where the only first-party purchase
          proof on the page was buried behind an accordion heading. A real
          receipt is the one claim a coupon aggregator can't fabricate, and a
          <table> is far more extractable than the sentence it used to be. */}
      <section
        style={{
          ...sectionPad,
          paddingTop: "2.5rem",
          paddingBottom: "2.5rem",
          backgroundColor: c.altBg,
          borderBottom: `1px solid ${c.border}`,
        }}
      >
        <div style={{ maxWidth: "42rem", marginLeft: "auto", marginRight: "auto" }}>
          <h2
            style={{
              ...HEADING_RESET,
              fontSize: "1.5rem",
              fontWeight: 700,
              color: c.text,
              textAlign: "center",
              marginTop: 0,
              marginBottom: "0.75rem",
            }}
          >
            What We Paid at Signature Solar
          </h2>
          <p
            style={{
              color: c.textMuted,
              fontSize: "0.9375rem",
              lineHeight: 1.7,
              textAlign: "center",
              marginTop: 0,
              marginBottom: "1.5rem",
            }}
          >
            We're customers, not just affiliates. On{" "}
            <time dateTime={PURCHASE.iso} style={{ color: c.textBody }}>
              {PURCHASE.date}
            </time>{" "}
            we ordered three EG4 server rack batteries and installed them in{" "}
            <span style={{ color: c.textBody }}>{PURCHASE.rig}</span>, our 40-foot skoolie.
            That bank still runs the build.
          </p>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "0.875rem",
              border: `1px solid ${c.border}`,
            }}
          >
            <caption
              style={{
                captionSide: "bottom",
                fontSize: "0.75rem",
                color: c.textSubtle,
                textAlign: "left",
                paddingTop: "0.625rem",
              }}
            >
              Our order at Signature Solar, {PURCHASE.date}. Prices as paid; current pricing
              will differ.
            </caption>
            <thead>
              <tr style={{ backgroundColor: c.altBg }}>
                <th style={{ textAlign: "left", padding: "0.5rem 0.75rem", color: c.textMuted, fontWeight: 700, borderBottom: `1px solid ${c.border}` }}>Item</th>
                <th style={{ textAlign: "right", padding: "0.5rem 0.75rem", color: c.textMuted, fontWeight: 700, borderBottom: `1px solid ${c.border}` }}>Qty</th>
                <th style={{ textAlign: "right", padding: "0.5rem 0.75rem", color: c.textMuted, fontWeight: 700, borderBottom: `1px solid ${c.border}` }}>Unit</th>
                <th style={{ textAlign: "right", padding: "0.5rem 0.75rem", color: c.textMuted, fontWeight: 700, borderBottom: `1px solid ${c.border}` }}>Total</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ padding: "0.5rem 0.75rem", color: c.textBody, borderBottom: `1px solid ${c.border}` }}>{PURCHASE.item}</td>
                <td style={{ padding: "0.5rem 0.75rem", color: c.textBody, textAlign: "right", borderBottom: `1px solid ${c.border}` }}>{PURCHASE.qty}</td>
                <td style={{ padding: "0.5rem 0.75rem", color: c.textBody, textAlign: "right", borderBottom: `1px solid ${c.border}` }}>{PURCHASE.unitPrice}</td>
                <td style={{ padding: "0.5rem 0.75rem", color: c.textBody, textAlign: "right", borderBottom: `1px solid ${c.border}` }}>{PURCHASE.total}</td>
              </tr>
              <tr style={{ backgroundColor: c.altBg }}>
                <td colSpan={3} style={{ padding: "0.5rem 0.75rem", color: c.text, fontWeight: 700 }}>Order total</td>
                <td style={{ padding: "0.5rem 0.75rem", color: c.text, fontWeight: 700, textAlign: "right" }}>{PURCHASE.total}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* ─────────────── SALE CALENDAR ───────────────
          Answers "when should I buy", a query this page didn't address at all.
          It's also the honest answer: during an event, product discounts
          usually beat a flat $50. Saying so costs nothing, since the code
          stacks on sale pricing — and it's the difference between a page worth
          citing and one worth scraping. */}
      <section
        style={{
          ...sectionPad,
          paddingTop: "2.5rem",
          paddingBottom: "2.5rem",
          backgroundColor: c.sectionBg,
          borderBottom: `1px solid ${c.border}`,
        }}
      >
        <div style={{ maxWidth: "42rem", marginLeft: "auto", marginRight: "auto" }}>
          <h2
            style={{
              ...HEADING_RESET,
              fontSize: "1.5rem",
              fontWeight: 700,
              color: c.text,
              textAlign: "center",
              marginTop: 0,
              marginBottom: "0.75rem",
            }}
          >
            Signature Solar Sale Calendar: When to Buy
          </h2>
          <p
            style={{
              color: c.textMuted,
              fontSize: "0.9375rem",
              lineHeight: 1.7,
              textAlign: "center",
              marginTop: 0,
              marginBottom: "1.5rem",
            }}
          >
            If your build isn't urgent, timing it around a sale is the biggest lever you have.
            These are the windows we watch.
          </p>
          {/* Dated Black Friday note. Shown through Cyber Monday only; see bfIsUpcoming(). */}
          {bfIsUpcoming() && (
            <p
              style={{
                color: c.textBody,
                fontSize: "0.9375rem",
                lineHeight: 1.7,
                border: `1px solid ${c.border}`,
                borderRadius: "0.5rem",
                padding: "0.875rem 1rem",
                marginTop: 0,
                marginBottom: "1.5rem",
              }}
            >
              <strong style={{ color: c.text }}>Black Friday {BLACK_FRIDAY.year}:</strong>{" "}
              {bfCouponPageNote()}{" "}
              <a href={BF_PATH} style={{ color: c.text, textDecoration: "underline" }}>
                How to stack it
              </a>
            </p>
          )}
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "0.875rem",
              border: `1px solid ${c.border}`,
              backgroundColor: c.sectionBg,
            }}
          >
            <caption
              style={{
                captionSide: "bottom",
                fontSize: "0.75rem",
                color: c.textSubtle,
                textAlign: "left",
                paddingTop: "0.625rem",
              }}
            >
              Sale windows we've seen Signature Solar run. Dates shift year to year; the
              pattern holds.
            </caption>
            <thead>
              <tr style={{ backgroundColor: c.altBg }}>
                <th style={{ textAlign: "left", padding: "0.5rem 0.75rem", color: c.textMuted, fontWeight: 700, borderBottom: `1px solid ${c.border}` }}>When</th>
                <th style={{ textAlign: "left", padding: "0.5rem 0.75rem", color: c.textMuted, fontWeight: 700, borderBottom: `1px solid ${c.border}` }}>Sale</th>
                <th style={{ textAlign: "left", padding: "0.5rem 0.75rem", color: c.textMuted, fontWeight: 700, borderBottom: `1px solid ${c.border}` }}>What we watch for</th>
              </tr>
            </thead>
            <tbody>
              {SALE_CALENDAR.map((row) => (
                <tr key={row.event}>
                  <td style={{ padding: "0.5rem 0.75rem", color: c.textBody, whiteSpace: "nowrap", borderBottom: `1px solid ${c.border}`, verticalAlign: "top" }}>
                    {row.when}
                  </td>
                  <td style={{ padding: "0.5rem 0.75rem", color: c.text, fontWeight: row.strong ? 700 : 400, borderBottom: `1px solid ${c.border}`, verticalAlign: "top" }}>
                    {row.event}
                  </td>
                  <td style={{ padding: "0.5rem 0.75rem", color: c.textBody, lineHeight: 1.6, borderBottom: `1px solid ${c.border}` }}>
                    {row.note}
                    {row.event === "Black Friday" && (
                      <>
                        {" "}
                        <a href={BF_PATH} style={{ color: c.text, textDecoration: "underline" }}>
                          Black Friday guide
                        </a>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p
            style={{
              color: c.textMuted,
              fontSize: "0.875rem",
              lineHeight: 1.7,
              marginTop: "1.25rem",
              marginBottom: 0,
            }}
          >
            During an event, the price cut on the gear itself usually beats a flat $50, so if
            you can wait, wait.
            {CODE_ACTIVE &&
              ` ${COUPON_CODE} stacks on top of sale pricing, so the best case is buying during a sale and entering the code as well.`}
          </p>
        </div>
      </section>

      {/* ─────────────── HOW WE VERIFY THIS CODE ─────────────── */}
      <section
        style={{
          ...sectionPad,
          backgroundColor: c.altBg,
          borderBottom: `1px solid ${c.border}`,
        }}
      >
        <div
          style={{
            maxWidth: "42rem",
            marginLeft: "auto",
            marginRight: "auto",
            textAlign: "center",
          }}
        >
          <h2
            style={{
              ...HEADING_RESET,
              fontSize: "1.5rem",
              fontWeight: 700,
              color: c.text,
              marginTop: 0,
              marginBottom: "1rem",
            }}
          >
            How We Test and Verify Our Signature Solar Discount Code
          </h2>
          <p
            style={{
              color: c.textMuted,
              fontSize: "0.9375rem",
              lineHeight: 1.7,
              marginTop: 0,
              marginBottom: 0,
            }}
          >
            {CODE_ACTIVE ? <>Code {COUPON_CODE} is</> : "Our Signature Solar codes are"} issued to{" "}
            <a href="/about" style={{ color: c.textBody, textDecoration: "underline" }}>
              Mobile Dwellings
            </a>{" "}
            {CODE_ACTIVE ? (
              <>
                through our affiliate partnership with Signature Solar. I re-test it at
                signaturesolar.com every handful of days to make sure it works and update the
                "verified" date at the top of this page. Signature Solar rotates its coupon codes
                about every 60 days and when a new code replaces it, that one goes here. If the
                code ever stops working, email{" "}
              </>
            ) : (
              <>
                through our affiliate partnership. Signature Solar rotates them, and{" "}
                {COUPON_CODE} has expired. When we get a new code, I'll test it at checkout on
                signaturesolar.com before it goes on this page, with the date I checked it.
                Questions? Email{" "}
              </>
            )}
            <a
              href="mailto:justin@mobiledwellings.media"
              style={{ color: c.textBody, textDecoration: "underline" }}
            >
              justin@mobiledwellings.media
            </a>{" "}
            {CODE_ACTIVE ? (
              <>
                and I'll fix it the same day. Last verified active on{" "}
                <time dateTime={LAST_VERIFIED_DATE} style={{ color: c.textBody }}>
                  {LAST_VERIFIED}
                </time>
                .
              </>
            ) : (
              "."
            )}
          </p>
        </div>
      </section>

      {/* ─────────────── FAQ ─────────────── */}
      <section
        style={{
          ...sectionPad,
          backgroundColor: c.sectionBg,
          borderBottom: `1px solid ${c.border}`,
        }}
      >
        <div style={{ maxWidth: "42rem", marginLeft: "auto", marginRight: "auto" }}>
          <h2
            style={{
              ...HEADING_RESET,
              fontSize: "1.5rem",
              fontWeight: 700,
              color: c.text,
              textAlign: "center",
              marginTop: 0,
              marginBottom: "2.5rem",
            }}
          >
            Frequently Asked Questions
          </h2>
          <div>
            {faqItems.map((faq, i) => (
              <div
                key={i}
                style={{
                  paddingTop: i === 0 ? 0 : "1.5rem",
                  paddingBottom: i === faqItems.length - 1 ? 0 : "1.5rem",
                  borderTop: i === 0 ? "none" : `1px solid ${c.border}`,
                }}
              >
                <h3
                  style={{
                    ...HEADING_RESET,
                    fontSize: "0.9375rem",
                    fontWeight: 600,
                    color: c.text,
                    marginTop: 0,
                    marginBottom: "0.5rem",
                  }}
                >
                  {faq.question}
                </h3>
                <p
                  style={{
                    color: c.textMuted,
                    fontSize: "0.875rem",
                    lineHeight: 1.6,
                    margin: 0,
                  }}
                >
                  {faq.answerNode ?? faq.answer}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─────────────── BOTTOM CTA ─────────────── */}
      <section
        style={{
          ...sectionPad,
          backgroundColor: c.altBg,
          textAlign: "center",
        }}
      >
        <div style={{ maxWidth: "28rem", marginLeft: "auto", marginRight: "auto" }}>
          <h2
            style={{
              ...HEADING_RESET,
              fontSize: "1.5rem",
              fontWeight: 700,
              color: c.text,
              marginTop: 0,
              marginBottom: "0.5rem",
            }}
          >
            {CODE_ACTIVE ? (
              <>
                Use Code <span style={{ fontWeight: 900 }}>{COUPON_CODE}</span>
              </>
            ) : (
              "Shop Signature Solar"
            )}
          </h2>
          <p
            style={{
              color: c.textMuted,
              fontSize: "0.875rem",
              marginTop: 0,
              marginBottom: "1.75rem",
            }}
          >
            {CODE_ACTIVE
              ? `$50 off · Verified ${LAST_VERIFIED}`
              : `Our code ${COUPON_CODE} has expired. We'll post a new one here when we have it.`}
          </p>
          <FooterCTA palette={c} />
          <p
            style={{
              marginTop: "1.5rem",
              marginBottom: 0,
              fontSize: "0.75rem",
              color: c.textSubtle,
            }}
          >
            <a
              href="/#gear"
              style={{
                color: c.textSubtle,
                textDecoration: "underline",
              }}
            >
              See all our gear &amp; deals →
            </a>
          </p>
        </div>
      </section>

      {/* ─────────────── AFFILIATE DISCLOSURE (FTC-required) ─────────────── */}
      <section
        style={{
          backgroundColor: c.sectionBg,
          borderTop: `1px solid ${c.border}`,
          paddingTop: "1.5rem",
          paddingBottom: "1.5rem",
          paddingLeft: "1.5rem",
          paddingRight: "1.5rem",
        }}
      >
        <p
          style={{
            maxWidth: "42rem",
            marginLeft: "auto",
            marginRight: "auto",
            textAlign: "center",
            fontSize: "0.75rem",
            color: c.textSubtle,
            lineHeight: 1.6,
            margin: "0 auto",
          }}
        >
          Mobile Dwellings is a Signature Solar affiliate.{" "}
          {CODE_ACTIVE
            ? `Using code ${COUPON_CODE} or the links on this page kicks`
            : "Buying through the links on this page kicks"}{" "}
          a commission back to us at no extra cost to you. It's how we keep filming builds!
        </p>
      </section>
    </main>
  );
}

// The shell needs these for its own wrapper div.
export { useIsDarkMode, LIGHT, DARK };
