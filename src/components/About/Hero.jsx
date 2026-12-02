import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Link } from "react-router-dom";

import { site } from "../../utils/siteConfig.js";

import slide1 from "/src/assets/images/content/random/1.webp";
import slide5 from "/src/assets/images/content/random/5.webp";
import slide6 from "/src/assets/images/content/random/7.webp";

// -----------------------------------------------------------------------------
// Per-site copy
// -----------------------------------------------------------------------------
const COPY = {
  coza: {
    slides: [
      {
        title: "Explore Cape Town, the local way.",
        desc: "Discover Cape Town and beyond with guided tours, local expertise and transparent pricing in rand.",
      },
      {
        title: "From coastal roads to the Winelands.",
        desc: "Explore iconic landmarks, hidden gems and scenic routes across the Western Cape, with convenient pickup and easy booking.",
      },
      {
        title: "Good trips start with good people.",
        desc: "Travel with a local team that puts your experience first, with personal service and support whenever you need it.",
      },
    ],
    mobileDesc:
      "Explore Cape Town and the Western Cape with local guides, scenic routes and straightforward booking.",
    intro: {
      title: "Cape Town tours with dedicated, personal service.",
      body: "Our Cape Town team combines local expertise with tailored experiences and dedicated service. Private tours are available on request at a fixed price in rand, with convenient pickup and support from our team.",
    },
  },

  com: {
    slides: [
      {
        title: "Your South African adventure starts here.",
        desc: "Discover Cape Town and the Western Cape with guided experiences planned by our local team, before you even arrive.",
      },
      {
        title: "Discover South Africa beyond the ordinary.",
        desc: "From breathtaking coastlines to the Winelands, explore unforgettable destinations with comfort, flexibility and local insight.",
      },
      {
        title: "Travel with confidence, from arrival to return.",
        desc: "Our Cape Town team is here to help you plan, book and make the most of your journey, with support before and during your stay.",
      },
    ],
    mobileDesc:
      "Plan your Cape Town adventure with local guides, scenic experiences and support from our team before you arrive.",
    intro: {
      title: "Guided Cape Town tours, planned before you arrive.",
      body: "Our Cape Town team offers pre-trip planning assistance, local knowledge and secure online payments. Private tours are available on request at a fixed price, so your Western Cape trip is organised before you land.",
    },
  },
};

const isZA = site.key === "coza";
const copy = isZA ? COPY.coza : COPY.com;

const slideImages = [slide1, slide5, slide6];

const exploreSlides = copy.slides.map((item, index) => ({
  ...item,
  img: slideImages[index],
}));

// Static SEO structure: slide 1 is the H1 + lead paragraph, slides 2 and 3
// become H2 articles. Every word is in the DOM on first render (SSG-safe).
const [leadSlide, ...articleSlides] = exploreSlides;

const IMAGE_ROTATE_MS = 7000;

// H1 breaks after the first comma ("Explore Cape Town," / "the local way.").
// Spans keep a trailing space so the text still reads as one sentence to crawlers.
const h1Parts = leadSlide.title.includes(", ")
  ? [
      `${leadSlide.title.split(", ")[0]},`,
      leadSlide.title.split(", ").slice(1).join(", "),
    ]
  : [leadSlide.title];

const ArrowIcon = ({ className = "h-4 w-4" }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M5 12h14" />
    <path d="m13 6 6 6-6 6" />
  </svg>
);

const prefersReducedMotion = () => {
  if (typeof window === "undefined") return true;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
};

// -----------------------------------------------------------------------------
// Hero
// -----------------------------------------------------------------------------
const Hero = () => {
  const sectionRef = useRef(null);
  const frameRef = useRef(null);
  const mediaRef = useRef(null);
  const dimRef = useRef(null);
  const [slideIndex, setSlideIndex] = useState(0);

  const scrollToSection = useCallback((primaryId, fallbackId = null) => {
    const target =
      document.getElementById(primaryId) ||
      (fallbackId ? document.getElementById(fallbackId) : null);
    if (!target) return;
    const y = target.getBoundingClientRect().top + window.scrollY;
    if (window.lenis) {
      window.lenis.scrollTo(y, { duration: 0.85, force: true });
      return;
    }
    window.scrollTo({ top: y, behavior: "smooth" });
  }, []);

  const scrollToContact = useCallback(() => {
    scrollToSection("contact");
  }, [scrollToSection]);

  // Image crossfade (text is static, so only the picture rotates)
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const id = window.setInterval(
      () => setSlideIndex((current) => (current + 1) % exploreSlides.length),
      IMAGE_ROTATE_MS,
    );
    return () => window.clearInterval(id);
  }, []);

  // Scrubbed scroll: side padding 20rem -> 4rem, image dims, slight settle
  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const section = sectionRef.current;
    const frame = frameRef.current;
    const media = mediaRef.current;
    const dim = dimRef.current;
    if (!section || !frame || !media || !dim) return undefined;

    const mm = gsap.matchMedia();

    mm.add(
      {
        xl: "(min-width: 1280px)",
        lg: "(min-width: 1024px) and (max-width: 1279px)",
        md: "(min-width: 640px) and (max-width: 1023px)",
        reduce: "(prefers-reduced-motion: reduce)",
      },
      (ctx) => {
        const { xl, lg, md, reduce } = ctx.conditions;

        // Start / end side padding per breakpoint (20rem -> 4rem on desktop)
        const from = xl ? "20rem" : lg ? "12rem" : md ? "5rem" : "1rem";
        const to = xl ? "4rem" : lg ? "3rem" : md ? "1.5rem" : "0.5rem";

        if (reduce) {
          gsap.set(frame, { paddingLeft: to, paddingRight: to });
          gsap.set(dim, { opacity: 0.45 });
          return undefined;
        }

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: section,
            start: 0,
            end: () => `+=${window.innerHeight * 0.7}`,
            scrub: 0.6,
            invalidateOnRefresh: true,
          },
        });

        tl.fromTo(
          frame,
          { paddingLeft: from, paddingRight: from },
          { paddingLeft: to, paddingRight: to },
          0,
        )
          .fromTo(dim, { opacity: 0.3 }, { opacity: 0.6 }, 0)
          .fromTo(media, { scale: 1.06 }, { scale: 1 }, 0);

        return undefined;
      },
    );

    return () => mm.revert();
  }, []);

  return (
    <section ref={sectionRef} className="relative z-20 w-full">
      {/* ---------------------------------------------------------------- */}
      {/* Image frame — padding is scrubbed by GSAP (classes = SSR start)  */}
      {/* ---------------------------------------------------------------- */}
      <div
        ref={frameRef}
        className="w-full px-4 pt-4 sm:px-[5rem] lg:px-[12rem] xl:px-[20rem]"
      >
        <div className="relative h-[68svh] min-h-[440px] w-full overflow-hidden rounded-3xl bg-neutral-900 shadow-[0_16px_40px_rgba(0,0,0,0.14)] lg:min-h-[500px]">
          <div ref={mediaRef} className="absolute inset-0 will-change-transform">
            {exploreSlides.map((item, index) => (
              <img
                key={item.img}
                src={item.img}
                alt={item.title}
                loading={index === 0 ? "eager" : "lazy"}
                fetchPriority={index === 0 ? "high" : "auto"}
                decoding="async"
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
                  index === slideIndex ? "opacity-100" : "opacity-0"
                }`}
              />
            ))}
          </div>

          {/* Scroll dimmer */}
          <div
            ref={dimRef}
            className="pointer-events-none absolute inset-0 bg-black"
            style={{ opacity: 0.3 }}
            aria-hidden="true"
          />

          {/* Centered copy: the page H1 */}
          <div className="absolute inset-0 flex items-center justify-center px-6">
            <div className="w-full max-w-[36rem] text-center">
              <h1 className="font-bitter text-3xl font-bold leading-[1.12] tracking-tight text-white drop-shadow-[0_2px_16px_rgba(0,0,0,0.35)] sm:text-4xl lg:text-5xl">
                {h1Parts.map((part, i) => (
                  <span key={part} className="block">
                    {part}
                    {i < h1Parts.length - 1 ? " " : ""}
                  </span>
                ))}
              </h1>
              <p className="mx-auto mt-4 max-w-md font-mont text-sm leading-relaxed text-white/85 sm:text-base">
                {copy.mobileDesc}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={scrollToContact}
                  className="inline-flex items-center rounded-xl border-2 border-black bg-white px-5 py-3 font-mont text-sm font-semibold text-black transition hover:bg-neutral-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-6 sm:py-3.5 sm:text-base"
                >
                  <span>Contact us</span>
                </button>

                <Link
                  to="/tours"
                  className="hero-gradient-bl inline-flex items-center gap-2 rounded-xl px-5 py-3 font-mont text-sm font-semibold text-white transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-6 sm:py-3.5 sm:text-base"
                >
                  <span>Start your journey</span>
                  <ArrowIcon />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6 lg:px-8">
        {/* Standfirst between image and columns (keyword-rich H2, centered) */}
        <div className="mx-auto mt-10 max-w-2xl text-center sm:mt-14">
          <h2 className="font-bitter text-2xl font-bold leading-tight tracking-tight text-neutral-950 sm:text-3xl">
            {copy.intro.title}
          </h2>
          <p className="mt-3 font-mont text-base leading-relaxed text-neutral-700">
            {copy.intro.body}
          </p>
        </div>

        {/* ---------------------------------------------------------------- */}
        {/* Newspaper columns (all SEO copy lives here, statically rendered) */}
        {/* ---------------------------------------------------------------- */}
        <div className="mt-10 border-t-2 border-black pt-6 sm:mt-14">
          <div className="grid gap-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-black/15">
            <article className="md:pr-8">
              <p className="font-mont text-[15px] leading-[1.75] text-neutral-800 first-letter:float-left first-letter:mr-2 first-letter:font-bitter first-letter:text-5xl first-letter:font-bold first-letter:leading-[0.85] md:text-justify md:hyphens-auto">
                {leadSlide.desc}
              </p>
            </article>

            {articleSlides.map((item, index) => (
              <article
                key={item.title}
                className={`border-t border-black/15 pt-8 md:border-t-0 md:pt-0 ${
                  index === 0 ? "md:px-8" : "md:pl-8"
                }`}
              >
                <h2 className="font-bitter text-xl font-bold leading-snug tracking-tight text-neutral-950">
                  {item.title}
                </h2>
                <p className="mt-3 font-mont text-[15px] leading-[1.75] text-neutral-700 md:text-justify md:hyphens-auto">
                  {item.desc}
                </p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;