import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'

import { formatMoney } from './Helpers.jsx'

/* -------------------------------------------------------------------------
   Theme tokens
   One place to change the look. sky-700 is used for filled buttons because
   white text on sky-500 fails WCAG AA contrast (~2.8:1); sky-700 passes (~5.9:1).
------------------------------------------------------------------------- */
const focusRing =
  'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/90 focus-visible:ring-offset-2 focus-visible:ring-offset-sky-700'

const buttonBase =
  `inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-6 py-3 font-bitter text-sm font-extrabold tracking-wide shadow-lg transition active:scale-95 disabled:cursor-wait disabled:opacity-80 sm:px-8 ${focusRing}`

const buttonPrimary = `${buttonBase} bg-sky-700 text-white hover:bg-sky-800`
const buttonSecondary = `${buttonBase} bg-white text-sky-900 hover:bg-sky-50`

const textShadow = 'drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]'

const FEATURED_HEADLINE = 'Be the reason a child smiles today'
const DETAILS_TIMEOUT_MS = 8000

/* -------------------------------------------------------------------------
   Helpers
------------------------------------------------------------------------- */
const tourKey = (tour) => tour?.id ?? tour?.title

// Formatted at render time so a currency change is picked up immediately.
const formatPrice = (tour) => {
  if (!tour?.priceAmount) return null
  const amount = Number(tour.priceAmount)
  try {
    return formatMoney(amount, tour.priceCurrency)
  } catch {
    return `${tour.priceCurrency} ${amount.toFixed(2)}`
  }
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const SpinnerIcon = ({ className = 'h-4 w-4' }) => (
  <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
    <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
)

const CheckIcon = () => (
  <svg
    className="h-4 w-4 text-white"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
)

/* -------------------------------------------------------------------------
   Featured tour + tour cards

   - Click a card to preview it; click it again, or use "Back to featured",
     to return to the featured tour. Scrolling the grid no longer resets the
     preview, so people can browse without losing their place.
   - The filter dropdown, currency selector and close button live in the
     parent modal header (TourSelect.jsx) and float over the panel.
   - `onSeeDetails(tour)` should route via the app's client-side navigator so
     the page-transition curtain covers the modal while it is still open.
     A spinner shows on "See details" while that navigation is in flight.
     When `onSeeDetails` is absent, a plain <a href> is used instead.
------------------------------------------------------------------------- */
function DestinationModal({
  tourOptions,
  selectedTitle,
  featuredId,
  onSelect,
  onSeeDetails,
  filterType = 'all',
}) {
  const [activeKey, setActiveKey] = useState(null)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const gridRef = useRef(null)

  const filteredTours = useMemo(
    () => (filterType === 'all' ? tourOptions : tourOptions.filter((t) => t.type === filterType)),
    [tourOptions, filterType]
  )

  const featuredTour = useMemo(
    () => tourOptions.find((t) => t.id === featuredId) || tourOptions[0],
    [tourOptions, featuredId]
  )

  const previewTour =
    (activeKey != null && tourOptions.find((t) => tourKey(t) === activeKey)) || featuredTour

  const isFeatured = Boolean(previewTour && featuredId != null && previewTour.id === featuredId)
  const isPreviewingOther = activeKey != null && previewTour !== featuredTour
  const previewPrice = formatPrice(previewTour)
  const headingText = isFeatured ? FEATURED_HEADLINE : previewTour?.title || ''

  const togglePreview = (key) => setActiveKey((current) => (current === key ? null : key))

  // Route links navigate without closing (the parent handles that so the
  // curtain covers the modal). Hash links resolve on the same page, so no spinner.
  const handleDetailsClick = () => {
    if (!previewTour || detailsLoading || !onSeeDetails) return
    if (typeof previewTour.link === 'string' && previewTour.link.startsWith('/')) {
      setDetailsLoading(true)
    }
    onSeeDetails(previewTour)
  }

  // Safety net: if navigation is ever blocked, don't leave the button stuck.
  useEffect(() => {
    if (!detailsLoading) return undefined
    const t = window.setTimeout(() => setDetailsLoading(false), DETAILS_TIMEOUT_MS)
    return () => window.clearTimeout(t)
  }, [detailsLoading])

  // Entrance animation whenever the filter changes. Runs immediately (no
  // artificial delay), is scoped to this grid, and is skipped for people who
  // prefer reduced motion. Cards are visible by default, so nothing is hidden
  // if JavaScript or GSAP fails.
  useEffect(() => {
    const grid = gridRef.current
    if (!grid || prefersReducedMotion()) return undefined

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-tour-card]',
        { opacity: 0, y: 12 },
        {
          opacity: 1,
          y: 0,
          stagger: 0.04,
          duration: 0.35,
          ease: 'power2.out',
          clearProps: 'opacity,transform',
        }
      )
    }, grid)

    return () => ctx.revert()
  }, [filterType])

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      {/* Screen readers hear which tour is previewed when it changes */}
      <p className="sr-only" role="status" aria-live="polite">
        {previewTour ? `Showing ${previewTour.title}` : ''}
      </p>

      {previewTour && (
        <section
          key={tourKey(previewTour)}
          aria-label="Tour preview"
          className="tour-preview-fade relative min-h-[clamp(300px,38vh,380px)] w-full shrink-0 overflow-hidden bg-black"
        >
          <img
            src={previewTour.image}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            loading="eager"
            decoding="async"
            fetchpriority="high"
          />
          {/* Stronger scrim so text stays readable on bright photos */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/10" />

          <div className="relative flex min-h-[clamp(300px,38vh,380px)] flex-col justify-end gap-2.5 p-5 pt-16 sm:p-6 sm:pt-16">
            {isFeatured && (
              <span className="w-fit rounded-full bg-white/20 px-3 py-1 font-bitter text-xs font-bold text-white ring-1 ring-white/40 backdrop-blur-md">
                Featured tour
              </span>
            )}

            {!isFeatured && previewTour.tagline && (
              <p className={`font-bitter text-xs font-bold tracking-wide text-sky-200 sm:text-sm ${textShadow}`}>
                {previewTour.tagline}
              </p>
            )}

            <h2
              className={`max-w-2xl font-frank text-3xl font-black leading-tight text-white sm:text-4xl ${textShadow}`}
            >
              {headingText}
            </h2>

            <div className="mt-1 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onSelect(previewTour.title, previewTour.id)}
                className={buttonPrimary}
              >
                Book now
              </button>

              {onSeeDetails ? (
                <button
                  type="button"
                  onClick={handleDetailsClick}
                  disabled={detailsLoading}
                  aria-busy={detailsLoading || undefined}
                  className={buttonSecondary}
                >
                  {detailsLoading ? (
                    <>
                      <SpinnerIcon />
                      <span>Opening…</span>
                    </>
                  ) : (
                    'See details'
                  )}
                </button>
              ) : (
                <a href={previewTour.link} className={buttonSecondary}>
                  See details
                </a>
              )}

              {previewPrice && (
                <span className={`font-mont text-base font-bold text-white sm:text-lg ${textShadow}`}>
                  From {previewPrice}
                </span>
              )}
            </div>

            {isPreviewingOther && (
              <button
                type="button"
                onClick={() => setActiveKey(null)}
                className={`w-fit rounded-full px-1 font-mont text-sm font-semibold text-white/90 underline underline-offset-4 hover:text-white ${focusRing}`}
              >
                Back to featured tour
              </button>
            )}
          </div>
        </section>
      )}

      <div
        ref={gridRef}
        className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 sm:p-8"
        data-lenis-prevent
      >
        {filteredTours.length === 0 ? (
          <div className="flex h-32 flex-col items-center justify-center gap-1 text-center font-mont text-sm text-black/60">
            <p className="font-semibold">No tours match this filter.</p>
            <p>Choose another tour type to see more.</p>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6">
            {filteredTours.map((tour, index) => {
              const key = tourKey(tour)
              const isConfirmed = selectedTitle === tour.title
              const isPreviewed = tourKey(previewTour) === key

              return (
                <li key={key}>
                  <button
                    type="button"
                    data-tour-card
                    onClick={() => togglePreview(key)}
                    aria-pressed={isPreviewed}
                    aria-label={
                      isConfirmed ? `${tour.title}, currently selected` : tour.title
                    }
                    className={`relative block h-44 w-full overflow-hidden rounded-2xl bg-neutral-900 text-left transition duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-500 sm:h-56 ${
                      isPreviewed
                        ? 'scale-[1.02] ring-[3px] ring-sky-500 shadow-[0_12px_26px_rgba(14,116,144,0.35)]'
                        : 'ring-2 ring-transparent hover:ring-sky-300'
                    }`}
                    style={{ willChange: 'transform, opacity' }}
                  >
                    <img
                      src={tour.image}
                      alt=""
                      // First row loads immediately; the rest wait until near view.
                      loading={index < 6 ? 'eager' : 'lazy'}
                      decoding="async"
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

                    <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                      <p className="line-clamp-2 font-frank text-lg font-black leading-tight text-white drop-shadow sm:text-xl">
                        {tour.title}
                      </p>
                      {tour.duration && (
                        <p className="mt-1.5 font-mont text-sm font-semibold text-white/85">
                          {tour.duration}
                        </p>
                      )}
                    </div>

                    {isConfirmed && (
                      <span className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-green-600 shadow-md ring-2 ring-white/80">
                        <CheckIcon />
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <style>{`
        .tour-preview-fade { animation: tour-preview-in 0.3s ease-out both; }
        @keyframes tour-preview-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @media (prefers-reduced-motion: reduce) {
          .tour-preview-fade { animation: none; }
        }
      `}</style>
    </div>
  )
}

export default DestinationModal