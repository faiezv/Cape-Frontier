import React, {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useParams, useLocation } from "react-router-dom";
import { gsap } from "gsap";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { tours } from "../data/tours";
import Booking from "../components/Booking/Booking.jsx";
import SiteFooter from "/src/components/SiteFooter.jsx";
import { useLoadingNavigate } from "/src/components/useLoadingNavigate.jsx";
import { resolveTourImage as resolveImage } from "../utils/ImageLoader";

import { formatMoney } from "../components/Tours/Helpers.jsx";
import { useCurrency } from "../utils/currency";

// SEO
import Seo from "../components/Seo.jsx";
import { buildTourSchema } from "../utils/tourSchema.js";
import reviews from "../data/reviews.js";
import { site } from "../utils/siteConfig.js";
import { getTourSeo } from "../utils/tourSeo.js";

// Shared
// imports
import CurrencySelector from "../components/Tours/CurrencySelector.jsx";
import TourHero from "../components/TourDetails/TourHero";
import TourQuickInfo from "../components/TourDetails/TourQuickInfo";
import TourPricing from "../components/TourDetails/TourPricing";
import AdditionalPricing from "../components/TourDetails/TourAdditionalPricing";
import TourGroupPricing from "../components/TourDetails/TourGroupPricing";
import TourGallery from "../components/TourDetails/TourGallery";
import TourIncludedExcluded from "../components/TourDetails/TourIncludedExcluded";
import TourHighlights from "../components/TourDetails/TourHighlights";
import TourRequirements from "../components/TourDetails/TourRequirements";
import Arrangements from "../components/TourDetails/Arrangements";
import TourWeatherPolicy from "../components/TourDetails/TourWeatherPolicy";
import TourCancellationPolicy from "../components/TourDetails/TourCancellationPolicy";
import TourSafetyPolicy from "../components/TourDetails/TourSafetyPolicy";

// Cobra
import VehicleDetails from "../components/TourDetails/VehicleDetails";
import RouteInformation from "../components/TourDetails/RouteInformation";
import SecurityAndLiability from "../components/TourDetails/SecurityAndLiability";

// Multi-Day
import TourItinerary from "../components/TourDetails/TourItinerary";
import TourFAQ from "../components/TourDetails/TourFAQ";

gsap.registerPlugin(ScrollToPlugin, ScrollTrigger);


const PHOTO_INBOX_EMAIL = "admin@cape-frontier.co.za";

const formatCompactMoney = (amount, currencyCode = "ZAR") =>
  formatMoney(amount, currencyCode);

const getItemText = (item) => {
  if (!item) return "";
  return typeof item === "string" ? item : item.text || item.name || "";
};

const getShortLocation = (location = "") => {
  const firstPart = location.split(",")[0]?.trim();
  return firstPart || location || "Pickup";
};

const formatTimeWithPeriod = (value = "") => {
  if (!value) return "";

  const text = String(value).replace(/\b(am|pm)\b/gi, (match) =>
    match.toUpperCase(),
  );

  return text.replace(
    /\b([01]?\d|2[0-3])(?::|h)([0-5]\d)\b(?!\s*(?:AM|PM))/g,
    (_, hourText, minuteText) => {
      const hour = Number(hourText);
      const period = hour >= 12 ? "PM" : "AM";
      const displayHour = hour % 12 || 12;

      return `${displayHour}:${minuteText} ${period}`;
    },
  );
};

const getRelatedTours = (tour) => {
  if (!tour) return [];

  const sameType = tours.filter(
    (item) => item.slug !== tour.slug && item.type === tour.type,
  );

  const sameCategory = tours.filter(
    (item) =>
      item.slug !== tour.slug &&
      item.category === tour.category &&
      !sameType.some((match) => match.slug === item.slug),
  );

  const capeTownFallback = tours.filter(
    (item) =>
      item.slug !== tour.slug &&
      /cape town|sea point|cbd|camps bay|peninsula|table/i.test(
        `${item.location || ""} ${item.title || ""}`,
      ) &&
      !sameType.some((match) => match.slug === item.slug) &&
      !sameCategory.some((match) => match.slug === item.slug),
  );

  return [...sameType, ...sameCategory, ...capeTownFallback].slice(0, 3);
};

const RouteIcon = ({ className = "h-4 w-4" }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M6 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
    <path d="M18 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
    <path d="M8.2 14.8 15.8 9.2" />
  </svg>
);

const SECTION_ICONS = {
  pricing: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M14.5 9.2c-.6-.8-1.6-1.2-2.6-1.2-1.5 0-2.6.8-2.6 2s1 1.7 2.7 2.1c1.7.4 2.7.9 2.7 2.1s-1.1 2-2.7 2c-1.1 0-2.1-.5-2.7-1.3" />
      <path d="M12 6.5V8" />
      <path d="M12 16v1.5" />
    </>
  ),
  overview: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <path d="M12 8h.01" />
    </>
  ),
  gallery: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="10" r="1.5" />
      <path d="m21 16-5-5-9 9" />
    </>
  ),
  included: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
  highlights: (
    <path d="m12 2.8 2.8 5.7 6.3.9-4.55 4.45 1.08 6.27L12 17.15l-5.63 2.97 1.08-6.27L2.9 9.4l6.3-.9L12 2.8Z" />
  ),
  requirements: (
    <>
      <path d="M7 3h7l4 4v14H7z" />
      <path d="M14 3v4h4" />
      <path d="M10 13h5" />
      <path d="M10 17h5" />
    </>
  ),
  arrangements: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18" />
      <path d="M8 3v4" />
      <path d="M16 3v4" />
    </>
  ),
  weather: (
    <path d="M7 18a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 9.5a4.25 4.25 0 0 1 0 8.5H7Z" />
  ),
  cancellation: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m9 9 6 6" />
      <path d="m15 9-6 6" />
    </>
  ),
  safety: (
    <>
      <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  vehicle: (
    <>
      <path d="M5 17H3v-5l2-5h14l2 5v5h-2" />
      <circle cx="7.5" cy="17" r="1.5" />
      <circle cx="16.5" cy="17" r="1.5" />
      <path d="M3 12h18" />
    </>
  ),
  route: (
    <>
      <path d="M6 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
      <path d="M18 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
      <path d="M8.2 14.8 15.8 9.2" />
    </>
  ),
  security: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </>
  ),
  alert: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v5" />
      <path d="M12 16h.01" />
    </>
  ),
  faq: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7" />
      <path d="M12 17h.01" />
    </>
  ),
  camera: (
    <>
      <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
};

function SectionIcon({ name, className = "h-4 w-4" }) {
  const icon = SECTION_ICONS[name];

  if (!icon) return null;

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {icon}
    </svg>
  );
}

function PlusIcon({ className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </svg>
  );
}

export function CollapsibleBlock({
  eyebrow,
  title,
  icon,
  children,
  defaultOpen = true,
  hideInnerHeading = false,
  hideTexts = [],
}) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();
  const contentRef = useRef(null);
  const hideTextsKey = hideTexts.join("|");

  useLayoutEffect(() => {
    if (!hideInnerHeading && !hideTextsKey) return undefined;

    const root = contentRef.current;
    if (!root) return undefined;

    const normalizedTexts = hideTextsKey
      ? hideTextsKey.split("|").map((text) => text.trim().toLowerCase())
      : [];

    const applyHiding = () => {
      if (hideInnerHeading) {
        const heading = root.querySelector("h1, h2, h3");

        if (heading && heading.dataset.collapsibleHidden !== "true") {
          const previous = heading.previousElementSibling;

          if (
            previous &&
            /^(SPAN|P)$/.test(previous.tagName) &&
            (previous.textContent || "").trim().length < 60
          ) {
            previous.style.display = "none";
          }

          heading.style.display = "none";
          heading.dataset.collapsibleHidden = "true";
        }
      }

      if (normalizedTexts.length) {
        root.querySelectorAll("*").forEach((element) => {
          if (element.children.length > 0) return;

          const text = (element.textContent || "").trim().toLowerCase();

          if (normalizedTexts.includes(text)) {
            element.style.display = "none";
          }
        });
      }
    };

    applyHiding();

    const observer = new MutationObserver(applyHiding);
    observer.observe(root, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, [hideInnerHeading, hideTextsKey]);

  return (
    <section>
      {eyebrow && (
        <span className="block font-bitter text-sm font-bold uppercase tracking-[0.12em] text-blue-600">
          {eyebrow}
        </span>
      )}

      <h2 className="mt-2 font-bitter text-2xl font-bold leading-none text-neutral-950 md:text-4xl">
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          aria-controls={panelId}
          className="group -mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-[1rem] px-2 py-1.5 text-left transition-colors duration-200 hover:bg-blue-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-200 md:gap-4"
        >
          <span
            aria-hidden="true"
            className="relative flex h-9 w-9 shrink-0 items-center justify-center md:h-10 md:w-10"
          >
            {icon ? (
              <>
                <span className="flex h-full w-full items-center justify-center rounded-full bg-blue-600 text-white shadow-[0_8px_20px_rgba(37,99,235,0.22)] transition-transform duration-200 group-hover:-translate-y-px">
                  <SectionIcon name={icon} className="h-4 w-4 md:h-5 md:w-5" />
                </span>

                <span
                  className={`absolute -bottom-1 -right-1 flex h-[18px] w-[18px] items-center justify-center rounded-full border border-blue-200 bg-white text-blue-700 shadow-sm transition-all duration-300 ease-out group-hover:border-blue-400 md:h-5 md:w-5 ${
                    open ? "rotate-45" : "rotate-0"
                  }`}
                >
                  <PlusIcon className="h-2.5 w-2.5 md:h-3 md:w-3" />
                </span>
              </>
            ) : (
              <span
                className={`flex h-full w-full items-center justify-center rounded-full border border-blue-100 bg-blue-50 text-blue-700 transition-all duration-300 ease-out group-hover:border-blue-200 group-hover:bg-blue-100 ${
                  open ? "rotate-45" : "rotate-0"
                }`}
              >
                <PlusIcon className="h-4 w-4 md:h-5 md:w-5" />
              </span>
            )}
          </span>

          <span className="min-w-0 flex-1">{title}</span>
        </button>
      </h2>

      <div
        id={panelId}
        className={`grid motion-reduce:transition-none transition-[grid-template-rows] duration-300 ease-in-out ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div
          className="min-h-0 overflow-hidden"
          style={{
            visibility: open ? "visible" : "hidden",
            transition: `visibility 0s linear ${open ? "0s" : "300ms"}`,
          }}
        >
          <div ref={contentRef} className="pt-5">
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function TourDetails() {
  const { slug } = useParams();
  const navigate = useLoadingNavigate();
  const location = useLocation();
  const { setCode: setCurrency } = useCurrency();

  // Honour a currency passed via navigation state (e.g. coming back from checkout)
  useEffect(() => {
    const preferred = location.state?.selectedCurrency;
    if (preferred) setCurrency(preferred);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mobileBookingRef = useRef(null);
  const desktopBookingRef = useRef(null);
  const sidebarRef = useRef(null);
  const contentSectionRef = useRef(null);

  const [isCompactLayout, setIsCompactLayout] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(max-width: 1023px)").matches;
  });
  const tour = tours.find((item) => item.slug === slug);

  const relatedTours = useMemo(() => getRelatedTours(tour), [tour]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const media = window.matchMedia("(max-width: 1023px)");

    const updateLayout = () => {
      setIsCompactLayout(media.matches);
    };

    updateLayout();

    if (media.addEventListener) {
      media.addEventListener("change", updateLayout);
    } else {
      media.addListener(updateLayout);
    }

    return () => {
      if (media.removeEventListener) {
        media.removeEventListener("change", updateLayout);
      } else {
        media.removeListener(updateLayout);
      }
    };
  }, []);

  useLayoutEffect(() => {
    if (!tour || !sidebarRef.current || !contentSectionRef.current) return;
    const panel = sidebarRef.current;
    const section = contentSectionRef.current;
    const media = gsap.matchMedia();
    media.add("(min-width: 1024px)", () => {
      const trigger = ScrollTrigger.create({
        trigger: panel,
        start: "top 96px",
        endTrigger: section,
        end: () => `bottom ${96 + panel.offsetHeight + 24}px`,
        pin: true,
        pinSpacing: false,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      });
      let frame = 0;
      const observer = new ResizeObserver(() => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => ScrollTrigger.refresh());
      });
      observer.observe(section);
      observer.observe(panel);
      return () => {
        observer.disconnect();
        cancelAnimationFrame(frame);
        trigger.kill();
      };
    });
    return () => media.revert();
  }, [tour]);

  useEffect(() => {
    if (location.hash !== "#booking") return;

    const target = isCompactLayout
      ? mobileBookingRef.current
      : desktopBookingRef.current;

    if (!target) return;

    setTimeout(() => {
      gsap.to(window, {
        scrollTo: {
          y: target,
          offsetY: isCompactLayout ? 64 : 80,
        },
        duration: 0.85,
        ease: "expo.inOut",
      });
    }, 200);
  }, [location.hash, isCompactLayout]);

  useEffect(() => {
    if (!location.hash) return;

    const id = location.hash.replace("#", "");

    const element = document.getElementById(id);

    if (!element) return;

    requestAnimationFrame(() => {
      element.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }, [location]);

  if (!tour) {
    return (
      <>
        <Seo
          title="Tour not found | Cape Frontier"
          path={`/tours/${slug}`}
          noindex
        />
        <main className="flex min-h-screen flex-col items-center justify-center bg-white px-6 text-center">
          <h1 className="font-frank text-4xl font-bold">Tour not found</h1>

          <p className="mt-3 font-bitter text-neutral-500">
            This tour may have been moved or renamed.
          </p>

          <button
            onClick={() => navigate("/")}
            className="hero-gradient mt-6 rounded-full px-6 py-3 font-bitter font-semibold text-white"
          >
            Back Home
          </button>
        </main>
      </>
    );
  }

  const scrollToBooking = () => {
    const target = isCompactLayout
      ? mobileBookingRef.current
      : desktopBookingRef.current;

    if (!target) return;

    gsap.to(window, {
      scrollTo: {
        y: target,
        offsetY: isCompactLayout ? 64 : 80,
      },
      duration: 0.85,
      ease: "expo.inOut",
    });
  };

  const goBackToPreviousScroll = () => {
    if (window.history.length > 1) {
      navigate(-1);
      return;
    }

    navigate("/");
  };

  const { title: seoTitle, description: seoDescription } = getTourSeo(tour);

  return (
    <>
      <Seo
        title={seoTitle}
        description={seoDescription}
        path={`/tours/${slug}`}
        image={tour.image}
        jsonLd={buildTourSchema(tour, reviews)}
        regionalTag={false}
      />

      <main className="bg-white text-black">


        {/* HERO */}
        <div className="relative">
          <TourHero tour={tour} />
        </div>
        {/* QUICK INFO BAR*/}
        <TourQuickInfo
          tour={tour}
          formatMoney={formatMoney}
          formatCompactMoney={formatCompactMoney}
          getShortLocation={getShortLocation}
          PriceIcon={PriceIcon}
          MapPinIcon={MapPinIcon}
          DurationIcon={DurationIcon}
          RatingIcon={RatingIcon}
        />
        {/* NEW BUTTON POSITION - Above TourQuickInfo */}
        <div className="relative z-30 mx-auto flex max-w-6xl justify-center gap-3 px-4 mb-6 sm:px-5">
          <button
            type="button"
            onClick={goBackToPreviousScroll}
            className="pointer-events-auto group inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-white px-5 py-2.5 font-bitter text-xs font-bold text-black shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-neutral-50 sm:px-6 sm:py-3 sm:text-sm"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-0.5"
              aria-hidden="true"
            >
              <path d="M19 12H5" strokeLinecap="round" strokeLinejoin="round" />
              <path
                d="M12 19l-7-7 7-7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Go Back
          </button>

          <button
            type="button"
            onClick={scrollToBooking}
            className="pointer-events-auto group inline-flex items-center gap-2 rounded-full border border-blue-700 bg-blue-600 px-5 py-2.5 font-bitter text-xs font-bold text-white shadow-[0_4px_14px_rgba(37,99,235,0.3)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-blue-700 sm:px-6 sm:py-3 sm:text-sm"
          >
            Go to Booking
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5"
              aria-hidden="true"
            >
              <path d="M5 12h14" strokeLinecap="round" strokeLinejoin="round" />
              <path
                d="m12 5 7 7-7 7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        {/* Single-day route, directly below the navigation buttons. */}
        {!tour.itinerary && tour.stops?.length > 0 && (
          <section id="itinerary" className="scroll-mt-28 bg-[#faf9f7] py-6 sm:py-8">
            <div className="mx-auto max-w-6xl px-4 sm:px-5">
              <DayStops key={tour.slug} tour={tour} />
            </div>
          </section>
        )}

        {/* TOUR CONTENT: PRICING,  */}
        <section
          ref={contentSectionRef}
          className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 pt-12 pb-12 sm:px-5 lg:px-5 lg:pt-20 lg:pb-26 lg:grid-cols-[minmax(0,1fr)_minmax(280px,340px)] xl:gap-10"
        >
          {/* Content */}
          <div className="space-y-9">
            {/* DESCRIPTION */}
            <ContentBlock
              eyebrow="Overview"
              title="About this experience"
              icon="overview"
            >
              <p className="font-bitter text-lg text-black p-4">
                {tour.description}
              </p>
              <p className="px-4 pb-4 font-bitter text-sm text-neutral-500">
                {site.tourIntro}
              </p>
            </ContentBlock>
            {/* PRICING */}
            <ContentBlock eyebrow="Pricing" title="Tour Pricing" icon="pricing">
              <div className="mb-4 flex justify-end">
                <CurrencySelector />
              </div>
              <TourPricing
                pricing={tour.pricing}
                minAge={tour.minAge}
                childFriendly={tour.childFriendly}
              />

              {tour.additionalPricing?.length > 0 && (
                <AdditionalPricing pricing={tour.additionalPricing} />
              )}

              {tour.groupPricing?.enabled && (
                <TourGroupPricing groupPricing={tour.groupPricing} />
              )}
            </ContentBlock>

            {/* GALLERY */}
            <ContentBlock
              eyebrow="Photos"
              title="Gallery"
              icon="gallery"
              hideInnerHeading
            >
              <TourGallery tour={tour} imageFolder={tour.imageFolder} />

              <div className="mt-5 flex flex-col gap-4 rounded-[1.1rem] border border-blue-100 bg-blue-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white"
                  >
                    <SectionIcon name="camera" className="h-5 w-5" />
                  </span>

                  <div>
                    <p className="font-bitter text-sm font-bold text-neutral-900">
                      Got some photos you'd like to share?
                    </p>

                    <p className="mt-1 font-bitter text-xs leading-relaxed text-neutral-600 sm:text-sm">
                      Send them to our inbox at{" "}
                      <a
                        href={`mailto:${PHOTO_INBOX_EMAIL}?subject=${encodeURIComponent(
                          `Photos from ${tour.title}`,
                        )}`}
                        className="font-semibold text-blue-700 underline decoration-blue-200 underline-offset-2 transition-colors hover:text-blue-900"
                      >
                        {PHOTO_INBOX_EMAIL}
                      </a>{" "}
                      and we may feature them here.
                    </p>
                  </div>
                </div>

                <a
                  href={`mailto:${PHOTO_INBOX_EMAIL}?subject=${encodeURIComponent(
                    `Photos from ${tour.title}`,
                  )}`}
                  className="hero-gradient inline-flex shrink-0 items-center justify-center rounded-full px-5 py-2.5 font-bitter text-xs font-semibold text-white shadow-[0_10px_24px_rgba(37,99,235,0.18)] transition hover:-translate-y-0.5 active:scale-95"
                >
                  Email photos
                </a>
              </div>
            </ContentBlock>

            {/* INCLUDED AND EXCLUDED */}
            <ContentBlock
              eyebrow="Inclusions"
              title="What's included"
              icon="included"
              defaultOpen={false}
              hideTexts={["Trip Clarity", "Included & Not Included"]}
            >
              <TourIncludedExcluded tour={tour} />
            </ContentBlock>

            {/* HIGHLIGHTS */}
            {tour.highlights && (
              <ContentBlock
                eyebrow="Experience"
                title="Highlights"
                icon="highlights"
                defaultOpen={false}
                hideInnerHeading
              >
                <TourHighlights highlights={tour.highlights} />
              </ContentBlock>
            )}

            {/* REQUIREMENTS */}
            {tour.requirements?.length > 0 && (
              <ContentBlock
                eyebrow="Good to know"
                title="Requirements"
                icon="requirements"
                defaultOpen={false}
                hideInnerHeading
              >
                <TourRequirements requirements={tour.requirements} />
              </ContentBlock>
            )}

            {/* ARRANGEMENTS */}
            {tour.arrangements && (
              <ContentBlock
                eyebrow="Planning"
                title="Arrangements"
                icon="arrangements"
                defaultOpen={false}
                hideInnerHeading
              >
                <Arrangements arrangements={tour.arrangements} />
              </ContentBlock>
            )}

            {/* WEATHER POLICY */}
            {tour.weatherPolicy && (
              <ContentBlock
                eyebrow="Policy"
                title="Weather policy"
                icon="weather"
                defaultOpen={false}
                hideInnerHeading
              >
                <TourWeatherPolicy weather={tour.weatherPolicy} />
              </ContentBlock>
            )}

            {/* CANCELLATION POLICY */}
            {tour.cancellationPolicy && (
              <ContentBlock
                eyebrow="Policy"
                title="Cancellation policy"
                icon="cancellation"
                defaultOpen={false}
                hideInnerHeading
              >
                <TourCancellationPolicy policy={tour.cancellationPolicy} />
              </ContentBlock>
            )}

            {/* SAFETY POLICY */}
            {tour.safetyPolicy && (
              <ContentBlock
                eyebrow="Good to know"
                title="Safety & compliance"
                icon="safety"
                defaultOpen={false}
                hideInnerHeading
              >
                <TourSafetyPolicy safety={tour.safetyPolicy} />
              </ContentBlock>
            )}

            {/* ----------------- COBRA ------------------ */}
            {tour.vehicle && (
              <ContentBlock
                eyebrow="The ride"
                title="Vehicle details"
                icon="vehicle"
                defaultOpen={false}
                hideInnerHeading
              >
                <VehicleDetails vehicle={tour.vehicle} />
              </ContentBlock>
            )}

            {tour.routeInformation && (
              <ContentBlock
                eyebrow="Route"
                title="Route information"
                icon="route"
                defaultOpen={false}
                hideInnerHeading
              >
                <RouteInformation route={tour.routeInformation} />
              </ContentBlock>
            )}

            {tour.securityAndLiability && (
              <ContentBlock
                eyebrow="Legal"
                title="Security & liability"
                icon="security"
                defaultOpen={false}
                hideInnerHeading
              >
                <SecurityAndLiability security={tour.securityAndLiability} />
              </ContentBlock>
            )}
            {/* ------------------------------------------- */}

            {/* NEED TO KNOW + FAQ */}
            <section className="mx-auto grid max-w-6xl grid-cols-1 gap-8 14 lg:grid-cols-2">
              <ContentBlock
                eyebrow="Before you book..."
                title="Need to know"
                icon="alert"
                defaultOpen={false}
              >
                <div className="grid grid-cols-1 gap-3">
                  {tour.needToKnow?.map((item, index) => (
                    <TickCard key={index} text={getItemText(item)} />
                  ))}
                </div>
              </ContentBlock>

              <ContentBlock
                eyebrow="Questions"
                title="FAQ"
                icon="faq"
                defaultOpen={false}
                hideInnerHeading
              >
                <TourFAQ faqs={tour.faqs} />
              </ContentBlock>
            </section>
          </div>

          {/* Desktop sidebar pins only within the main content section. */}
          <aside className="hidden min-w-0 self-start lg:block" aria-label="Booking and related tours">
            <div ref={sidebarRef} className="max-h-[calc(100dvh-7.5rem)] overflow-y-auto overscroll-y-auto">
              <TourRequestPanel relatedTours={relatedTours} scrollToBooking={scrollToBooking} navigate={navigate} />
            </div>
          </aside>
        </section>

        {/* Multi-day itinerary retains its original image-rich component. */}
        {tour.itinerary ? (
          <TourItinerary itinerary={tour.itinerary} imageFolder={tour.imageFolder} />
        ) : null}

        <div className="mx-auto max-w-6xl px-4 pb-6 sm:px-5 lg:hidden">
          <TourRequestPanel relatedTours={relatedTours} scrollToBooking={scrollToBooking} navigate={navigate} />
        </div>

        {/* BOOKING FORM AT BOTTOM */}
        <section
          ref={(el) => {
            mobileBookingRef.current = el;
            desktopBookingRef.current = el;
          }}
          id="booking"
          className="relative overflow-hidden py-12 text-neutral-900 sm:py-14 lg:py-16"
        >
          {/* Background Image Layer */}
          <div className="pointer-events-none absolute inset-0 z-0 bg-white">
            {/* Fallback to tour.image if tour.images is undefined or empty */}
            <img
              src={resolveImage(tour.image || (tour.images && tour.images[0]))}
              alt=""
              className="h-full w-full object-cover object-center opacity-100"
            />
            {/* Dark overlay to ensure the white form card stands out */}
            <div className="absolute inset-0 bg-white/70 backdrop-blur-md" />
          </div>

          <div className="relative z-10">
            <Booking
              embeddedTour={tour}
              bookingData={location.state?.bookingData}
            />
          </div>
        </section>

        {/* CONTACT OPTIONS
        <section className="max-w-5xl mx-auto flex justify-center border border-black/5 px-4 sm:px-5">
          <ContactPlatforms />
        </section> */}

        <section className="w-full mx-auto flex justify-center ">
          <SiteFooter />
        </section>
      </main>
    </>
  );
}

function PriceIcon() {
  return (
    <span className="font-bitter text-xs font-black leading-none lg:text-sm">
      R
    </span>
  );
}

function MapPinIcon() {
  return (
    <img
      src="/icons/mapPin.png"
      alt=""
      className="h-4 w-4 object-contain lg:h-5 lg:w-5"
      loading="lazy"
      decoding="async"
    />
  );
}

function DurationIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 lg:h-5 lg:w-5"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4l2.5 2" />
    </svg>
  );
}

function RatingIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className="h-4 w-4 text-blue-700 lg:h-5 lg:w-5"
      aria-hidden="true"
    >
      <path d="m12 2.8 2.8 5.7 6.3.9-4.55 4.45 1.08 6.27L12 17.15l-5.63 2.97 1.08-6.27L2.9 9.4l6.3-.9L12 2.8Z" />
    </svg>
  );
}

/* Thin wrapper around the collapsible block */
function ContentBlock({
  eyebrow,
  title,
  icon,
  children,
  defaultOpen = true,
  hideInnerHeading = false,
  hideTexts = [],
}) {
  return (
    <CollapsibleBlock
      eyebrow={eyebrow}
      title={title}
      icon={icon}
      defaultOpen={defaultOpen}
      hideInnerHeading={hideInnerHeading}
      hideTexts={hideTexts}
    >
      {children}
    </CollapsibleBlock>
  );
}

function TickCard({ text }) {
  return (
    <div className="flex gap-3 rounded-[1.1rem] border border-blue-100 bg-blue-50/55 p-4">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-green-200 text-green-950">
        ✓
      </span>

      <p className="font-bitter text-sm leading-relaxed text-neutral-600">
        {text}
      </p>
    </div>
  );
}

function TourRequestPanel({ relatedTours, scrollToBooking, navigate }) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-[#faf9f7] p-5 font-bitter">
      <section>
        <button type="button" onClick={scrollToBooking} className="group flex w-full items-center justify-between rounded-md bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition-[background-color,transform] duration-300 ease-out hover:-translate-y-0.5 hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 motion-reduce:transform-none">
          Request a booking
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transform-none" aria-hidden="true"><path d="M5 12h14m-7-7 7 7-7 7" /></svg>
        </button>
        <p className="mt-3 text-xs leading-relaxed text-neutral-500">We'll confirm availability after receiving your request.</p>
      </section>
      {relatedTours.length > 0 && (
        <section className="mt-5 border-t border-neutral-200 pt-4">
          <h3 className="text-sm font-bold text-neutral-900">Related tours</h3>
          <div className="mt-2 divide-y divide-neutral-200">
            {relatedTours.map(item => <RelatedTourCard key={item.slug} tour={item} onClick={() => navigate(`/tours/${item.slug}`)} />)}
          </div>
        </section>
      )}
    </div>
  );
}

function RelatedTourCard({ tour, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full items-center gap-3 bg-transparent py-3 text-left transition-colors duration-300 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
    >
      <img
        src={resolveImage(tour.image)}
        alt=""
        className="h-12 w-14 shrink-0 rounded-md object-cover"
        loading="lazy"
        decoding="async"
      />

      <div className="min-w-0 flex-1">
        <p className="font-bitter text-xs font-bold leading-snug text-neutral-950">
          {tour.title}
        </p>
        <p className="mt-1 truncate font-bitter text-[10px] text-blue-500">
          {tour.location || "Cape Town"}
        </p>
      </div>

      <RouteIcon className="h-4 w-4 shrink-0 text-blue-500 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transform-none" />
    </button>
  );
}

function DayStops({ tour }) {
  const stops = tour.stops;
  const [active, setActive] = useState(0);
  const track = useRef(null);
  const cloudTrack = useRef(null);
  const cloudMotion = useRef(null);
  const previousStop = useRef(active);
  const stop = stops[active] || stops[0];
  const match = String(stop?.time || '').match(/(\d{1,2})(?::|h)?(\d{2})?\s*(am|pm)?/i);
  const hour = match ? (match[3] ? Number(match[1]) % 12 + (match[3].toLowerCase() === 'pm' ? 12 : 0) : Number(match[1])) + Number(match[2] || 0)/60 : null;
  const progress = hour === null ? 0.5 : Math.max(0, Math.min(1, (hour - 7.5)/12.5));
  const night = hour !== null && (hour >= 19 || hour < 6);
  const palette = hour === null ? ['#38bdf8','#bae6fd'] : hour < 6 || hour >= 19 ? ['#172554','#526da8'] : hour < 9 ? ['#659ce0','#f9b6cc'] : hour >= 17 ? ['#786bb5','#ffad69'] : ['#38a9ed','#b9e6ff'];
  useEffect(() => {
    const el = cloudTrack.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const motion = gsap.to(el, { xPercent: -50, duration: 65, repeat: -1, ease: 'none' });
    cloudMotion.current = motion;
    return () => { gsap.killTweensOf(motion); motion.kill(); cloudMotion.current = null; };
  }, []);
  useEffect(() => {
    if (previousStop.current === active) return;
    previousStop.current = active;
    const motion = cloudMotion.current;
    if (!motion) return;
    gsap.killTweensOf(motion);
    const boost = gsap.timeline();
    boost.to(motion, { timeScale: 8, duration: .22, ease: 'power2.out' })
      .to(motion, { timeScale: 1, duration: 1.6, ease: 'power3.out' });
    return () => boost.kill();
  }, [active]);
  useEffect(() => { setActive(0); }, [tour.slug]);
  useLayoutEffect(() => {
    const el = track.current;
    const item = el?.children[active];
    if (item) el.scrollTo({left: item.offsetLeft - (el.clientWidth-item.offsetWidth)/2, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  }, [active, tour]);
  const arrow = (direction, extra) => <button type="button" aria-label={direction < 0 ? 'Previous stop' : 'Next stop'} disabled={direction < 0 ? active === 0 : active >= stops.length-1} onClick={()=>setActive(i=>Math.max(0,Math.min(stops.length-1,i+direction)))} className={`h-10 w-10 shrink-0 place-items-center border border-neutral-300 bg-transparent text-neutral-800 transition-colors hover:border-blue-500 hover:text-blue-700 disabled:opacity-30 ${extra}`}><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d={direction<0?'m15 6-6 6 6 6':'m9 6 6 6-6 6'} strokeLinecap="round" strokeLinejoin="round"/></svg></button>;
  return <div className="font-bitter">
    <header className="mb-3 flex items-center justify-between gap-3"><h2 className="font-frank text-2xl font-bold text-neutral-950">How your day unfolds</h2><span className="text-xs text-neutral-500">{stops.length} stops</span></header>
    <div className="relative mb-4 h-32 overflow-hidden rounded-lg bg-sky-400 text-white sm:h-36" aria-hidden="true">
      <div className="day-sky-layer absolute inset-0" style={{backgroundColor: palette[0]}} />
      <div className="day-sky-layer absolute inset-0" style={{backgroundColor: palette[1], maskImage: 'linear-gradient(to bottom, transparent, black)'}} />
      <div className="absolute inset-0 bg-gradient-to-t from-white/15 to-transparent" />
      <svg viewBox="0 0 600 110" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
        {Array.from({length:22},(_,i)=> <g key={i} transform={`translate(${18+(i*137)%564} ${8+(i*29)%65})`}><path className="day-star" d="M0 -3 Q0 0 3 0 Q0 0 0 3 Q0 0 -3 0 Q0 0 0 -3Z" fill="white" style={{transform:night?'scale(1)':'scale(0)',transitionDelay:`${(i%7)*45}ms`,animationDelay:`${i*0.19}s`}} /></g>)}
        <path d="M0 89 Q150 73 300 89 T600 89 V110 H0Z" fill="white" fillOpacity=".10" />
      </svg>
      <div className="absolute inset-x-9 top-2 h-20">
        <div className="day-sky-orb absolute top-0 h-14 w-14" style={{left:`${progress*100}%`,transform:`translate(-50%, ${28-28*4*progress*(1-progress)}px)`}}>
          <svg viewBox="0 0 64 64" width="56" height="56" className="block overflow-visible">
            <g className="day-sky-shape" style={{transform:night?'scale(0) rotate(120deg)':'scale(1) rotate(0deg)'}}>
              <circle cx="32" cy="32" r="23" fill="#fef3c7" fillOpacity=".22" />
              <g className="day-sun-rays">{Array.from({length:12},(_,i)=><path key={i} d="M32 3v7" transform={`rotate(${i*30} 32 32)`} stroke="#fef3c7" strokeWidth="3" strokeLinecap="round"/>)}</g>
              <circle cx="32" cy="32" r="16" fill="#fde68a"/><circle cx="28" cy="28" r="10" fill="#fef3c7" fillOpacity=".55"/>
            </g>
            <g className="day-sky-shape" style={{transform:night?'scale(1) rotate(0deg)':'scale(0) rotate(-100deg)'}}>
              <path d="M38 7A26 26 0 1 0 57 43 24 24 0 0 1 38 7Z" fill="#f8fafc"/>
              <circle cx="22" cy="35" r="4" fill="#cbd5e1"/><circle cx="29" cy="48" r="3" fill="#cbd5e1"/><circle cx="16" cy="24" r="2" fill="#cbd5e1"/>
            </g>
          </svg>
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-4 h-24 overflow-hidden" style={{opacity: night ? .22 : .72, transition: 'opacity 1s ease'}}>
        <div ref={cloudTrack} className="flex h-full w-[200%]">
          {[0, 1].map(copy => <svg key={copy} viewBox="0 0 600 100" preserveAspectRatio="none" className="h-full w-1/2 shrink-0" aria-hidden="true">
            {[[35,26,.65],[220,58,.85],[420,12,.55],[505,65,.45]].map(([x,y,scale],i) => <g key={i} transform={`translate(${x} ${y}) scale(${scale})`} fill="white">
              <path d="M0 24C-8 12 6 3 18 8C21-10 49-12 58 5C74-3 90 8 88 19C107 16 114 34 96 36H8C-2 36-6 29 0 24Z" />
            </g>)}
          </svg>)}
        </div>
      </div>
      <div className="absolute inset-x-3 bottom-2 flex items-center justify-between text-[10px] font-medium sm:text-xs"><span>7:30 AM</span><span className="font-semibold tabular-nums">{formatTimeWithPeriod(stop?.time) || 'Time on request'}</span><span>8 PM</span></div>
    </div>
    <div className="mb-2 flex items-center justify-center gap-3 sm:hidden">{arrow(-1,'grid')}<span className="text-xs tabular-nums">{active+1} / {stops.length}</span>{arrow(1,'grid')}</div>
    <div className="flex items-center gap-3">
      {arrow(-1,'hidden sm:grid')}
      <div ref={track} className="day-stop-track relative flex min-w-0 flex-1 overflow-x-auto snap-x snap-mandatory" aria-label="Tour stops">
        {stops.map((item,index)=><button key={`${item.id || item.name}-${index}`} type="button" aria-pressed={active===index} onClick={()=>setActive(index)} className={`group relative w-1/2 shrink-0 snap-center px-2 py-3 text-center sm:w-1/4 transition-colors duration-300 ${active===index?'bg-blue-50 text-blue-700':'text-neutral-700 hover:bg-neutral-100'}`}><span className={`mx-auto grid h-8 w-8 place-items-center text-xs font-semibold tabular-nums transition-transform duration-300 motion-safe:group-hover:-translate-y-0.5 ${active===index?'bg-blue-600 text-white':'bg-neutral-100 text-neutral-600'}`}>{String(index+1).padStart(2,'0')}</span><span className="mt-2 block text-xs font-semibold leading-snug">{item.name}</span>{item.time&&<span className="mt-1 block text-[11px] text-neutral-500">{formatTimeWithPeriod(item.time)}</span>}</button>)}
      </div>
      {arrow(1,'hidden sm:grid')}
    </div>
    <div className="mt-2 hidden text-center text-xs tabular-nums text-neutral-500 sm:block">{active+1} / {stops.length}</div>
    {stop && <div key={`${tour.slug}-${active}`} className="day-stop-detail mt-4 border-t border-neutral-200 px-2 pt-4 sm:px-14" aria-live="polite">
        <h3 className="text-sm font-semibold text-neutral-950">{stop.name} {stop.duration && <span className="ml-2 font-normal text-neutral-500">{stop.duration}</span>}</h3>
              {(stop.description || stop.note) && <p className="mt-1 max-w-3xl text-sm leading-relaxed text-neutral-600">{stop.description || stop.note}</p>}
              {stop.exactLocation && <div className="mt-3 text-xs leading-relaxed text-neutral-500">
                {stop.exactLocation.googleMapsUrl ? <a href={stop.exactLocation.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-blue-700 underline-offset-4 hover:underline">{stop.exactLocation.label || 'View location'} <span aria-hidden="true">↗</span></a> : <span className="font-semibold">{stop.exactLocation.label}</span>}
                {stop.exactLocation.address && <p>{stop.exactLocation.address}</p>}
              </div>}
              {stop.touristComments?.length > 0 && <div className="mt-3 space-y-2 border-l-2 border-neutral-200 pl-3 text-xs text-neutral-600">
                {stop.touristComments.slice(0, 2).map((comment, i) => <blockquote key={i}><p>“{comment.text}”</p><cite className="mt-1 block not-italic text-neutral-500">{[comment.name, comment.country].filter(Boolean).join(' · ')}</cite></blockquote>)}
              </div>}
    </div>}
    <style>{`
      .day-stop-track{scrollbar-width:none}.day-stop-track::-webkit-scrollbar{display:none}
      .day-sky-orb{transition:left .8s cubic-bezier(.22,.8,.25,1),transform .8s cubic-bezier(.22,.8,.25,1)}
      .day-sky-shape{transform-origin:32px 32px;transition:transform .65s cubic-bezier(.22,.8,.25,1)}
      .day-sky-layer{transition:background-color 1.25s cubic-bezier(.22,.8,.25,1)}
      .day-star{transition:transform .65s cubic-bezier(.22,.8,.25,1)}
      .day-sun-rays{transform-origin:32px 32px;animation:daySunSpin 32s linear infinite}
      @keyframes daySunSpin{to{transform:rotate(360deg)}}
      @keyframes dayDetailSlide{from{transform:translateY(5px)}to{transform:translateY(0)}}
      @media(prefers-reduced-motion:no-preference){.day-stop-detail{animation:dayDetailSlide .3s ease-out both}}
      @media(prefers-reduced-motion:reduce){.day-sky-orb,.day-sky-shape,.day-sky-layer,.day-star{transition:none}.day-sun-rays{animation:none}}
    `}</style>
  </div>;
}