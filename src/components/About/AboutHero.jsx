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
const AboutHero = () => {
  const sectionRef = useRef(null);
  const frameRef = useRef(null);
  const dimRef = useRef(null);
  const detailsRef = useRef(null);
  const [slideIndex, setSlideIndex] = useState(0);

  const scrollToSection = useCallback((primaryId, fallbackId = null) => {
    const target =
      document.getElementById(primaryId) ||
      (fallbackId ? document.getElementById(fallbackId) : null);
    if (!target) return;
    const y = target.getBoundingClientRect().top + window.scrollY - (primaryId === "about-hero-details" ? 112 : 0);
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

  // Inset the image as scrolling completes, without resizing or scaling it.
  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const section = sectionRef.current;
    const frame = frameRef.current;
    const dim = dimRef.current;
    if (!section || !frame || !dim) return undefined;

    const mm = gsap.matchMedia();
    mm.add({ all: "(min-width: 0px)", reduce: "(prefers-reduced-motion: reduce)" }, (ctx) => {
      const inset = () => Math.min(frame.clientWidth * (window.innerWidth < 640 ? 0.04 : 0.06), 160);
      const finalClip = () => `inset(0px ${inset()}px 0px ${inset()}px)`;
      if (ctx.conditions.reduce) {
        gsap.set(frame, { clipPath: finalClip() });
        gsap.set(dim, { opacity: 0.45 });
        return;
      }
      gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: frame,
          start: "top 95%",
          end: "top 25%",
          scrub: true,
          invalidateOnRefresh: true,
        },
      })
        .fromTo(frame, { clipPath: "inset(0px 0px 0px 0px)" }, { clipPath: finalClip }, 0)
        .fromTo(dim, { opacity: 0.3 }, { opacity: 0.6 }, 0);
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={sectionRef} className="relative z-20 w-full !mt-0 !pt-0">
      <style>{`
        @keyframes aboutHeroShine { 0% { transform: translateX(-150%) skewX(-24deg); } 68%, 100% { transform: translateX(550%) skewX(-24deg); } }
        @keyframes aboutHeroArrow { from { transform: translateY(-2px); } to { transform: translateY(4px); } }
        @media (prefers-reduced-motion: reduce) { .about-hero-shine, .about-hero-arrow { animation: none !important; } }
      `}</style>
      <a
        href="#about-hero-details"
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          if (!detailsRef.current) return;
          e.preventDefault();
          scrollToSection("about-hero-details");
        }}
        className="relative z-30 flex w-full min-w-0 items-center justify-center overflow-hidden border-t border-white/10 bg-[linear-gradient(90deg,#002dcb_0%,#0938ef_50%,#002dcb_100%)] px-4 py-3 font-frank text-sm font-medium text-white/95 shadow-[0_-8px_30px_rgba(0,0,0,0.16)] backdrop-blur-md sm:py-4 sm:text-base md:text-lg"
      >
        <span aria-hidden="true" className="about-hero-shine pointer-events-none absolute inset-y-0 left-[-30%] w-[26%] bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.24),transparent)]" style={{ animation: "aboutHeroShine 3.4s linear infinite" }} />
        <span className="relative z-10 flex min-w-0 items-center justify-center gap-3 text-center leading-snug sm:gap-6">
          Explore beyond the ordinary.
          <svg aria-hidden="true" className="about-hero-arrow h-5 w-5 shrink-0" style={{ animation: "aboutHeroArrow 0.95s ease-in-out infinite alternate" }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="m6 9 6 6 6-6" /></svg>
        </span>
      </a>
      {/* ---------------------------------------------------------------- */}
      {/* Image frame — fixed dimensions, scroll-driven clipping  */}
      {/* ---------------------------------------------------------------- */}
      <div
        ref={frameRef}
        className="mt-6 w-full sm:mt-10"
        style={{ clipPath: "inset(0px)" }}
      >
        <div className="relative flex min-h-[max(440px,68svh)] w-full items-center justify-center overflow-hidden bg-neutral-900 lg:min-h-[max(500px,68svh)]">
          <div className="absolute inset-0">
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
          <div className="relative z-10 flex w-full items-center justify-center px-[max(2rem,9vw)] py-12 sm:py-16">
            <div className="w-full min-w-0 max-w-4xl text-center">
              <h1 className="font-frank text-[clamp(1.85rem,4.5vw,4.5rem)] font-semibold leading-[1.12] tracking-[-0.025em] text-white [overflow-wrap:anywhere]">
                {h1Parts.map((part, i) => (
                  <span key={part} className="block">
                    {part}
                    {i < h1Parts.length - 1 ? " " : ""}
                  </span>
                ))}
              </h1>
              <p className="mx-auto mt-5 max-w-xl font-bitter text-sm leading-relaxed text-white sm:text-base">
                {copy.mobileDesc}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={scrollToContact}
                  className="inline-flex items-center rounded-full border border-white bg-white px-5 py-3 font-bitter text-sm font-semibold text-black transition hover:bg-neutral-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-6 sm:py-3.5 sm:text-base"
                >
                  <span>Contact us</span>
                </button>

                <Link
                  to="/tours"
                  className="hero-gradient-bl inline-flex items-center gap-2 rounded-full px-5 py-3 font-bitter text-sm font-semibold text-white transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-6 sm:py-3.5 sm:text-base"
                >
                  <span>Start your journey</span>
                  <ArrowIcon />
                </Link>
              </div>
            </div>
          </div>
        </div>

      </div>

      <div id="about-hero-details" ref={detailsRef} className="mx-auto w-full max-w-6xl scroll-mt-28 p-4 my-12">
        <div className="grid items-start gap-5 lg:grid-cols-2 lg:gap-14">
          <h2 className="min-w-0 max-w-2xl font-frank text-3xl font-semibold leading-[1.15] tracking-[-0.035em] text-neutral-950 sm:text-4xl lg:text-5xl">
            {copy.intro.title}
          </h2>
          <p className="font-bitter text-sm leading-[1.8] text-neutral-700 sm:text-base">
            {copy.intro.body}
          </p>
        </div>
        <div className="hero-gradient-bl mt-8 h-[3px] w-full lg:mt-12" aria-hidden="true" />
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-4">
          {[leadSlide, ...articleSlides].map((item, index) => (
            <article key={item.title} className="group relative flex min-w-0 flex-col overflow-hidden border border-neutral-200 bg-neutral-50 p-5 transition-colors duration-300 hover:border-blue-600/50 hover:bg-white sm:p-7">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-4 h-8 w-8 text-neutral-900 transition-transform duration-500 ease-out motion-safe:group-hover:-translate-y-1">
                {index === 0 ? <><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/></> : index === 1 ? <><path d="m2 19 7-12 4 7 3-5 6 10H2Z"/><path d="m7 10 2 2 2-2"/></> : <><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v2"/></>}
              </svg>
              <h2 className="mb-3 font-frank text-xl font-semibold leading-[1.2] tracking-tight text-neutral-950 sm:text-2xl">{item.title}</h2>
              <p className="font-bitter text-sm leading-[1.8] text-neutral-700 sm:text-base">{item.desc}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default AboutHero;