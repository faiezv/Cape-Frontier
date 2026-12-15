import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router-dom";
import { WhatsAppIcon, WHATSAPP_URL } from "./WhatsApp";
import { resolveImage } from "../utils/ImageLoader.js";
import { site } from "../utils/siteConfig.js";

// ============================================================
// CONFIG
// ============================================================


const SITE_URL = site.origin;
const SITEMAP_URL = `${SITE_URL}/sitemap.xml`;
const BRAND_NAME = "Cape Frontier Travel & Tours";
const LOGO_SRC = "/assets/brand/logo-cf.webp";

const CONTACT_EMAIL = "admin@cape-frontier.co.za";
const CONTACT_TEL = "+27722647284";

// TODO: replace with the real profile URL (e.g. https://www.instagram.com/yourhandle).
const INSTAGRAM_URL = "https://www.instagram.com/";
const INSTAGRAM_QR = "/assets/brand/instagram.png";

// Vite-managed background video. Adjust this path if the asset lives elsewhere.
const skyVideos = import.meta.glob('/src/assets/**/sky-loop.mp4', { eager: true, query: '?url', import: 'default' });
const skyVideo = Object.values(skyVideos)[0] || '/assets/videos/sky-loop.mp4';

function SkyBackground() {
  const ref = useRef(null);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    const sync = () => {
      if (visible && !document.hidden && !motion.matches) video.play().catch(() => {});
      else video.pause();
    };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(video);
    motion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => { observer.disconnect(); motion.removeEventListener('change', sync); document.removeEventListener('visibilitychange', sync); video.pause(); };
  }, []);
  return <video ref={ref} src={skyVideo} muted loop playsInline preload="none" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full object-cover" />;
}

// ============================================================
// LINK DATA
// ============================================================

const policyLinks = [
  { label: "Booking policy", to: "/policies#booking-policy" },
  { label: "Pickup policy", to: "/policies#pickup-policy" },
  { label: "Payment flow", to: "/policies#payment-policy" },
  { label: "Cancellations", to: "/policies#cancellation-policy" },
  { label: "Rescheduling", to: "/policies#reschedule-policy" },
  { label: "Private tours", to: "/policies#private-tour-policy" },
  { label: "Vehicles", to: "/policies#vehicle-policy" },
];

const legalLinks = [
  { label: "Privacy policy", to: "/policies" },
  { label: "Terms & conditions", to: "/policies" },
  {
    label: "Accessibility",
    href: `mailto:${CONTACT_EMAIL}?subject=Accessibility%20request`,
  },
  { label: "Sitemap", href: SITEMAP_URL, external: true },
];

// Files to add:
//   public/assets/brand/cape-town-tourism-certificate.webp
const affiliations = [
  {
    label: "Cape Town Tourism",
    logo: "/assets/brand/logo-ct-tourism.webp",
    href: "https://www.capetown.travel",
    certificate: {
      title: "Classic Member of Cape Town Tourism",
      detail: "Member no. CH50620 · 2026/2027",
      image: "/assets/images/affiliations/cape-town-tourism-certificate.webp",
    },
  },
  {
    label: "Love Cape Town",
    logo: "/assets/brand/logo-love-ct-blue.webp",
    href: null,
  },
  {
    label: "The Capetonian",
    logo: "/assets/brand/logo-the-capetonian.webp",
    href: null,
  },
];


// ============================================================
// SMALL PIECES
// ============================================================

const ICONS = {
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m3.5 7.5 8.5 6 8.5-6" />
    </>
  ),
  phone: (
    <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z" />
  ),
  pin: (
    <>
      <path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  external: (
    <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
  ),
  close: <path d="M18 6 6 18M6 6l12 12" />,
  download: <path d="M12 3v12m0 0-4-4m4 4 4-4M5 21h14" />,
  instagram: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <path d="M17.5 6.5h.01" />
    </>
  ),
};

function Icon({ name, className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 ${className}`}
    >
      {ICONS[name]}
    </svg>
  );
}

function HeartIcon({ className = "h-5 w-5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      role="img"
      aria-label="love"
      fill="currentColor"
      className={className}
    >
      <path d="M12 21s-7.6-4.7-9.6-9.4C1 8.2 2.9 4.8 6.3 4.8c2 0 3.7 1.1 5.7 3.4 2-2.3 3.7-3.4 5.7-3.4 3.4 0 5.3 3.4 3.9 6.8C19.6 16.3 12 21 12 21Z" />
    </svg>
  );
}

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";
const focusRingLight =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

// Quiet small links (policies)
const policyLinkClass = `inline-block rounded-sm py-2 font-bitter text-[14px] lg:py-1.5 leading-5 text-blue-100 decoration-blue-400 underline-offset-4 transition-colors duration-200 hover:text-white hover:underline motion-reduce:transition-none ${focusRingLight}`;

// Bottom bar legal links
const legalLinkClass = `inline-flex items-center justify-center rounded-full px-2 py-2 font-bitter text-xs lg:px-3 lg:py-1.5 lg:text-[13px] font-semibold leading-5 text-neutral-900 transition-colors duration-200 hover:bg-blue-50 hover:text-blue-700 motion-reduce:transition-none ${focusRing}`;


// ============================================================
// DIALOGS (shared behaviour: scroll lock, Escape, focus trap)
// ============================================================

function useDialogBehavior(dialogRef, onClose) {
  useEffect(() => {
    const dialog = dialogRef.current;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.lenis?.stop?.();

    const onKey = (e) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab" || !dialog) return;

      const focusable = dialog.querySelectorAll(
        "a[href], button:not([disabled])",
      );
      if (!focusable.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.lenis?.start?.();
      window.removeEventListener("keydown", onKey);
    };
  }, [dialogRef, onClose]);
}

function InstagramDialog({ onClose }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descId = useId();

  useDialogBehavior(dialogRef, onClose);

  // z-index sits above the fixed navbar (z-[9990]) and its mobile sidebar.
  return createPortal(
    <div
      className="sf-fade fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        onClick={(e) => e.stopPropagation()}
        className="sf-pop relative flex w-full max-w-sm flex-col items-center rounded-[2rem] bg-white p-6 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          autoFocus
          aria-label="Close dialog"
          className={`absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-neutral-100 text-neutral-600 transition hover:bg-neutral-200 ${focusRing}`}
        >
          <Icon name="close" className="h-4 w-4" />
        </button>

        <div className="mt-2 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-tr from-[#f9ce34] via-[#ee2a7b] to-[#6228d7] text-white shadow-lg">
          <Icon name="instagram" className="h-7 w-7" />
        </div>

        <h2
          id={titleId}
          className="mt-4 text-center font-frank text-2xl font-bold text-neutral-950"
        >
          Follow us on Instagram
        </h2>
        <p
          id={descId}
          className="mt-1 text-center font-bitter text-sm text-neutral-600"
        >
          Scan the QR code with your phone camera to follow our latest
          adventures.
        </p>

        <div className="mt-6 w-full max-w-[240px] rounded-2xl border border-neutral-100 bg-neutral-50 p-4 shadow-inner">
          <img
            src={INSTAGRAM_QR}
            alt="QR code linking to the Cape Frontier Instagram profile"
            className="h-full w-full object-contain mix-blend-multiply"
          />
        </div>

        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={`mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 font-bitter text-sm font-bold text-white shadow-[0_8px_20px_rgba(37,99,235,0.24)] transition hover:bg-blue-700 active:scale-95 ${focusRing}`}
        >
          Open Instagram
          <Icon name="external" className="h-4 w-4" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </div>
    </div>,
    document.body,
  );
}

function CertificateDialog({ affiliation, onClose }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descId = useId();
  const { label, href, certificate } = affiliation;

  useDialogBehavior(dialogRef, onClose);

  return createPortal(
    <div
      className="sf-fade fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        onClick={(e) => e.stopPropagation()}
        className="sf-pop relative flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-[2rem] bg-white shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          autoFocus
          aria-label="Close dialog"
          className={`absolute right-4 top-4 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/95 text-neutral-600 shadow-md transition hover:bg-neutral-100 ${focusRing}`}
        >
          <Icon name="close" className="h-4 w-4" />
        </button>

        <div className="px-6 pb-3 pt-6 pr-16">
          <h2
            id={titleId}
            className="font-frank text-xl font-bold leading-snug text-neutral-950 sm:text-2xl"
          >
            {certificate.title}
          </h2>
          <p
            id={descId}
            className="mt-1 font-bitter text-xs font-semibold text-blue-700"
          >
            {certificate.detail}
          </p>
        </div>

        <div
          data-lenis-prevent
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-y border-neutral-100 bg-neutral-100"
        >
          <img
            src={resolveImage(certificate.image)}
            alt={`${label} membership certificate for ${BRAND_NAME}`}
            className="mx-auto block h-auto w-full"
          />
        </div>

        <div className="flex flex-col gap-2 p-4 sm:flex-row">
          {href && (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-5 py-3 font-bitter text-sm font-bold text-neutral-800 transition hover:bg-neutral-50 active:scale-95 ${focusRing}`}
            >
              Visit {label}
              <Icon name="external" className="h-4 w-4" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ============================================================
// FOOTER
// ============================================================

function SiteFooter({
  structuredData = true,
  className = "",
}) {
  const location = useLocation();
  const [qrOpen, setQrOpen] = useState(false);
  const qrTriggerRef = useRef(null);

  const [certOpen, setCertOpen] = useState(null);
  const certTriggerRef = useRef(null);

  const openQr = useCallback(() => setQrOpen(true), []);
  const closeQr = useCallback(() => {
    setQrOpen(false);
    requestAnimationFrame(() => qrTriggerRef.current?.focus());
  }, []);

  const closeCert = useCallback(() => {
    setCertOpen(null);
    requestAnimationFrame(() => certTriggerRef.current?.focus());
  }, []);

  const scrollWindowTo = (y) => {
    const top = Math.max(0, y);
    if (window.lenis) {
      window.lenis.scrollTo(top, { duration: 1, force: true });
      return;
    }
    window.scrollTo({ top, behavior: "smooth" });
  };

  const scrollToTop = () => scrollWindowTo(0);

  const handleSection = (event, section) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    if (location.pathname !== "/") return;

    event.preventDefault();

    if (section === "top") {
      scrollToTop();
      return;
    }

    const el = document.getElementById(section);
    if (el) scrollWindowTo(el.getBoundingClientRect().top + window.scrollY);
  };

  const isCurrent = (item) => {
    if (!item.to || item.section) return false;
    if (item.to.includes("?") || item.to.includes("#")) return false;
    return location.pathname === item.to;
  };

  const renderLink = (item, cls = policyLinkClass, withArrow = false) => {
    const content = (
      <>
        <span>{item.label}</span>
        {withArrow && (
          <Icon
            name="arrow"
            className="h-5 w-5 -translate-x-2 text-blue-200 opacity-0 transition duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 motion-reduce:transition-none"
          />
        )}
      </>
    );

    if (item.href) {
      return (
        <a
          href={item.href}
          className={`${cls} break-words`}
          {...(item.external
            ? { target: "_blank", rel: "noopener noreferrer" }
            : {})}
        >
          {content}
          {item.external && (
            <span className="sr-only"> (opens in a new tab)</span>
          )}
        </a>
      );
    }

    const to = item.section
      ? {
          pathname: item.to,
          hash: item.section === "top" ? "" : `#${item.section}`,
        }
      : item.to;

    return (
      <Link
        to={to}
        state={item.section ? { scrollTo: item.section } : undefined}
        onClick={
          item.section
            ? (event) => handleSection(event, item.section)
            : undefined
        }
        aria-current={isCurrent(item) ? "page" : undefined}
        className={cls}
      >
        {content}
      </Link>
    );
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    name: BRAND_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}${LOGO_SRC}`,
    email: CONTACT_EMAIL,
    telephone: CONTACT_TEL,
    areaServed: "Cape Town, Western Cape, South Africa",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Cape Town",
      addressRegion: "Western Cape",
      addressCountry: "ZA",
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: CONTACT_EMAIL,
      telephone: CONTACT_TEL,
      availableLanguage: ["English"],
    },
    ...(INSTAGRAM_URL.replace(/\/$/, "") !== "https://www.instagram.com"
      ? { sameAs: [INSTAGRAM_URL] }
      : {}),
  };

  return (
    <>
      <style>{`
        @media (prefers-reduced-motion: no-preference) {
          @keyframes sf-fade { from { opacity: 0; } to { opacity: 1; } }
          @keyframes sf-pop { from { opacity: 0; transform: translateY(10px) scale(.97); } to { opacity: 1; transform: none; } }
          .sf-fade { animation: sf-fade .2s ease-out both; }
          .sf-pop { animation: sf-pop .25s cubic-bezier(.2,.7,.2,1) both; }
        }
        @media (min-width: 1024px) and (max-height: 850px) {
          #site-footer .sf-main { padding-block: 8px; }
          #site-footer #footer-brand-heading { font-size: clamp(2.25rem, min(5.5vw, 8.5dvh), 5rem); }
          #site-footer .sf-browse { margin-top: 12px; }
          #site-footer .sf-practical { padding-block: 10px; }
          #site-footer .sf-main .sf-browse { min-height: 40px; padding-block: 8px; }
          #site-footer .sf-affiliations { padding-block: 12px; }
          #site-footer .sf-affiliations img { height: 44px; }
          #site-footer .sf-bottom { padding-top: 8px; padding-bottom: max(8px, env(safe-area-inset-bottom)); }
        }
        .sf-wordmark {
          background: linear-gradient(180deg, #ffffff 0%, #93c5fd 45%, rgba(147,197,253,0) 100%);
          -webkit-background-clip: text; background-clip: text;
          -webkit-text-fill-color: transparent; color: transparent;
        }
      `}</style>

      {structuredData && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
          }}
        />
      )}

      {/* Exactly one screen tall on desktop (h-[100dvh]); on small screens it
          grows with its content so nothing is clipped. Top padding uses
          --navbar-height (fallback 5.5rem) so the fixed navbar has room when
          the page is scrolled to the bottom. No z-index: stays under navbar. */}
      <footer
        id="site-footer"
        aria-labelledby="site-footer-heading"
        className={`relative isolate flex lg:h-[100dvh] lg:min-h-0 w-full max-w-full shrink-0 flex-col overflow-hidden bg-blue-700 pt-8 lg:pt-[max(var(--navbar-height,5.5rem),5.5rem)] text-white  ${className}`}
      >
        <h2 id="site-footer-heading" className="sr-only">
          {BRAND_NAME} site footer
        </h2>

        <div className="flex min-h-0 w-full flex-1 flex-col justify-between gap-0 px-5 sm:px-8 lg:px-14 xl:px-20">
          {/* ── MAIN: headline + browse | brand emblem ── */}
          <div className="sf-main relative grid min-h-0 flex-1 items-center gap-6 overflow-hidden pb-6 pt-0 lg:grid-cols-[1.15fr_1fr] lg:gap-4 lg:grid-rows-[minmax(0,1fr)] lg:pt-2 lg:pb-2">
            <div className="relative z-10 min-w-0">
              <p
                id="footer-brand-heading"
                className="font-frank text-[clamp(2rem,8vw,4rem)] font-bold leading-[0.95] tracking-tight text-white lg:text-[clamp(2.75rem,min(6.5vw,11vh),7rem)]"
              >
                Explore beyond<br className="hidden lg:block" /> the ordinary.
              </p>

              <Link
                to="/tours"
                className={`sf-browse group mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-blue-200 px-7 py-3 font-bitter text-sm font-bold text-white transition duration-200 hover:bg-blue-600 active:scale-[0.98] motion-reduce:transition-none lg:mt-[3vh] ${focusRingLight}`}
              >
                Browse all tours
                <Icon
                  name="arrow"
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none"
                />
              </Link>


            </div>

            <div className="relative isolate flex min-w-0 items-center justify-center lg:h-full lg:min-h-0 lg:justify-end">
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center lg:justify-end">
                <div className="aspect-square w-[85%] max-w-[30rem] rounded-full border border-white/10" />
                <div className="absolute left-0 right-0 top-1/2 border-t border-white/10" />
              </div>
              <img
                src="/assets/brand/logo-cf-cropped.webp"
                alt={BRAND_NAME}
                className="relative h-[clamp(13rem,65vw,22rem)] w-full object-contain lg:h-full lg:max-h-[min(42dvh,32rem)] lg:w-full lg:object-right"
                decoding="async"
              />
            </div>
          </div>

          {/* Practical information, grouped separately from the tour CTA. */}
          <div className="sf-practical grid shrink-0 gap-6 border-t border-white/30 py-6 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
            <div>
              <nav aria-labelledby="footer-policies" className="">
                <h3
                  id="footer-policies"
                  className="mb-3 font-bitter text-xs font-bold uppercase tracking-widest text-blue-100"
                >
                  Before you book
                </h3>
                <ul className="grid max-w-xl grid-cols-2 gap-x-3 gap-y-1 lg:flex lg:flex-wrap lg:gap-x-5 lg:gap-y-0">
                  {policyLinks.map((item, i) => (
                    <li key={item.label}>
                      {renderLink(
                        item,
                        i === 0
                          ? `${policyLinkClass} font-semibold !text-white underline`
                          : policyLinkClass,
                      )}
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
            <div className="min-w-0 border-t border-white/20 pt-5 lg:border-0 lg:pt-0">
              <h3 className="mb-3 font-bitter text-xs font-bold uppercase tracking-widest text-blue-100">Get in touch</h3>
              <div className="flex flex-col gap-x-5 gap-y-2 font-bitter text-sm text-white lg:flex-row lg:flex-wrap">
                <a href={`mailto:${CONTACT_EMAIL}`} className={`inline-flex items-center gap-2 hover:underline ${focusRingLight}`}><Icon name="mail" />{CONTACT_EMAIL}</a>
                <a href={`tel:${CONTACT_TEL}`} className={`inline-flex items-center gap-2 hover:underline ${focusRingLight}`}><Icon name="phone" />{CONTACT_TEL}</a>
              </div>
              {/* WhatsApp underneath, Instagram QR beside it */}
              <div className="mt-4 grid grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] items-stretch gap-2 sm:flex sm:flex-wrap">
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-green-600 px-2 sm:px-5 font-bitter text-xs sm:text-sm font-bold text-white transition-colors duration-200 hover:bg-green-700 motion-reduce:transition-none ${focusRingLight}`}
                >
                  <WhatsAppIcon className="h-5 w-5" />
                  Chat on WhatsApp
                  <span className="sr-only">(opens in a new tab)</span>
                </a>

                {/* Phones: link straight to the profile (you can't scan your own screen) */}
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex min-h-11 items-center justify-center gap-2 rounded-lg border border-white/25 bg-white/10 px-2 font-bitter text-xs font-bold text-white transition-colors duration-200 hover:bg-blue-500 sm:hidden ${focusRingLight}`}
                >
                  <Icon name="instagram" className="h-5 w-5" />
                  Instagram
                  <span className="sr-only">(opens in a new tab)</span>
                </a>

                <button
                  ref={qrTriggerRef}
                  type="button"
                  onClick={openQr}
                  aria-haspopup="dialog"
                  className={`group hidden items-center gap-3 rounded-lg border border-white/25 bg-white/10 p-2 pr-5 sm:flex text-left transition-colors duration-200 hover:bg-blue-500 motion-reduce:transition-none ${focusRingLight}`}
                >
                  <img
                    src={INSTAGRAM_QR}
                    alt=""
                    loading="lazy"
                    className="h-8 w-8 shrink-0 rounded-lg bg-white object-contain p-1"
                  />
                  <span className="flex items-center gap-1.5 font-bitter text-sm font-bold text-white">
                    <Icon name="instagram" className="h-4 w-4 text-blue-100" />
                    Follow us
                  </span>
                </button>
              </div>
            </div>
          </div>
          {/* Shared sky background for affiliations. */}
          <div className="relative isolate -mx-5 shrink-0 overflow-hidden bg-sky-100 px-5 sm:-mx-8 sm:px-8 lg:-mx-14 lg:px-14 xl:-mx-20 xl:px-20">
            <SkyBackground />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white/95 via-white/75 to-white/80" />
            <div className="sf-affiliations relative z-10 mx-auto max-w-3xl py-5 lg:py-7 text-center text-neutral-900">
              <div>
              <h3 className="mb-3 font-bitter text-xs font-bold uppercase tracking-widest text-neutral-700">Our affiliations</h3>
              <ul
                aria-label="Affiliations"
                className="grid grid-cols-3 items-start gap-2 sm:gap-8"
              >
                {affiliations.map((affiliation) => {
                  const { label, logo, href, certificate } = affiliation;
                  const img = (
                    <img
                      src={logo}
                      alt={label}
                      loading="lazy"
                      decoding="async"
                      className="h-11 w-full max-w-[150px] object-contain sm:h-16"
                    />
                  );

                  return (
                    <li
                      key={label}
                      className="flex min-w-0 flex-col items-center justify-center px-1 py-1"
                    >
                      {certificate ? (
                        <button
                          ref={certTriggerRef}
                          type="button"
                          onClick={() => setCertOpen(affiliation)}
                          aria-haspopup="dialog"
                          aria-label={`${label}: view membership certificate`}
                          className={`group flex flex-col items-center gap-1 rounded-md transition hover:opacity-80 ${focusRing}`}
                        >
                          {img}
                          <span
                            aria-hidden="true"
                            className="font-bitter text-[11px] font-semibold text-blue-700 underline decoration-blue-300 underline-offset-2"
                          >
                            View certificate
                          </span>
                        </button>
                      ) : href ? (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`block rounded-md transition hover:opacity-75 ${focusRing}`}
                        >
                          {img}
                          <span className="sr-only">(opens in a new tab)</span>
                        </a>
                      ) : (
                        img
                      )}
                    </li>
                  );
                })}
              </ul>

              </div>
            </div>
          </div>
        </div>

        {/* ── BOTTOM BAR: white, black text, back to top ──── */}
        <div className="sf-bottom shrink-0 border-t border-neutral-200 bg-white px-5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] lg:pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 text-black sm:px-8 lg:px-14 xl:px-20">
          <div className="grid grid-cols-1 items-center gap-3 text-center lg:grid-cols-[1fr_auto_auto] lg:gap-6 lg:text-left">
            <div className="min-w-0 font-bitter">
              <p className="text-[13px] font-bold leading-tight text-black sm:text-sm">
                © {new Date().getFullYear()} {BRAND_NAME}
              </p>
              <p className="mt-1 flex flex-wrap items-center justify-center gap-x-1 lg:mt-0.5 lg:justify-start text-xs text-black sm:text-[13px]">
                Designed and built by
                <span className="font-bold text-blue-700">
                  F. Viljoen &amp; Conversites
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={scrollToTop}
              className={`group inline-flex min-h-11 justify-self-center items-center gap-2 rounded-full border border-neutral-200 bg-white px-5 font-bitter text-sm font-bold text-neutral-800 transition duration-200 hover:bg-neutral-100 active:scale-95 motion-reduce:transition-none lg:order-3 ${focusRing}`}
            >
              Back to top
              <Icon
                name="arrow"
                className="h-4 w-4 -rotate-90 transition-transform duration-200 group-hover:-translate-y-0.5 motion-reduce:transition-none"
              />
            </button>

            <nav aria-label="Legal" className="lg:order-2">
              <ul className="grid grid-cols-2 items-center justify-center gap-1 lg:flex lg:flex-wrap">
                {legalLinks.map((item, i) => (
                  <li key={item.label} className="">
                    {renderLink(item, legalLinkClass)}
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      </footer>

      {qrOpen && typeof document !== "undefined" && (
        <InstagramDialog onClose={closeQr} />
      )}

      {certOpen && typeof document !== "undefined" && (
        <CertificateDialog affiliation={certOpen} onClose={closeCert} />
      )}
    </>
  );
}

export default SiteFooter;