// Tourpage
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { resolveImage } from "../../utils/ImageLoader";
import { getPriceLabel, hasGroupDeal } from "../../utils/tourHelpers";
import { useCurrency } from "../../utils/currency";
import BookingDrawer from "./BookingDrawer.jsx";
const FALLBACK_IMG = "/images/content/random/1.webp";

// Quick view: how long each gallery image stays up (also the length of its slow left→right pan)
const AUTO_ADVANCE_MS = 6000;

// ─── Helpers ─────────────────────────────────────────────────────────────────

// "wine-routes" → "Wine routes", "multi_day" → "Multi day"
const formatLabel = (value) => {
  if (!value || typeof value !== "string") return "";
  const spaced = value.replace(/[-_]+/g, " ").trim().toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
};

const getRating = (tour) => {
  const n = Number(tour?.rating ?? tour?.stars);
  return Number.isFinite(n) && n > 0 ? n : null;
};

const getReviewCount = (tour) => {
  const n = Number(
    Array.isArray(tour?.otherReviews)
      ? tour.otherReviews.length
      : tour?.otherReviews,
  );
  return Number.isFinite(n) && n > 0 ? n : null;
};

const hasPickup = (tour) =>
  Array.isArray(tour?.pickupOptions) && tour.pickupOptions.length > 0;

// Today as YYYY-MM-DD in the visitor's local time (used as the date picker minimum)
const todayISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};

// "2026-12-03" → "Thu, Dec 3"
const formatPickedDate = (iso) => {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-ZA", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
};

// ─── Tour reference validation ───────────────────────────────────────────────
// Reviews are only accepted with a valid tour reference: "TOUR-" followed by
// exactly TOUR_REF_LENGTH letters/numbers (case-insensitive), e.g. TOUR-1A3B5C7D.
// NOTE: your example "TOUR-1A3B5C7d8" has 9 characters after the dash. If your
// real references are 9 long, change TOUR_REF_LENGTH to 9.
export const TOUR_REF_LENGTH = 8;
const TOUR_REF_PATTERN = new RegExp(`^TOUR-[A-Z0-9]{${TOUR_REF_LENGTH}}$`, "i");

export const normalizeTourReference = (value = "") =>
  String(value).replace(/\s+/g, "").toUpperCase();

export const isValidTourReference = (value) =>
  TOUR_REF_PATTERN.test(normalizeTourReference(value));

const REVIEW_API_URL = "/api/reviews";

// ─── Likes (saved in this browser, shared between card + quick view) ─────────

const LIKES_KEY = "cf-liked-tours";
const likeListeners = new Set();

const readLikes = () => {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(LIKES_KEY));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeLikes = (list) => {
  try {
    window.localStorage.setItem(LIKES_KEY, JSON.stringify(list));
  } catch {
    /* storage unavailable (private mode etc.) – still update in-memory listeners */
  }
  likeListeners.forEach((fn) => fn(list));
};

const getLikeKey = (tour) => String(tour?.id ?? tour?.slug ?? tour?.title ?? "");

function useTourLike(tour) {
  const key = getLikeKey(tour);
  const [liked, setLiked] = useState(false);

  useEffect(() => {
    setLiked(readLikes().includes(key));
    const listener = (list) => setLiked(list.includes(key));
    likeListeners.add(listener);
    return () => likeListeners.delete(listener);
  }, [key]);

  const toggle = (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    const current = readLikes();
    writeLikes(
      current.includes(key) ? current.filter((k) => k !== key) : [...current, key],
    );
  };

  return [liked, toggle];
}

// ─── Icons ───────────────────────────────────────────────────────────────────

const iconProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
};

const PinIcon = ({ className = "h-3.5 w-3.5" }) => (
  <svg {...iconProps} className={className}>
    <path d="M12 21s7-4.4 7-11a7 7 0 1 0-14 0c0 6.6 7 11 7 11Z" />
    <circle cx="12" cy="10" r="2.5" />
  </svg>
);

const ClockIcon = ({ className = "h-3.5 w-3.5" }) => (
  <svg {...iconProps} className={className}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);

const UsersIcon = ({ className = "h-3.5 w-3.5" }) => (
  <svg {...iconProps} className={className}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

const PersonIcon = ({ className = "h-5 w-5" }) => (
  <svg {...iconProps} className={className}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1" />
  </svg>
);

const CalendarIcon = ({ className = "h-5 w-5" }) => (
  <svg {...iconProps} className={className}>
    <rect x="3" y="5" width="18" height="16" rx="3" />
    <path d="M16 3v4M8 3v4M3 10h18" />
  </svg>
);

const TagIcon = ({ className = "h-3.5 w-3.5" }) => (
  <svg {...iconProps} className={className}>
    <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z" />
    <circle cx="7.5" cy="7.5" r="1.2" />
  </svg>
);

const CarIcon = ({ className = "h-3.5 w-3.5" }) => (
  <svg {...iconProps} className={className}>
    <path d="M5 17h14M6 17l1.5-6h9L18 17M7 17v2M17 17v2" />
    <circle cx="8" cy="14" r="0.6" />
    <circle cx="16" cy="14" r="0.6" />
  </svg>
);

const CheckIcon = ({ className = "h-3 w-3" }) => (
  <svg {...iconProps} strokeWidth={3} className={className}>
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

const StarIcon = ({ className = "h-3.5 w-3.5" }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="m12 2 3.09 6.26L22 9.27l-5 4.87L18.18 21 12 17.77 5.82 21 7 14.14 2 9.27l6.91-1.01L12 2Z" />
  </svg>
);

const HeartIcon = ({ filled = false, className = "h-[18px] w-[18px]" }) => (
  <svg
    viewBox="0 0 24 24"
    fill={filled ? "currentColor" : "none"}
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
  >
    <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8Z" />
  </svg>
);

const ArrowIcon = ({ className = "h-3.5 w-3.5" }) => (
  <svg {...iconProps} strokeWidth={2.5} className={className}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const ExpandIcon = ({ className = "h-4 w-4" }) => (
  <svg {...iconProps} className={className}>
    <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
  </svg>
);

const CollapseIcon = ({ className = "h-4 w-4" }) => (
  <svg {...iconProps} className={className}>
    <path d="M14 10h6V4M10 14H4v6M20 4l-6 6M4 20l6-6" />
  </svg>
);

const ChevronIcon = ({ dir = "right", className = "h-5 w-5" }) => (
  <svg {...iconProps} strokeWidth={2.5} className={className}>
    <path
      d={
        dir === "left"
          ? "m15 5-7 7 7 7"
          : dir === "down"
            ? "m6 9 6 6 6-6"
            : "m9 5 7 7-7 7"
      }
    />
  </svg>
);

// ─── Chip (used by the filter panel) ─────────────────────────────────────────

export function Chip({ active, onClick, children, count }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition active:scale-95 ${active
        ? "border-blue-600 bg-blue-600 text-white shadow-sm"
        : "border-neutral-200 bg-white text-neutral-700 hover:border-blue-300 hover:bg-blue-50"
        }`}
    >
      {children}
      {count !== undefined && (
        <span
          className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${active
            ? "bg-white/25 text-white"
            : "bg-neutral-100 text-neutral-500"
            }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}

// ─── Centered card grid ──────────────────────────────────────────────────────
// Same column counts as before (1 / 2 / 3 / 4), but built with flex-wrap +
// justify-center, so an incomplete last row (or a filtered list of just 1–3
// tours) is centered instead of hugging the left edge. Every card keeps the
// exact width a full row would give it. gap-4 = 1rem, so the width of one card
// is (100% - (columns - 1) gaps) / columns.

export function TourGrid({ children, className = "" }) {
  return (
    <div className={`flex flex-wrap justify-center gap-4 ${className}`}>
      {React.Children.map(children, (child) =>
        child ? (
          <div className="flex w-full sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)] xl:w-[calc((100%-3rem)/4)]">
            {child}
          </div>
        ) : null,
      )}
    </div>
  );
}

// ─── Review modal ────────────────────────────────────────────────────────────

function ReviewModal({ tour, onClose, onSubmitReview }) {
  const [reference, setReference] = useState("");
  const [name, setName] = useState("");
  const [country, setCountry] = useState("");
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [text, setText] = useState("");
  const [touched, setTouched] = useState(false);
  const [status, setStatus] = useState("idle"); // idle | submitting | success | error
  const [error, setError] = useState("");

  const refValid = isValidTourReference(reference);
  const textValid = text.trim().length >= 20;
  const canSubmit =
    refValid && name.trim() && rating > 0 && textValid && status !== "submitting";

  // Lock page scroll + Escape to close
  useEffect(() => {
    const html = document.documentElement.style.overflow;
    const body = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    window.lenis?.stop?.();
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = html;
      document.body.style.overflow = body;
      window.lenis?.start?.();
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched(true);
    if (!canSubmit) return;

    setStatus("submitting");
    setError("");

    // Only a valid, normalised reference ever leaves this component.
    const payload = {
      tourReference: normalizeTourReference(reference),
      tourId: tour.id ?? null,
      tourSlug: tour.slug ?? null,
      tourTitle: tour.title,
      name: name.trim(),
      country: country.trim() || null,
      rating,
      review: text.trim(),
    };

    try {
      if (onSubmitReview) {
        await onSubmitReview(payload);
      } else {
        const res = await fetch(REVIEW_API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data?.error || "Could not send your review. Please try again.");
        }
      }
      setStatus("success");
    } catch (err) {
      setStatus("error");
      setError(err?.message || "Could not send your review. Please try again.");
    }
  };

  const inputClass =
    "w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-base outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 sm:text-sm";
  const labelClass =
    "mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-500";

  return createPortal(
    <div
      className="fixed inset-0 z-[100001] flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`Leave a review for ${tour.title}`}
    >
      <div
        data-lenis-prevent
        className="relative max-h-[92dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl sm:p-8"
        style={{ animation: "tourQvIn 0.3s cubic-bezier(0.16,1,0.3,1) both" }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close review form"
          className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-neutral-100 text-lg font-bold text-neutral-700 transition hover:bg-neutral-200 active:scale-95"
        >
          ✕
        </button>

        {status === "success" ? (
          <div className="py-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-700">
              <CheckIcon className="h-7 w-7" />
            </div>
            <h3 className="mt-4 font-frank text-2xl font-bold text-neutral-950">
              Thank you!
            </h3>
            <p className="mt-2 font-bitter text-sm leading-relaxed text-neutral-600">
              Your review has been sent. Once your tour reference is verified it
              will be published on the Cape Frontier website.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 rounded-full bg-blue-600 px-8 py-3 text-sm font-bold text-white transition hover:bg-blue-700 active:scale-95"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div className="pr-10">
              <p className="text-[11px] font-black uppercase tracking-[0.18em] text-blue-600">
                Leave a review
              </p>
              <h3 className="mt-1 font-frank text-2xl font-bold leading-tight text-neutral-950">
                {tour.title}
              </h3>
            </div>

            {/* Tour reference — required */}
            <div>
              <label htmlFor="review-ref" className={labelClass}>
                Tour reference *
              </label>
              <input
                id="review-ref"
                type="text"
                inputMode="text"
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                maxLength={5 + TOUR_REF_LENGTH}
                value={reference}
                onChange={(e) => setReference(normalizeTourReference(e.target.value))}
                placeholder={`TOUR-${"1A3B5C7D9E".slice(0, TOUR_REF_LENGTH)}`}
                aria-invalid={touched && !refValid}
                className={`${inputClass} font-mono tracking-wider ${reference && !refValid
                  ? "border-red-300 focus:border-red-500 focus:ring-red-100"
                  : refValid
                    ? "border-green-400 focus:border-green-500 focus:ring-green-100"
                    : ""
                  }`}
              />
              {refValid ? (
                <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-green-700">
                  <CheckIcon className="h-3 w-3" /> Reference format looks good
                </p>
              ) : (
                <p
                  className={`mt-1.5 text-xs ${touched ? "font-semibold text-red-600" : "text-neutral-500"
                    }`}
                >
                  Enter the reference from your booking: “TOUR-” followed by{" "}
                  {TOUR_REF_LENGTH} letters/numbers. Reviews without a valid
                  reference are not published.
                </p>
              )}
            </div>

            {/* Star rating */}
            <div>
              <span className={labelClass}>Your rating *</span>
              <div
                className="flex gap-1"
                onMouseLeave={() => setHoverRating(0)}
                role="radiogroup"
                aria-label="Rating"
              >
                {[1, 2, 3, 4, 5].map((n) => {
                  const on = n <= (hoverRating || rating);
                  return (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={rating === n}
                      aria-label={`${n} star${n > 1 ? "s" : ""}`}
                      onClick={() => setRating(n)}
                      onMouseEnter={() => setHoverRating(n)}
                      className={`rounded-lg p-1 transition active:scale-90 ${on ? "text-amber-400" : "text-neutral-300"
                        }`}
                    >
                      <StarIcon className="h-8 w-8" />
                    </button>
                  );
                })}
              </div>
              {touched && rating === 0 && (
                <p className="mt-1 text-xs font-semibold text-red-600">
                  Please choose a rating.
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="review-name" className={labelClass}>
                  Your name *
                </label>
                <input
                  id="review-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  className={inputClass}
                />
                {touched && !name.trim() && (
                  <p className="mt-1 text-xs font-semibold text-red-600">
                    Please enter your name.
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="review-country" className={labelClass}>
                  Country
                </label>
                <input
                  id="review-country"
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  autoComplete="country-name"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="review-text" className={labelClass}>
                Your review *
              </label>
              <textarea
                id="review-text"
                rows={4}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Tell other travellers about your experience…"
                className={`${inputClass} resize-none`}
              />
              <p
                className={`mt-1 text-xs ${touched && !textValid
                  ? "font-semibold text-red-600"
                  : "text-neutral-500"
                  }`}
              >
                {textValid
                  ? "Thanks, that's plenty."
                  : `At least 20 characters (${text.trim().length}/20).`}
              </p>
            </div>

            {status === "error" && (
              <p
                role="alert"
                className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={status === "submitting"}
              className={`w-full rounded-full px-6 py-3.5 text-sm font-bold text-white shadow-md transition active:scale-95 ${canSubmit
                ? "bg-blue-600 shadow-blue-600/20 hover:bg-blue-700"
                : "cursor-not-allowed bg-neutral-300 shadow-none"
                }`}
            >
              {status === "submitting" ? "Sending…" : "Send review"}
            </button>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}

// ─── Grid card ───────────────────────────────────────────────────────────────

export function TourCard({ tour, onOpen, onSubmitReview }) {
  const { amount, note } = getPriceLabel(tour);
  const { format } = useCurrency();
  const rating = getRating(tour);
  const reviewCount = getReviewCount(tour);
  const [liked, toggleLike] = useTourLike(tour);
  const [reviewOpen, setReviewOpen] = useState(false);

  return (
    <article className="group relative flex w-full min-w-0 flex-col rounded-2xl border border-[#e5e2da] bg-[#faf9f5] p-2 transition-colors duration-300 hover:border-[#bdb8ac]">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#eeece5]">
        <img
          src={resolveImage(tour.image)}
          alt={tour.title}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-[1.035]"
          onError={(e) => { if (!e.currentTarget.src.endsWith(FALLBACK_IMG)) e.currentTarget.src = FALLBACK_IMG; }}
        />
        {/* Gift-wrap ribbon — promotional tours only */}
        {tour.onPromo && (
          <div role="img" aria-label="Promotional offer" className="pointer-events-none absolute inset-0 z-[1] overflow-hidden">
            <div className="absolute left-[12%] top-0 h-full w-5 bg-gradient-to-r from-[#f00030] via-[#ff526d] to-[#ff002e] shadow-sm ring-1 ring-white/30" />
            <div className="absolute inset-x-0 top-[20%] h-6 bg-gradient-to-b from-[#f00030] via-[#ff526d] to-[#ff002e] shadow-sm ring-1 ring-white/30" />
            <div aria-hidden="true" className="absolute inset-x-0 top-[20%] h-6 overflow-hidden">
              <div className="absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/75 to-transparent motion-safe:animate-[promoRibbonShine_3s_ease-in-out_infinite] motion-reduce:hidden" />
            </div>
            <style>{`@keyframes promoRibbonShine { 0%, 15% { left: -40%; } 65%, 100% { left: 110%; } }`}</style>
            <svg aria-hidden="true" viewBox="0 0 80 64" className="absolute left-[calc(12%+10px)] top-[calc(20%+12px)] h-16 w-20 -translate-x-1/2 -translate-y-1/2 drop-shadow-sm">
              <path d="M36 29 20 58 34 51 40 62 45 32M44 29 62 57 48 51 44 62 38 32" fill="#ff002e" />
              <path d="M40 30C8 35 2 10 15 8 27 6 38 19 40 30ZM40 30C72 35 78 10 65 8 53 6 42 19 40 30Z" fill="#ff002e" stroke="#ff526d" strokeWidth="2" />
              <path d="M35 29C23 17 15 15 13 19M45 29C57 17 65 15 67 19" fill="none" stroke="#ff9bac" strokeWidth="2" strokeLinecap="round" />
              <rect x="34" y="24" width="12" height="13" rx="4" fill="#ff002e" stroke="#ff526d" />
            </svg>
          </div>
        )}

      </div>
      <div className="flex flex-1 flex-col px-3 pb-3 pt-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-frank text-xl font-semibold leading-tight text-[#292823] line-clamp-2">
            {tour.title}
          </h3>
          <button type="button" onClick={toggleLike} aria-pressed={liked}
            aria-label={liked ? `Unlike ${tour.title}` : `Like ${tour.title}`}
            className="relative z-10 -mr-1 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-[#eeece5] focus-visible:outline focus-visible:outline-2">
            <HeartIcon filled={liked} className={`h-[18px] w-[18px] ${liked ? "text-red-500" : "text-[#77736a]"}`} />
          </button>
        </div>
        {tour.location && (
          <div className="mt-2 flex min-w-0 items-center gap-1.5 text-xs text-[#77736a]" title={tour.location}>
            <PinIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{tour.location}</span>
          </div>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#625f56]">
          {tour.duration && <span className="inline-flex items-center gap-1.5"><ClockIcon />{tour.duration}</span>}
          {rating && <span className="inline-flex items-center gap-1"><StarIcon className="h-3.5 w-3.5 text-amber-600" />{rating.toFixed(1)}{reviewCount && <span>({reviewCount})</span>}</span>}
        </div>
        <div className="mt-auto pt-5">
          <div className="flex flex-wrap items-end justify-between gap-2 border-t border-[#e5e2da] pt-3">
            <div className="min-w-0">
              <span className="block text-xs text-[#77736a]">{tour.onPromo ? "Now from" : "From"}</span>
              <div className="flex flex-wrap items-baseline gap-1.5">
                <span className={`font-frank text-2xl font-semibold ${tour.onPromo ? "text-emerald-700" : "text-[#292823]"}`}>{format(amount)}</span>
                {note && <span className="text-[11px] text-[#77736a]">{note}</span>}
              </div>
            </div>
            <button type="button" onClick={() => onOpen(tour)} aria-label={`See details for ${tour.title}`}
              className="inline-flex items-center gap-2 py-2 text-xs font-semibold text-[#444139] transition-colors hover:text-blue-700 after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline focus-visible:outline-2">
              See details <ArrowIcon className="h-4 w-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-1" />
            </button>
          </div>
          <button type="button" onClick={(e) => { e.stopPropagation(); setReviewOpen(true); }}
            className="relative z-10 mt-3 inline-flex items-center gap-1.5 text-[11px] text-[#77736a] hover:text-[#292823] hover:underline">
            <StarIcon className="h-3 w-3" /> Been on this tour? Leave a review
          </button>
        </div>
      </div>
      {reviewOpen && <ReviewModal tour={tour} onClose={() => setReviewOpen(false)} onSubmitReview={onSubmitReview} />}
    </article>
  );
}

// ─── Gallery from src/assets/images/tours/{type}/{tour-name}/{n}.webp ───────
// eager + ?url gives the REAL (hashed) URL for every file, so it works in
// production too. (Vite 4: replace `query: "?url"` with `as: "url"`.)
const TOUR_IMAGE_URLS = import.meta.glob("/src/assets/images/tours/**/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});
const MAX_GALLERY_IMAGES = 6;

const normPath = (p) =>
  String(p || "").replace(/\\/g, "/").split(/[?#]/)[0].toLowerCase();

// Same file → same key, however the path was written
// ("type/name/1.webp" or "/src/assets/images/tours/type/name/1.webp")
const fileKey = (p) => {
  const n = normPath(p);
  const m = n.match(/tours\/(.+)$/);
  return m ? m[1] : n.split("/").slice(-3).join("/");
};

const dirOf = (p) => normPath(p).split("/").slice(0, -1).join("/");
const imageOrder = (p) => Number(normPath(p).match(/(\d+)\.webp$/)?.[1] ?? 0);

// Exact folder match only: never "table-mountain" ⊂ "table-mountain-sunset"
function getTourFolderImages(tour) {
  const entries = Object.entries(TOUR_IMAGE_URLS).map(([path, url]) => ({
    path,
    url,
    dir: dirOf(path),
  }));

  const slug = String(tour?.slug || "").toLowerCase();
  const heroDir = dirOf(tour?.image);
  const heroTail = heroDir.split("/").slice(-2).join("/"); // "type/name"
  const heroName = heroDir.split("/").pop();

  const attempts = [
    heroTail.includes("/") ? (e) => e.dir.endsWith(`/${heroTail}`) : null,
    slug ? (e) => e.dir.split("/").pop() === slug : null,
    heroName ? (e) => e.dir.split("/").pop() === heroName : null,
  ].filter(Boolean);

  for (const test of attempts) {
    const hit = entries.filter(test);
    if (hit.length) return hit.sort((a, b) => imageOrder(a.path) - imageOrder(b.path));
  }
  return [];
}

// ─── Quick view: sticky header + gallery (left) + embedded BookingDrawer (right)
// `onBook` is no longer used: payment happens inside BookingDrawer.

export function TourQuickView({
  tour,
  onClose,
  onSubmitReview,
  onPrevTour,
  onNextTour,
  tourPosition, // { index, total } (optional): shows the prev/next control
}) {
  const { amount, note } = getPriceLabel(tour);
  const { format } = useCurrency();

  // galleryImages holds FINAL, ready-to-use URLs (no resolveImage needed below)
  const galleryImages = useMemo(() => {
    const seen = new Set();
    const out = [];
    const add = (src, key) => {
      if (!src) return;
      const k = key || fileKey(src);
      if (seen.has(k) || seen.has(src)) return;
      seen.add(k);
      seen.add(src);
      out.push(src);
    };

    const folder = getTourFolderImages(tour);
    if (folder.length) {
      // The folder is the source of truth (1.webp, 2.webp, ...) and already
      // includes the hero image.
      folder.forEach((e) => add(e.url, fileKey(e.path)));
    } else {
      add(resolveImage(tour.image), fileKey(tour.image));
      (tour.images || []).forEach((i) => add(resolveImage(i), fileKey(i)));
    }
    (tour.stops || []).forEach((s) =>
      (s.images || []).forEach((i) => add(resolveImage(i), fileKey(i))),
    );

    return out.slice(0, MAX_GALLERY_IMAGES);
  }, [tour]);

  const [activeIndex, setActiveIndex] = useState(0);
  const activeImage = galleryImages[activeIndex] || FALLBACK_IMG;
  const [expanded, setExpanded] = useState(false);
  const expandedRef = useRef(false);
  expandedRef.current = expanded;
  const galleryLenRef = useRef(galleryImages.length);
  galleryLenRef.current = galleryImages.length;
  const stripRef = useRef(null);

  // Prev/next tour reuses this instance: start from the first image, collapsed
  useEffect(() => {
    setActiveIndex(0);
    setExpanded(false);
  }, [tour]);

  // Navigating to the full tour page: the modal STAYS open and the page-transition
  // curtain (z-index above the modal) slides over it. The curtain holds until the
  // new page is ready, then reveals. While navigating we only block backdrop /
  // Escape closes. The route change unmounts this component under the curtain;
  // the timer only re-enables closing if navigation never happens.
  const [navigating, setNavigating] = useState(false);
  const navigatingRef = useRef(false);
  navigatingRef.current = navigating;
  const leaveTimer = useRef(null);
  useEffect(() => () => clearTimeout(leaveTimer.current), []);

  const startLeaving = () => {
    setNavigating(true);
    clearTimeout(leaveTimer.current);
    leaveTimer.current = setTimeout(() => setNavigating(false), 5000);
  };

  // Capture-phase listener on the overlay: catches internal <a> clicks from
  // anywhere inside the modal, including the embedded BookingDrawer.
  const handleNavCapture = (e) => {
    // new-tab / modified clicks leave this page open
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const a = e.target?.closest?.("a[href]");
    if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
    const href = a.getAttribute("href") || "";
    if (!href.startsWith("/") || href.startsWith("//")) return; // internal routes only
    startLeaving();
  };

  const goNext = () => setActiveIndex((i) => (i + 1) % galleryImages.length);
  const goPrev = () =>
    setActiveIndex((i) => (i - 1 + galleryImages.length) % galleryImages.length);
  const [liked, toggleLike] = useTourLike(tour);
  const [reviewOpen, setReviewOpen] = useState(false);

  useEffect(() => {
    if (galleryImages.length < 2 || reviewOpen) return undefined;
    const t = setTimeout(
      () => setActiveIndex((i) => (i + 1) % galleryImages.length),
      AUTO_ADVANCE_MS,
    );
    return () => clearTimeout(t);
  }, [activeIndex, galleryImages.length, reviewOpen]);

  useEffect(() => {
    if (galleryImages.length < 2) return;
    const next = galleryImages[(activeIndex + 1) % galleryImages.length];
    const im = new Image();
    im.src = next;
  }, [activeIndex, galleryImages]);

  useEffect(() => {
    const c = stripRef.current;
    const el = c?.children?.[activeIndex];
    if (c && el) {
      c.scrollTo({
        left: el.offsetLeft - c.clientWidth / 2 + el.clientWidth / 2,
        behavior: "smooth",
      });
    }
  }, [activeIndex]);

  useEffect(() => {
    const html = document.documentElement.style.overflow;
    const body = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    window.lenis?.stop?.();
    const onKey = (e) => {
      if (navigatingRef.current) return;
      if (document.querySelector('[aria-label^="Leave a review for"]')) return;
      if (
        expandedRef.current &&
        galleryLenRef.current > 1 &&
        (e.key === "ArrowLeft" || e.key === "ArrowRight")
      ) {
        e.preventDefault();
        const n = galleryLenRef.current;
        setActiveIndex((i) => (e.key === "ArrowRight" ? (i + 1) % n : (i - 1 + n) % n));
        return;
      }
      if (e.key !== "Escape") return;
      if (expandedRef.current) {
        setExpanded(false);
        return;
      }
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = html;
      document.body.style.overflow = body;
      window.lenis?.start?.();
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  if (typeof document === "undefined") return null;

  const circleBtn =
    "flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-neutral-800 shadow-md transition hover:bg-white active:scale-90";

  return createPortal(
    <div
      className="fixed inset-0 flex items-end justify-center bg-black/60 px-0 pt-[max(2.5rem,env(safe-area-inset-top))] backdrop-blur-sm sm:items-center sm:px-4 sm:pb-6 sm:pt-16 xl:px-8"
      onClick={navigating ? undefined : onClose}
      onClickCapture={handleNavCapture}
      style={{ zIndex: 100000 }}
      role="dialog"
      aria-modal="true"
      aria-label={tour.title}
    >
      {/* Card: fixed height so inner areas can scroll on mobile */}
      <div
        className="relative flex h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:h-[85dvh] sm:rounded-3xl lg:max-w-6xl xl:h-[90dvh] xl:max-w-[88rem] 2xl:max-w-[100rem]"
        style={{ animation: "tourQvIn 0.32s cubic-bezier(0.16,1,0.3,1) both" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Sticky header: back / next + close ──────────────────── */}
        <div className="relative z-50 grid shrink-0 grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-2 border-b border-neutral-200 bg-white px-3 py-2 sm:px-4">
          <span aria-hidden="true" />
          {tourPosition && tourPosition.total > 1 ? (
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onPrevTour}
                aria-label="Previous tour"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-none border border-neutral-200 bg-white text-xl text-neutral-900 transition-colors hover:bg-[#f5f5f5] disabled:opacity-30"
              >
                ‹
              </button>
              <span
                aria-live="polite"
                className="min-w-[90px] text-center text-sm font-bold tabular-nums text-neutral-950"
              >
                {tourPosition.index + 1} / {tourPosition.total}
              </span>
              <button
                type="button"
                onClick={onNextTour}
                aria-label="Next tour"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-none border border-neutral-200 bg-white text-xl text-neutral-900 transition-colors hover:bg-[#f5f5f5] disabled:opacity-30"
              >
                ›
              </button>
            </div>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-lg font-bold text-neutral-800 transition hover:bg-neutral-200 active:scale-95"
          >
            ✕
          </button>
        </div>

        {/* ── Body: gallery + booking ─────────────────────────────── */}
        <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
          {/* ── LEFT: IMAGE & GALLERY ───────────────────────────── */}
          <div
            className={`relative flex w-full shrink-0 flex-col bg-neutral-100 transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              expanded ? "sm:w-full lg:w-full" : "sm:w-[45%] lg:w-1/2 xl:w-[42%]"
            }`}
          >
            <div
              className={`relative w-full overflow-hidden bg-neutral-900 transition-[height] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] sm:h-auto sm:min-h-0 sm:flex-1 ${
                expanded ? "h-[60dvh]" : "h-48"
              }`}
            >
              <img
                key={`bg-${activeIndex}`}
                src={activeImage}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full scale-125 object-cover opacity-70 blur-2xl"
                style={{ animation: "tourQvFade 0.6s ease-out" }}
                onError={(e) => { e.currentTarget.src = FALLBACK_IMG; }}
              />
              <img
                key={`full-${activeIndex}`}
                src={activeImage}
                alt=""
                aria-hidden="true"
                className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-500 ${
                  expanded ? "opacity-100" : "opacity-0"
                }`}
                style={expanded ? { animation: "tourQvFade 0.6s ease-out" } : undefined}
                onError={(e) => { e.currentTarget.src = FALLBACK_IMG; }}
              />
              <img
                key={`pan-${activeIndex}`}
                src={activeImage}
                alt={tour.title}
                className={`qv-pan absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
                  expanded ? "opacity-0" : "opacity-100"
                }`}
                style={{
                  objectPosition: "0% 0%",
                  animation: expanded
                    ? "none"
                    : `tourQvPan ${AUTO_ADVANCE_MS}ms linear ${galleryImages.length > 1 ? "forwards" : "infinite alternate"}, tourQvFade 0.6s ease-out`,
                }}
                onError={(e) => { e.currentTarget.src = FALLBACK_IMG; }}
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10"
              />

              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                aria-expanded={expanded}
                aria-label={expanded ? "Collapse image and show booking" : "Expand image"}
                className={`absolute inset-0 z-10 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white ${
                  expanded ? "cursor-zoom-out" : "cursor-zoom-in"
                }`}
              />

              {/* Top-left: expand hint + promo */}
              <div className="pointer-events-none absolute left-3 top-3 z-20 flex items-center gap-2 sm:left-4 sm:top-4">
                <span aria-hidden="true" className={circleBtn}>
                  {expanded ? <CollapseIcon /> : <ExpandIcon />}
                </span>
                {tour.onPromo && (
                  <span className="rounded-full bg-gradient-to-r from-[#ff002e] to-[#f00030] px-3 py-1 text-[11px] font-black uppercase tracking-wider text-white shadow-md">
                    Promo
                  </span>
                )}
              </div>

              {/* Top-right of the image: like + review */}
              <div className="absolute right-3 top-3 z-20 flex items-center gap-2 sm:right-4 sm:top-4">
                <button type="button" onClick={toggleLike} aria-pressed={liked} aria-label={liked ? "Unlike tour" : "Like tour"} className={`${circleBtn} ${liked ? "text-red-500" : ""}`}>
                  <HeartIcon filled={liked} className="h-[18px] w-[18px]" />
                </button>
                <button type="button" onClick={() => setReviewOpen(true)} aria-label="Leave a review" className={circleBtn}>
                  <StarIcon className="h-4 w-4 text-amber-500" />
                </button>
              </div>

              {galleryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous image"
                    tabIndex={expanded ? 0 : -1}
                    className={`absolute left-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-800 shadow-lg ring-1 ring-black/10 transition-[opacity,transform,visibility,background-color] duration-500 hover:bg-white active:scale-90 sm:left-5 sm:h-12 sm:w-12 ${
                      expanded ? "visible translate-x-0 opacity-100" : "invisible -translate-x-4 opacity-0"
                    }`}
                  >
                    <ChevronIcon dir="left" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next image"
                    tabIndex={expanded ? 0 : -1}
                    className={`absolute right-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-800 shadow-lg ring-1 ring-black/10 transition-[opacity,transform,visibility,background-color] duration-500 hover:bg-white active:scale-90 sm:right-5 sm:h-12 sm:w-12 ${
                      expanded ? "visible translate-x-0 opacity-100" : "invisible translate-x-4 opacity-0"
                    }`}
                  >
                    <ChevronIcon dir="right" />
                  </button>
                </>
              )}

              {/* Expanded: price + shortcuts */}
              <div
                aria-hidden={!expanded}
                className={`pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/85 via-black/50 to-transparent p-4 pt-24 transition-[opacity,transform,visibility] duration-500 sm:p-6 sm:pt-28 ${
                  expanded ? "visible translate-y-0 opacity-100" : "invisible translate-y-4 opacity-0"
                }`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div className="min-w-0 max-w-2xl text-white">
                    {/* Meta row: same pin / clock / star treatment as TourCard */}
                    {(tour.location || tour.duration || getRating(tour)) && (
                      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-white/85">
                        {tour.location && (
                          <span className="inline-flex min-w-0 items-center gap-1">
                            <PinIcon className="h-3.5 w-3.5 shrink-0 text-blue-300" />
                            <span className="truncate">{tour.location}</span>
                          </span>
                        )}
                        {tour.duration && (
                          <span className="inline-flex items-center gap-1">
                            <ClockIcon className="h-3.5 w-3.5 shrink-0 text-blue-300" />
                            {tour.duration}
                          </span>
                        )}
                        {getRating(tour) && (
                          <span className="inline-flex items-center gap-1">
                            <StarIcon className="h-3.5 w-3.5 text-amber-400" />
                            {getRating(tour).toFixed(1)}
                            {getReviewCount(tour) && (
                              <span className="font-medium text-white/60">
                                ({getReviewCount(tour)})
                              </span>
                            )}
                          </span>
                        )}
                      </div>
                    )}

                    <p className="line-clamp-2 font-frank text-2xl font-bold leading-snug sm:text-3xl">
                      {tour.title}
                    </p>

                    {tour.description && (
                      <p className="mt-1.5 line-clamp-2 font-bitter text-sm leading-relaxed text-white/80">
                        {tour.description}
                      </p>
                    )}

                    {/* Price block: same "From" label + dashed divider as the card footer */}
                    <div className="mt-3 border-t border-dashed border-white/25 pt-3">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-white/60">
                        {tour.onPromo ? "Now from" : "From"}
                      </span>
                      <div className="flex items-baseline gap-1.5">
                        <span className={`font-frank text-3xl font-bold leading-none ${tour.onPromo ? "text-emerald-300" : "text-white"}`}>
                          {format(amount)}
                        </span>
                        <span className="text-[11px] font-medium text-white/70">
                          {note || "per person"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pointer-events-auto grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
                    {/* Navigation click is handled by handleNavCapture on the overlay */}
                    <Link
                      to={`/tours/${tour.slug}`}
                      state={{ tour }}
                      tabIndex={expanded ? 0 : -1}
                      className="group inline-flex items-center justify-center gap-1.5 rounded-full bg-white px-5 py-3 text-center text-sm font-bold text-blue-700 shadow-sm ring-1 ring-neutral-200 transition hover:bg-blue-600 hover:text-white hover:ring-blue-600 hover:shadow-md hover:shadow-blue-600/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      Full details
                      <ArrowIcon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                    <button
                      type="button"
                      tabIndex={expanded ? 0 : -1}
                      onClick={() => setExpanded(false)}
                      className="inline-flex items-center justify-center rounded-full bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/30 transition hover:bg-blue-700 active:scale-95"
                    >
                      Book this tour
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Thumbnails: hidden on mobile unless the image is expanded,
                so the booking form gets the vertical space */}
            {galleryImages.length > 1 && (
              <div
                ref={stripRef}
                className={`relative w-full gap-2 overflow-x-auto bg-white/95 p-3 backdrop-blur-md sm:flex lg:bg-neutral-900/60 lg:p-4 ${
                  expanded ? "flex" : "hidden"
                }`}
              >
                {galleryImages.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Show image ${idx + 1}`}
                    className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-all xl:h-16 xl:w-24 ${
                      activeIndex === idx
                        ? "border-blue-600 opacity-100 ring-2 ring-blue-600/20"
                        : "border-transparent opacity-60 hover:opacity-100 lg:opacity-50 lg:hover:opacity-100"
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${tour.title} thumbnail ${idx + 1}`}
                      loading="lazy"
                      className="h-full w-full object-cover"
                      onError={(e) => { e.currentTarget.src = FALLBACK_IMG; }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── RIGHT: the real booking flow (this is the scroller) ── */}
          <div
            aria-hidden={expanded}
            data-lenis-prevent
            className={`min-h-0 w-full min-w-0 flex-col overflow-hidden overscroll-contain transition-opacity duration-500 sm:min-w-[24rem] sm:flex sm:flex-1 sm:basis-0 ${
              expanded
                ? "pointer-events-none hidden opacity-0"
                : "flex flex-1 opacity-100"
            }`}
            style={{ touchAction: "pan-y" }}
          >
            {/* onNavigateAway: if BookingDrawer's "full tour page" button uses
                navigate() instead of a <Link>, call this right before navigating
                so the modal hides before the curtain starts. */}
            <BookingDrawer
              key={String(tour.id ?? tour.slug ?? tour.title)}
              embedded
              tour={tour}
              onClose={onClose}
              onNavigateAway={startLeaving}
              navigating={navigating}
            />
          </div>
        </div>
      </div>

      {reviewOpen && (
        <ReviewModal
          tour={tour}
          onClose={() => setReviewOpen(false)}
          onSubmitReview={onSubmitReview}
        />
      )}

      <style>{`
        @keyframes tourQvIn {
          from { opacity: 0; transform: translateY(32px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes tourQvPan {
          from { object-position: 0% 0%; }
          to   { object-position: 100% 100%; }
        }
        @keyframes tourQvFade {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @media (prefers-reduced-motion: reduce) {
          .qv-pan { animation: none !important; }
        }
      `}</style>
    </div>,
    document.body,
  );
}