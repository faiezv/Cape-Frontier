import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { site } from "../utils/siteConfig.js";

// SEO
import Seo from "../components/Seo.jsx";

import Hero from "../components/Hero.jsx";
import About from "../components/About/About.jsx";
import Stories from "../components/Stories/Stories.jsx";

import SiteFooter from "../components/SiteFooter.jsx";

gsap.registerPlugin(ScrollTrigger);

const isTouchDevice = () => {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(pointer: coarse)").matches ||
    "ontouchstart" in window ||
    navigator.maxTouchPoints > 0
  );
};

const Home = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const pageRef = useRef(null);
  const heroRef = useRef(null);
  const aboutRef = useRef(null);
  // ---------- HASH OVERRIDE ----------
  useEffect(() => {
    if (location.hash) {
      window.history.replaceState(
        null,
        "",
        location.pathname + location.search,
      );
      window.scrollTo(0, 0);
      if (window.lenis) {
        window.lenis.scrollTo(0, { immediate: true, force: true });
      }
      requestAnimationFrame(() => ScrollTrigger.refresh(true));
    }
  }, [location]);

  // ---------- SCROLL-TO-SECTION FROM location.state ----------
  useEffect(() => {
    const scrollTarget = location.state?.scrollTo;
    if (!scrollTarget || !window.lenis) return undefined;

    const timer = window.setTimeout(() => {
      if (scrollTarget === "top") {
        window.lenis.scrollTo(0, { immediate: true, force: true });
      } else {
        const element = document.getElementById(scrollTarget);
        if (element) {
          const y = element.getBoundingClientRect().top + window.scrollY;
          window.lenis.scrollTo(y, { immediate: true, force: true });
        }
      }
      window.requestAnimationFrame(() => ScrollTrigger.refresh(true));
      navigate(location.pathname + location.search, {
        replace: true,
        state: {},
      });
    }, 700);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);

  // ---------- REFRESH ONCE TOURS' LAYOUT ACTUALLY SETTLES ----------
  useEffect(() => {
    const onStable = () => ScrollTrigger.refresh(true);
    window.addEventListener("tours:stable", onStable);
    return () => window.removeEventListener("tours:stable", onStable);
  }, []);

  // ---------- HERO & ABOUT ANIMATIONS (DELAYED PIN) ----------
  const [heroReady, setHeroReady] = useState(false);

  useEffect(() => {
    let created = false;
    let cancelled = false;
    let ctx = null;

    const createPin = () => {
      if (created || cancelled) return;
      created = true;

      try {
        const heroEl = heroRef.current;
        const aboutEl = aboutRef.current;
        if (!heroEl || !aboutEl) return; // finally still reveals the page

        const touchDevice = isTouchDevice();

        // gsap.context records everything created inside it so revert()
        // can kill the ScrollTrigger, remove the pin-spacer and restore
        // inline styles on unmount.
        ctx = gsap.context(() => {
          const getHeroScrollDistance = () => {
            const heroHeight = heroEl.offsetHeight || 0;
            const visualHeight = window.visualViewport?.height || 0;
            const windowHeight = window.innerHeight || 0;
            return Math.max(heroHeight, visualHeight, windowHeight, 1);
          };

          // Only About moves as a whole. The hero itself is never scaled.
          gsap.set(aboutEl, {
            y: 40,
            force3D: true,
            backfaceVisibility: "hidden",
            willChange: "transform",
          });

          const tl = gsap.timeline({
            scrollTrigger: {
              id: "home-hero-pin-curtain",
              trigger: heroEl,
              start: "top top",
              end: () =>
                `+=${Math.round(
                  getHeroScrollDistance() * (touchDevice ? 1.15 : 1),
                )}`,
              scrub: touchDevice ? 0.55 : 0.3,
              pin: heroEl,
              pinSpacing: false,
              anticipatePin: touchDevice ? 0 : 1,
              invalidateOnRefresh: true,
              refreshPriority: 5,
              onRefresh: (self) => {
                if (window.scrollY <= 2) self.animation?.progress(0);
              },
            },
          });

          // About rises into place: this is the "curtain".
          tl.to(aboutEl, { y: 0, force3D: true, ease: "none" }, 0);
        }, pageRef);

        ScrollTrigger.refresh(true);
      } catch (err) {
        console.error("[Home] hero pin setup failed:", err);
      } finally {
        // Never leave the page hidden, whatever happened above.
        if (!cancelled) setHeroReady(true);
      }
    };

    const onLayoutStable = () => createPin();

    // The event may already have fired before Home mounted (dev mode,
    // lazy routes). App.jsx records that in window.__layoutStable.
    if (window.__layoutStable) {
      createPin();
    } else {
      window.addEventListener("app:layout-stable", onLayoutStable, {
        once: true,
      });
    }

    // Safety net
    const fallback = setTimeout(createPin, 3000);

    return () => {
      cancelled = true;
      window.removeEventListener("app:layout-stable", onLayoutStable);
      clearTimeout(fallback);
      ctx?.revert(); // kills the pin and restores the DOM React expects
    };
  }, []);

  // ---------- RENDER ----------
  return (
    <>
      <Seo
        title={site.homeTitle}
        description={site.homeDescription}
        path="/"
        regionalTag={false}
      />
      <div
        ref={pageRef}
        className="relative flex flex-col overflow-x-hidden bg-white text-white"
      >
        <section
          id="home"
          ref={heroRef}
          className={`relative z-10 overflow-hidden transition-opacity duration-200 ${
            heroReady ? "opacity-100" : "opacity-0"
          }`}
        >
          <Hero />
        </section>


        <section id="stories" className="relative z-26">
          <Stories />
        </section>
        <section
          id="about"
          ref={aboutRef}
          className={`relative z-20  rounded-t-[2rem] bg-white text-black transition-opacity duration-200 ${
            heroReady ? "opacity-100" : "opacity-0"
          }`}
        >
          <About />
        </section>


        <section id="contact" className="relative z-26">
          <SiteFooter />
        </section>


      </div>
    </>
  );
};

export default Home;