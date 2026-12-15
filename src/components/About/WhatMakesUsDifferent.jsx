import React, {
  memo,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Link } from "react-router-dom";

// Default import — matches data/vehicles.js
import vehicles from "../../data/vehicles.js";
import PaystackSupported from "./PaystackSupported.jsx";
import { resolveTourImage } from "../../utils/ImageLoader";

// Shared dialog helpers (exported from GoalsGallery)
import {
  CloseIcon,
  useDialog,
  focusRing,
  hoverZoom,
} from "../../pages/Gallery.jsx";

gsap.registerPlugin(ScrollTrigger);

// ----- Data -----
// Pills are internal links (good for SEO + navigation). Point each `to` at the
// most specific tours URL you have, e.g. "/tours?category=hiking".
const chips = [
  { title: "Save more as a group!", isNew: false, to: "/tours" },
  { title: "Hiking Trails", isNew: true, to: "/tours" },
  { title: "Historical Locations", isNew: true, to: "/tours" },
];

// Four concrete, verifiable points (no generic adjectives).
const differencePoints = [
  {
    title: "Private tours on request",
    desc: "Want a tour just for your group? Ask us. Private tours are available on request at a fixed price.",
  },
  {
    title: "Pickup from your accommodation",
    desc: "Convenient pickup keeps every day simple, so you start each tour without the logistics.",
  },
  {
    title: "Group savings",
    desc: "Save more when you travel as a group, with pricing that rewards bigger bookings.",
  },
  {
    title: "Secure online booking",
    desc: "Book your group, pay securely online and receive manual confirmation from our team.",
  },
];

// ============================================================
// FLEET (computed once at module load)
// ============================================================

const fallbackFleetImages = [1, 2, 3, 4, 5].map(
  (n) => `/images/content/vehicles/${n}.webp`
);
const DEFAULT_DESC =
  "Comfortable Cape Frontier transport used for private and group tour operations.";

const pick = (v, keys) => {
  for (const k of keys) if (v?.[k]) return v[k];
  return null;
};

const toFleetItem = (v, i) => {
  const isStr = typeof v === "string";
  const fallbackTitle = `Cape Frontier vehicle ${i + 1}`;
  const rawImage = isStr
    ? v
    : pick(v, ["image", "img", "src", "photo", "cover"]) ||
      v?.images?.[0] ||
      v?.gallery?.[0];

  return {
    id: (!isStr && pick(v, ["id", "slug", "title", "name"])) || `vehicle-${i}`,
    // resolveTourImage may or may not know about public paths — fall back to
    // the raw path so the fleet grid never ends up empty.
    image: resolveTourImage(rawImage) || rawImage,
    title: isStr
      ? fallbackTitle
      : pick(v, ["title", "name", "model", "label"]) || fallbackTitle,
    description: isStr
      ? DEFAULT_DESC
      : pick(v, ["description", "desc", "summary", "note"]) || DEFAULT_DESC,
    capacity: isStr
      ? "Tour vehicle"
      : pick(v, ["capacity", "seats", "passengers", "type"]) || "Tour vehicle",
  };
};

const fleetSource =
  Array.isArray(vehicles) && vehicles.length ? vehicles : fallbackFleetImages;
let fleetItems = fleetSource.map(toFleetItem).filter((v) => v.image);
if (!fleetItems.length) fleetItems = fallbackFleetImages.map(toFleetItem);

const FleetCard = memo(({ vehicle, onOpen }) => (
  <button
    type="button"
    onClick={() => onOpen(vehicle)}
    className={`group w-[9.5rem] shrink-0 snap-start touch-manipulation overflow-hidden border border-neutral-200 bg-neutral-50 text-left transition hover:-translate-y-0.5 hover:border-blue-600 min-[400px]:w-[10.5rem] lg:w-auto ${focusRing}`}
  >
    <div className="h-24 overflow-hidden min-[400px]:h-28 lg:h-32">
      <img
        src={vehicle.image}
        alt={vehicle.title}
        loading="lazy"
        decoding="async"
        className={`h-full w-full object-cover transition-transform duration-500 ${hoverZoom}`}
      />
    </div>
    <div className="p-2.5 sm:p-3">
      <p className="truncate font-frank text-base font-bold leading-tight text-black">
        {vehicle.title}
      </p>
      <p className="mt-1 truncate font-bitter text-xs font-bold text-blue-700">
        {vehicle.capacity}
      </p>
    </div>
  </button>
));

const FleetModal = ({ vehicle, onClose }) => {
  useDialog((e) => e.key === "Escape" && onClose());
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={vehicle.title}
      className="gf-fade fixed mb-8 inset-0 z-[99999] flex items-center justify-center bg-black/80 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] sm:p-4"
      onClick={onClose}
    >
      {/* The card itself does not scroll, so the close button always stays put;
          only its content area scrolls on short screens. */}
      <div
        className="relative flex max-h-full w-full min-w-0 max-w-4xl flex-col overflow-hidden bg-white p-2 sm:p-3"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          autoFocus
          aria-label="Close fleet image"
          className={`absolute right-4 top-4 z-20 grid h-11 w-11 place-items-center rounded-full bg-black/70 text-white transition hover:bg-black sm:h-10 sm:w-10 ${focusRing}`}
        >
          <CloseIcon />
        </button>

        <div className="min-h-0 overflow-y-auto overscroll-contain">
          <img
            src={vehicle.image}
            alt={vehicle.title}
            className="max-h-[50dvh] w-full object-contain sm:max-h-[64dvh]"
          />
          <div className="p-3 sm:p-4">
            <h3 className="font-frank text-2xl font-bold leading-none text-black sm:text-3xl">
              {vehicle.title}
            </h3>
            <p className="mt-1.5 font-bitter text-sm font-bold text-blue-700">
              {vehicle.capacity}
            </p>
            <p className="mt-3 max-w-2xl font-bitter text-sm leading-relaxed text-black/80 sm:text-base">
              {vehicle.description}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

// ----- Helper: Animated Words -----
const AnimatedWords = ({ text }) => {
  const words = text.split(" ");
  return (
    <span aria-label={text}>
      {words.map((word, index) => (
        <React.Fragment key={`${word}-${index}`}>
          <span className="inline-block overflow-hidden align-bottom pb-[0.18em]">
            <span className="wmud-word inline-block will-change-transform">
              {word}
            </span>
          </span>
          {index !== words.length - 1 && " "}
        </React.Fragment>
      ))}
    </span>
  );
};

const FeatureIcon = ({ index }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-8 w-8 text-neutral-900 transition-transform duration-300 group-hover:-translate-y-1">
    {[
      <g key="private"><circle cx="12" cy="8" r="3"/><path d="M5 21v-3a7 7 0 0 1 14 0v3"/></g>,
      <g key="pickup"><path d="m3 15 2-6h14l2 6v5h-3v-2H6v2H3zM3 15h18M7 15h1m8 0h1"/></g>,
      <g key="group"><circle cx="12" cy="7" r="3"/><path d="M6 21v-3a6 6 0 0 1 12 0v3M5 5a3 3 0 0 0 0 6m14-6a3 3 0 0 1 0 6M2 19v-3a4 4 0 0 1 3-4m17 7v-3a4 4 0 0 0-3-4"/></g>,
      <g key="secure"><rect x="5" y="10" width="14" height="11" rx="1"/><path d="M8 10V6a4 4 0 0 1 8 0v4m-7 5 2 2 4-4"/></g>,
    ][index]}
  </svg>
);

// ----- Main Component -----
const WhatMakesUsDifferent = () => {
  const pageRef = useRef(null);
  const headerRef = useRef(null);

  const [fleetVehicle, setFleetVehicle] = useState(null);
  const openFleet = useCallback((v) => setFleetVehicle(v), []);
  const closeFleet = useCallback(() => setFleetVehicle(null), []);

  // ----- GSAP ANIMATIONS -----
  // Opacity (not autoAlpha) is used on purpose: autoAlpha also sets
  // visibility:hidden, which can make crawlers discount the links and copy.
  useLayoutEffect(() => {
    if (!pageRef.current) return undefined;

    const lenis = window.lenis;
    const syncLenis = () => ScrollTrigger.update();

    if (lenis?.on) {
      lenis.on("scroll", syncLenis);
    }

    const ctx = gsap.context(() => {
      const words = gsap.utils.toArray(".wmud-word");
      const pills = gsap.utils.toArray(".wmud-pill");
      const newBubbles = gsap.utils.toArray(".new-tour-bubble");
      const diffCards = gsap.utils.toArray(".diff-card");
      const isTouch =
        window.matchMedia("(pointer: coarse)").matches ||
        window.innerWidth < 768;
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      if (reduceMotion) {
        gsap.set(
          [
            ...words,
            ...pills,
            ...newBubbles,
            ...diffCards,
            ".wmud-subcopy",
          ],
          {
            y: 0,
            yPercent: 0,
            x: 0,
            scale: 1,
            rotate: 0,
            opacity: 1,
          }
        );
        return;
      }

      gsap.set(words, { yPercent: 115 });
      gsap.set(".wmud-subcopy", { y: 24, opacity: 0 });
      gsap.set(pills, {
        y: 22,
        scale: 0.86,
        rotate: -2,
        opacity: 0,
        transformOrigin: "center center",
      });
      gsap.set(newBubbles, {
        scale: 0,
        rotate: 12,
        opacity: 0,
        transformOrigin: "center center",
      });

      const introTl = gsap.timeline({
        scrollTrigger: {
          trigger: headerRef.current,
          start: "top 75%",
          end: "bottom 35%",
          scrub: 0.8,
          invalidateOnRefresh: true,
        },
      });

      introTl
        .to(words, { yPercent: 0, stagger: 0.045, ease: "none" })
        .to(".wmud-subcopy", { y: 0, opacity: 1, ease: "none" }, ">-0.05")
        .to(
          pills,
          {
            y: 0,
            scale: 1,
            rotate: 0,
            opacity: 1,
            stagger: 0.08,
            ease: "none",
          },
          ">"
        )
        .to(
          newBubbles,
          { scale: 1, rotate: 0, opacity: 1, stagger: 0.08, ease: "none" },
          ">-0.05"
        );

      let pillPulsePlayed = false;
      ScrollTrigger.create({
        trigger: headerRef.current,
        start: "bottom 36%",
        once: true,
        onEnter: () => {
          if (pillPulsePlayed) return;
          pillPulsePlayed = true;
          gsap
            .timeline()
            .to(pills, {
              backgroundColor: "#dbeafe",
              boxShadow:
                "none",
              scale: 1.08,
              y: -3,
              stagger: 0.06,
              duration: 0.24,
              ease: "power2.out",
            })
            .to(pills, {
              backgroundColor: "#ffffff",
              boxShadow: "none",
              scale: 1,
              y: 0,
              stagger: 0.04,
              duration: 0.28,
              ease: "power2.out",
            });
        },
      });

      gsap.fromTo(
        diffCards,
        { y: isTouch ? 16 : 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          stagger: isTouch ? 0.05 : 0.09,
          duration: isTouch ? 0.32 : 0.46,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".diff-grid",
            start: "top 86%",
            once: true,
          },
        }
      );

      requestAnimationFrame(() => ScrollTrigger.refresh());
    }, pageRef);

    return () => {
      ctx.revert();
      if (lenis?.off) {
        lenis.off("scroll", syncLenis);
      }
    };
  }, []);

  // ----- JSX -----
  return (
    <section
      ref={pageRef}
      className="relative z-20 w-full overflow-hidden bg-white pt-16 sm:pt-20"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 sm:px-6 lg:px-8">
        {/* HEADER */}
        <div
          ref={headerRef}
          className="relative z-30 mx-auto flex w-full max-w-4xl flex-col items-center gap-6 text-center"
        >

          <h2 className="font-frank text-4xl font-medium leading-[1.12] tracking-tight text-black sm:text-5xl lg:text-6xl">
            <AnimatedWords text="Why book Cape Town tours with Cape Frontier" />
          </h2>
          <p className="wmud-subcopy max-w-2xl font-bitter text-base leading-relaxed text-gray-600 sm:text-lg">
            Private tours on request, group savings, convenient pickup and
            secure online booking, all from a local Cape Town team.
          </p>
        </div>

        {/* PILLS (internal links) */}
        <div className="wmud-pill-wrap relative z-10 flex flex-wrap justify-center gap-4">
          {chips.map((item) => (
            <Link
              key={item.title}
              to={item.to}
              className="wmud-pill relative inline-block border border-neutral-200 bg-white px-5 py-2.5 font-bitter text-sm font-medium text-black transition-colors will-change-transform hover:border-blue-600 hover:text-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
            >
              {item.title}
              {item.isNew && (
                <span className="new-tour-bubble absolute -right-3 -top-3 bg-blue-700 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-white">
                  New tour
                </span>
              )}
            </Link>
          ))}
        </div>

        {/* FOUR POINTS */}
        <div className="diff-grid relative z-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {differencePoints.map((item, index) => (
            <div
              key={item.title}
              className="diff-card group min-w-0 border border-neutral-200 bg-neutral-50 p-5 transition-colors duration-300 hover:border-blue-600 hover:bg-white"
            >
              <FeatureIcon index={index} />
              <h3 className="mt-5 font-frank text-xl font-medium leading-snug text-black">
                {item.title}
              </h3>
              <p className="mt-2 font-bitter text-sm leading-relaxed text-gray-600">
                {item.desc}
              </p>
            </div>
          ))}
        </div>

<PaystackSupported />

        <div className="hero-gradient-bl grid w-full grid-cols-1 divide-y divide-white/20 px-4 text-white sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-0">
          {[
            { text: "Pick-up points within a 4 km radius", path: "M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z M12 10m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0" },
            { text: "Shared tours", path: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 7m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0 M22 21v-2a4 4 0 0 0-3-4 M16 3a4 4 0 0 1 0 8" },
            { text: "Private tours on request", path: "M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4" },
          ].map(({ text, path }) => (
            <div key={text} className="flex min-w-0 items-center justify-center gap-2 px-3 py-3 text-center sm:py-4">
              <svg aria-hidden="true" className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg>
              <span className="font-frank text-sm font-medium leading-snug">{text}</span>
            </div>
          ))}
        </div>

        {/* Fleet */}
        <section className="mx-auto mt-3 w-full min-w-0 max-w-6xl overflow-hidden border-t border-neutral-200 bg-white p-3 [contain-intrinsic-size:auto_22rem] [content-visibility:auto] sm:mt-4 sm:p-5">
          <div className="mb-4 flex flex-col gap-2 sm:mb-5 sm:flex-row sm:items-end sm:justify-between">
            <h3 className="font-frank text-2xl font-bold leading-none text-black sm:text-3xl">
              Our fleet
            </h3>
            <p className="max-w-sm text-left font-bitter text-xs leading-relaxed text-black/70">
              Vehicles are matched to the route, group size and needs of each
              booking.
            </p>
          </div>

          {/* On phones the strip runs edge to edge inside the card (negative margin
              + matching padding) so cards slide off the screen edge naturally. */}
          <div className="-mx-3 flex snap-x touch-pan-x [contain:inline-size] gap-2.5 overflow-x-auto overscroll-x-contain scroll-px-3 px-3 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:-mx-5 sm:scroll-px-5 sm:px-5 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
            {fleetItems.map((v) => (
              <FleetCard key={v.id} vehicle={v} onOpen={openFleet} />
            ))}
          </div>
        </section>

        {fleetVehicle && (
          <FleetModal vehicle={fleetVehicle} onClose={closeFleet} />
        )}
      </div>
    </section>
  );
};

export default WhatMakesUsDifferent;