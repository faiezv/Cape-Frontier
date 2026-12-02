import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

import Hero from '../About/Hero.jsx'
import TestimonialsSection from './TestimonialsSection'
import reviews from '../../data/reviews.js'
import tours from '../../data/tours.js'
import ContactPlatforms from '../ContactPlatforms.jsx'

// Import image resolver
import { resolveImage } from '../../utils/ImageLoader.js'

// Import icons directly (assuming they are in src/assets/icons/)
import quoteGreenIcon from '/public/icons/quote-green.png'

gsap.registerPlugin(ScrollTrigger)

// ============================================================
// 0. BACKDROP + TOUR LINK SETTINGS
// ============================================================

// How far down the quote card the backdrop starts (0 = top, 0.5 = halfway, 1 = bottom)
const BACKDROP_START = 0.5

// Where a tour page lives. The tour is matched by title in tours.js and the
// link becomes `${TOUR_PATH_PREFIX}/${tour.slug || tour.id}`.
// Change this prefix if your tour pages use a different route.
const TOUR_PATH_PREFIX = '/tours'

// Distance from `el` to `ancestor`, using offsetTop so GSAP transforms don't skew it
const offsetWithin = (el, ancestor) => {
  let y = 0
  let node = el
  while (node && node !== ancestor) {
    y += node.offsetTop
    node = node.offsetParent
  }
  return y
}

// ============================================================
// 1. STORY MEDIA + REVIEW HELPERS
// ============================================================

const storyImagesRaw = [
  '/images/tours/hiking/platteklip/1.webp',
  '/images/tours/hiking/platteklip/3.webp',
  '/images/tours/historical/robben-island/1.webp',
]

// Resolve the story images once
const storyImages = storyImagesRaw.map(resolveImage)

const fallbackTestimonial = {
  text:
    "The most incredible experience of my life. Cape Town's beauty from the ocean was breathtaking. The guides were professional and kind.",
  title: 'A memorable Cape Town experience',
  tour: 'Cape Town tours',
  name: 'Sarah Johnson',
  country: 'USA',
  date: 'March 2024',
  rating: 5,
}

const getLatestReview = () => {
  if (!Array.isArray(reviews) || reviews.length === 0) return fallbackTestimonial

  const latest = reviews[reviews.length - 1]

  return {
    text:
      latest.desc ||
      latest.review ||
      latest.mainReview ||
      latest.text ||
      fallbackTestimonial.text,
    title:
      latest.title ||
      latest.tourTitle ||
      latest.tourName ||
      fallbackTestimonial.title,
    // The tour the review was written for (shown in the shortcut pill)
    tour:
      latest.tour ||
      latest.tourTitle ||
      latest.tourName ||
      fallbackTestimonial.tour,
    name:
      latest.name ||
      latest.mainReviewerName ||
      latest.reviewerName ||
      fallbackTestimonial.name,
    country:
      latest.country ||
      latest.mainReviewerCountry ||
      latest.reviewerCountry ||
      fallbackTestimonial.country,
    date:
      latest.date ||
      latest.reviewDate ||
      latest.reviewYear ||
      fallbackTestimonial.date,
    rating: latest.rating || latest.stars || fallbackTestimonial.rating,
  }
}

// Finds the tour page for a tour title. Returns null if no match is found,
// in which case the pill renders as a non-clickable label.
const getTourHref = (tourTitle) => {
  if (!Array.isArray(tours) || !tourTitle) return null

  const match = tours.find(
    (t) => (t.title || '').trim().toLowerCase() === String(tourTitle).trim().toLowerCase()
  )
  const slug = match?.slug || match?.id
  return slug ? `${TOUR_PATH_PREFIX}/${slug}` : null
}

const clampRating = (rating) => Math.max(0, Math.min(5, Number(rating) || 0))

// ============================================================
// 2. BACKDROP ART (Table Mountain ridge + contour lines)
// ============================================================

const StoriesBackdrop = ({ top }) => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-x-0 bottom-0 z-0 flex flex-col"
    style={{ top }}
  >
    {/* Ridge: Lion's Head, Table Mountain flat top, Devil's Peak */}
    <svg
      className="block h-[110px] w-full shrink-0 md:h-[170px]"
      viewBox="0 0 1440 160"
      preserveAspectRatio="none"
    >
      <path
        d="M0 160 V122 C90 116 170 98 240 80 C290 66 330 72 370 90 C420 110 470 114 520 102 L598 50 L626 46 L1080 46 L1118 50 L1150 58 C1190 66 1220 42 1262 56 C1320 74 1385 100 1440 108 V160 Z"
        fill="#D6E6F6"
      />
    </svg>

    {/* Body: sky blue -> mint -> white, with faint contour lines */}
    <div className="relative -mt-px flex-1 bg-gradient-to-b from-[#D6E6F6] via-[#E4F1F3] to-white">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
      >
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <path
            key={i}
            d={`M0 ${90 + i * 120} C 300 ${30 + i * 120}, 560 ${190 + i * 120}, 840 ${100 + i * 120} S 1260 ${40 + i * 120}, 1440 ${110 + i * 120}`}
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity={0.6 - i * 0.06}
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
    </div>
  </div>
)

// ============================================================
// 3. MAIN COMPONENT
// ============================================================

const Stories = () => {
  const sectionRef = useRef(null)
  const cardShellRef = useRef(null)
  const imageFrameRef = useRef(null)
  const imageRefs = useRef([])
  const quoteRef = useRef(null)
  const testimonialTextRef = useRef(null)
  const headingRef = useRef(null)
  const copyRef = useRef(null)
  const buttonsRef = useRef(null)
  const tourPillRef = useRef(null)
  const reviewMetaRef = useRef(null)
  const leaveReviewRef = useRef(null)

  const [backdropTop, setBackdropTop] = useState(0)

  const testimonial = useMemo(() => getLatestReview(), [])
  const rating = clampRating(testimonial.rating)
  const tourHref = useMemo(() => getTourHref(testimonial.tour), [testimonial.tour])

  // ------------------------------------------------------------
  // BACKDROP START POSITION
  // Measures the quote card and starts the backdrop partway down it.
  // ------------------------------------------------------------
  useLayoutEffect(() => {
    const root = sectionRef.current
    const card = cardShellRef.current
    if (!root || !card) return undefined

    const measure = () => {
      const top =
        offsetWithin(card, root) + card.offsetHeight * BACKDROP_START
      setBackdropTop(Math.round(top))
    }

    measure()

    const observer = new ResizeObserver(measure)
    observer.observe(card)
    observer.observe(root)
    window.addEventListener('resize', measure)
    window.addEventListener('load', measure)

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
      window.removeEventListener('load', measure)
    }
  }, [])

  // ------------------------------------------------------------
  // HASH-ANCHOR SCROLL FIX (e.g. someone loads /#gallery)
  // The browser natively jumps to #gallery on load BEFORE Lenis and
  // GSAP ScrollTrigger finish initializing, which throws off pin/scrub
  // calculations and causes an incorrect landing position. We strip
  // the hash immediately so the browser can't do that, then perform
  // our own deliberate scroll once Lenis is ready.
  // ------------------------------------------------------------
  useEffect(() => {
    const hash = window.location.hash?.slice(1)
    if (!hash) return undefined

    // Strip immediately so native/browser hash scrolling can't fire
    // (including on any future re-render or refresh of this entry).
    const { pathname, search } = window.location
    window.history.replaceState(null, '', pathname + search)

    let cancelled = false
    let timer = null

    const waitForLenisAndScroll = () => {
      if (cancelled) return
      if (!window.lenis) {
        timer = window.setTimeout(waitForLenisAndScroll, 50)
        return
      }

      timer = window.setTimeout(() => {
        if (cancelled) return
        const element = document.getElementById(hash)
        if (element) {
          const y = element.getBoundingClientRect().top + window.scrollY
          window.lenis.scrollTo(y, { immediate: true, force: true })
        }
        window.requestAnimationFrame(() => ScrollTrigger.refresh(true))
      }, 700)
    }

    waitForLenisAndScroll()

    return () => {
      cancelled = true
      if (timer) window.clearTimeout(timer)
    }
  }, [])

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const images = imageRefs.current.filter(Boolean).slice(0, 3)

      gsap.set(cardShellRef.current, {
        autoAlpha: 0,
        y: 44,
        scale: 0.985,
      })

      gsap.set(imageFrameRef.current, {
        autoAlpha: 0,
        y: 80,
        rotate: -2,
        scale: 0.94,
      })

      gsap.set(images, {
        yPercent: 115,
        scale: 1.14,
        autoAlpha: 1,
        willChange: 'transform',
      })

      if (images[0]) {
        gsap.set(images[0], {
          yPercent: 0,
          scale: 1.08,
        })
      }

      gsap.set([quoteRef.current, testimonialTextRef.current], {
        autoAlpha: 0,
        y: 22,
      })

      gsap.set('.story-heading-word', {
        yPercent: 112,
        rotate: 2,
      })

      if (reducedMotion) {
        gsap.set(
          [
            cardShellRef.current,
            imageFrameRef.current,
            quoteRef.current,
            testimonialTextRef.current,
            copyRef.current,
            buttonsRef.current,
            tourPillRef.current,
            reviewMetaRef.current,
          ],
          {
            autoAlpha: 1,
            y: 0,
            rotate: 0,
            scale: 1,
          }
        )

        gsap.set('.story-heading-word', {
          yPercent: 0,
          rotate: 0,
        })

        return
      }

      const introTl = gsap.timeline({
        defaults: {
          ease: 'power3.out',
        },
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 82%',
          end: 'top 38%',
          scrub: 0.9,
          invalidateOnRefresh: true,
        },
      })

      introTl
        .to(cardShellRef.current, {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: 0.7,
        })
        .to(
          imageFrameRef.current,
          {
            autoAlpha: 1,
            y: 0,
            rotate: 0,
            scale: 1,
            duration: 0.78,
          },
          0.08
        )
        .to(
          quoteRef.current,
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.45,
          },
          0.14
        )
        .to(
          testimonialTextRef.current,
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.55,
          },
          0.22
        )
        .to(
          '.story-heading-word',
          {
            yPercent: 0,
            rotate: 0,
            duration: 0.55,
            stagger: 0.055,
            ease: 'power4.out',
          },
          0.28
        )
        .to(copyRef.current, { autoAlpha: 1, y: 0, duration: 0.42 }, 0.44)
        .to(buttonsRef.current, { autoAlpha: 1, y: 0, duration: 0.42 }, 0.5)
        .to(tourPillRef.current, { autoAlpha: 1, y: 0, duration: 0.36 }, 0.56)
        .to(reviewMetaRef.current, { autoAlpha: 1, y: 0, duration: 0.36 }, 0.62)

      if (images.length > 1) {
        const imageStackTl = gsap.timeline({
          scrollTrigger: {
            trigger: imageFrameRef.current,
            start: 'top 72%',
            endTrigger: cardShellRef.current,
            end: 'bottom 44%',
            scrub: 1.35,
            invalidateOnRefresh: true,
          },
        })

        images.forEach((image, index) => {
          if (index === 0) return

          imageStackTl
            .to(
              image,
              {
                yPercent: 0,
                scale: 1.08,
                duration: 1,
                ease: 'none',
              },
              index - 1
            )
            .to(
              images[index - 1],
              {
                yPercent: -42,
                scale: 1.02,
                duration: 1,
                ease: 'none',
              },
              index - 1
            )
        })
      }

      gsap.fromTo(
        leaveReviewRef.current,
        {
          autoAlpha: 0,
          y: 42,
          scale: 0.98,
        },
        {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: leaveReviewRef.current,
            start: 'top 86%',
            end: 'top 52%',
            scrub: 0.8,
          },
        }
      )

      ScrollTrigger.refresh()
    }, sectionRef)

    return () => ctx.revert()
  }, [])

  // Shared look for the tour shortcut pill (link or plain label)
  const tourPillClass =
    'group inline-flex max-w-full items-center gap-2 rounded-full border border-green-300/70 bg-green-200 px-4 py-2 font-bitter text-[10px] font-black uppercase tracking-[0.14em] text-green-950 shadow-[0_12px_26px_rgba(34,197,94,0.12)]'

  const tourPillInner = (
    <>
      <span className="truncate">{testimonial.tour}</span>
      {tourHref && (
        <svg
          className="h-3.5 w-3.5 shrink-0 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M7 17 17 7M8 7h9v9" />
        </svg>
      )}
    </>
  )

  return (
    <div
      ref={sectionRef}
      className="relative isolate w-full overflow-hidden bg-white text-black"
      id="stories"
    >
      {/* Backdrop: starts partway down the quote card, sits behind both sections */}
      <StoriesBackdrop top={backdropTop} />

      {/* ============================================================
          SECTION 1: REAL STORIES HERO
      ============================================================ */}
      <section className="relative z-30 w-full px-4 pt-8 sm:px-6 md:pt-12">
        <Hero />

        <div className="relative mx-auto max-w-6xl">
          <div
            ref={cardShellRef}
            className="overflow-hidden rounded-[2rem] border border-black/5 p-4 shadow-[0_22px_70px_rgba(0,0,0,0.10)] backdrop-blur-md sm:p-5 md:p-6 lg:p-8"
          >
            {/* Top centered quote + latest testimonial */}
            <div className="mx-auto mb-7 max-w-4xl text-center md:my-24">
              <img
                ref={quoteRef}
                src={quoteGreenIcon}
                className="mx-auto h-12 w-12 object-contain sm:h-14 sm:w-14"
                alt=""
                aria-hidden="true"
              />

              <p
                ref={testimonialTextRef}
                className="mt-4 font-frank text-4xl font-light leading-[0.95] tracking-[-0.04em] text-black/82 sm:text-5xl md:text-6xl lg:text-7xl"
              >
                “{testimonial.text}”
              </p>

              <div className="mx-auto mt-5 flex w-full max-w-2xl flex-col items-center gap-3 sm:mt-6 sm:flex-row sm:justify-center">
                {/* Tour shortcut: jumps to the tour page for this review */}
                {tourHref ? (
                  <a
                    ref={tourPillRef}
                    href={tourHref}
                    aria-label={`View tour: ${testimonial.tour}`}
                    className={`${tourPillClass} transition duration-300 hover:-translate-y-0.5 hover:border-green-400 hover:bg-green-300/80`}
                  >
                    {tourPillInner}
                  </a>
                ) : (
                  <div ref={tourPillRef} className={tourPillClass}>
                    {tourPillInner}
                  </div>
                )}

                {/* Reviewer pill: white background */}
                <div
                  ref={reviewMetaRef}
                  className="flex w-full max-w-md flex-wrap items-center justify-center gap-2 rounded-full border border-black/5 bg-white px-4 py-2 shadow-[0_8px_22px_rgba(0,0,0,0.06)] sm:w-auto sm:justify-start"
                >
                  <div className="min-w-0 text-center sm:text-left">
                    <p className="truncate font-bitter text-sm font-semibold text-black/80">
                      {testimonial.name}
                    </p>
                    <p className="font-bitter text-xs text-black/48">
                      {testimonial.country}, {testimonial.date}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <svg
                        key={index}
                        className="h-3.5 w-3.5"
                        viewBox="0 0 24 24"
                        fill={index < Math.round(rating) ? '#22C55E' : 'none'}
                        stroke="#22C55E"
                        strokeWidth="1.6"
                        aria-hidden="true"
                      >
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                      </svg>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          SECTION 2: TESTIMONIALS + GALLERY
      ============================================================ */}
      <section className="relative z-30 mx-auto w-full ">
        <TestimonialsSection />
        {/* <ContactPlatforms className='w-5xl mx-auto ' /> */}
        {/* Commented out leave review block – if you uncomment, update image sources similarly */}
      </section>
    </div>
  )
}

export default Stories