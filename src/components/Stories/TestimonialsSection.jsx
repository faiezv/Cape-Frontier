import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import reviews from "../../data/reviews.js";
import tours from "../../data/tours.js";
import { resolveImage } from "../../utils/ImageLoader.js";

gsap.registerPlugin(ScrollTrigger);

// Layout: first 3 reviews on the top row, next 4 on the bottom row,
// anything after that lives inside the collapsible "See more reviews" area.
const TOP_ROW_COUNT = 3;
const BOTTOM_ROW_COUNT = 4;

const REVIEW_CODE_PREFIX = "TOUR-";
const REVIEW_CODE_PATTERN = /^TOUR-[A-Z0-9]{8}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMPTY_REVIEW_FORM = {
  tour: "",
  title: "",
  rating: 5,
  review: "",
  name: "",
  email: "",
};

// Tour references look like TOUR-H8VUM5DN: an 8-char alphanumeric code
// prefixed with "TOUR-". Whatever the traveller types is normalised into
// that exact shape as they type.
const formatReviewCode = (value) => {
  const alphanumeric = value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .replace(/^TOUR/, "")
    .slice(0, 8);

  return alphanumeric ? `${REVIEW_CODE_PREFIX}${alphanumeric}` : "";
};

// Notifies the team by email that a new review has come in.
// Backed by /api/reviews/notify (Resend on the server).
async function sendReviewEmailNotification(payload) {
  const response = await fetch("/api/reviews/notify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ review: payload }),
  });

  if (!response.ok) {
    let message = "Failed to send review notification email";
    try {
      const data = await response.json();
      if (data?.error) message = data.error;
    } catch {
      // ignore parse errors, use default message
    }
    throw new Error(message);
  }

  return response.json().catch(() => ({}));
}

const StarRating = ({ rating = 5, size = "w-4 h-4" }) => {
  const filledStars = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
  const emptyStars = 5 - filledStars;

  return (
    <div className="flex gap-0.5">
      {[...Array(filledStars)].map((_, i) => (
        <svg
          key={`filled-${i}`}
          className={`${size} fill-current text-neutral-900`}
          viewBox="0 0 20 20"
        >
          <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
        </svg>
      ))}

      {[...Array(emptyStars)].map((_, i) => (
        <svg
          key={`empty-${i}`}
          className={`${size} fill-current text-neutral-200`}
          viewBox="0 0 20 20"
        >
          <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
        </svg>
      ))}
    </div>
  );
};

// Tour photo with a graceful fallback. If the path is wrong or the file is
// missing, the card shows a neutral placeholder instead of broken alt text.
const TourReviewImage = ({ src, alt }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="flex h-full w-full items-center justify-center bg-neutral-100 text-neutral-400"
      >
        <svg
          className="h-12 w-12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m3 19 6-10 4 6 2-3 6 7H3Z" />
          <circle cx="17" cy="7" r="1.6" />
        </svg>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
      loading="lazy"
    />
  );
};

// Avatar with an initial fallback if the photo fails to load.
const ReviewAvatar = ({ src, name, className = "h-9 w-9" }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${className} flex shrink-0 items-center justify-center rounded-full border-2 border-white bg-neutral-200 text-sm font-bold text-neutral-800 `}
        aria-hidden="true"
      >
        {(name || "?").charAt(0).toUpperCase()}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      onError={() => setFailed(true)}
      className={`${className} shrink-0 rounded-full border-2 border-white object-cover `}
      loading="lazy"
    />
  );
};

// Reviewer name + country/date. (The chat-bubble + number was removed:
// the star rating already lives in the card body.)
const ReviewMeta = ({ review }) => {
  return (
    <div className="mt-auto flex shrink-0 items-center border-t border-neutral-200 pt-3">
      <div className="flex w-full min-w-0 items-center gap-3">
        <ReviewAvatar
          src={resolveImage(review.avatar)}
          name={review.name}
          className="h-9 w-9"
        />

        <div className="min-w-0">
          <p className="break-words text-sm font-semibold leading-tight text-black">
            {review.name}
          </p>

          <p className="mt-1 break-words text-xs leading-snug text-gray-600">
            {review.country} · {review.date}
          </p>
        </div>
      </div>
    </div>
  );
};

// "Read full review" trigger.
// Mobile: a visible button.
// Desktop: the whole card is clickable and a cursor tooltip says so, so the
// button is visually hidden but stays reachable for keyboard / screen readers.
const ReadMoreButton = ({ onClick }) => (
  <button
    type="button"
    onClick={(e) => {
      e.stopPropagation();
      onClick();
    }}
    className="mb-3 flex w-fit shrink-0 items-center gap-1.5 text-xs font-semibold text-blue-700 transition hover:text-blue-600"
  >
    Read full review
    <svg
      className="h-3.5 w-3.5 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M7 17 17 7M8 7h9v9" />
    </svg>
  </button>
);

// Shared card shell used by every review card.
// - raises on hover (desktop)
// - soft blue rounded glow sits behind the raised card
// - a "Read full review" tooltip follows the cursor (desktop only)
const ReviewCardShell = ({
  onClick,
  wrapperClassName = "",
  cardClassName = "",
  children,
}) => {
  return (
    <div className={`group relative ${wrapperClassName}`} onClick={onClick}>
      <div className={`relative flex h-full w-full flex-col overflow-hidden border border-neutral-200 bg-white transition-colors duration-300 hover:border-blue-500 ${cardClassName}`}>
        {children}
      </div>
    </div>
  );
};

// Bottom-row / "see more" card.
const CompactReviewCard = ({ review, onOpen }) => (
  <ReviewCardShell
    wrapperClassName="h-full"
    onClick={() => onOpen(review)}
  >
    <div className="flex flex-grow flex-col p-4">
      <div className="mb-2">
        <StarRating rating={review.rating} />
      </div>

      <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-500">
        {review.tour}
      </p>

      <div className="mb-2 line-clamp-3 font-frank text-lg font-semibold leading-snug tracking-tight text-black lg:text-xl">
        {review.title}
      </div>

      <div className="relative mb-3">
        <p className="line-clamp-4 text-sm leading-relaxed text-gray-800">{review.desc}</p>
      </div>

      <ReadMoreButton onClick={() => onOpen(review)} />

      <ReviewMeta review={review} />
    </div>
  </ReviewCardShell>
);

// Full-detail modal opened from any card.
const ReviewModal = ({ review, onClose }) => {
  useEffect(() => {
    if (!review) return undefined;

    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [review, onClose]);

  if (!review) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Review: ${review.title}`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-none bg-white "
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close review"
          className="absolute right-3 top-3 z-30 flex h-9 w-9 items-center justify-center rounded-none bg-white/90 text-black  transition hover:bg-white"
        >
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          >
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>

        <div className="overflow-y-auto">
          {review.img && (
            <div className="relative h-48 shrink-0 overflow-hidden sm:h-60">
              <TourReviewImage
                src={resolveImage(review.img)}
                alt={review.tour}
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/10" />

              <div className="absolute bottom-3 left-4 z-20 flex flex-wrap items-center gap-2">
                <div className="rounded-none bg-white/90 px-2.5 py-1 text-xs font-bold text-black ">
                  {review.tour}
                </div>

                {review.verified && (
                  <div className="rounded-none bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-800 ">
                    Verified
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-3 p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <StarRating rating={review.rating} size="w-5 h-5" />
              <span className="text-sm font-bold text-blue-700">
                {review.rating} / 5
              </span>
            </div>

            <h3 className="font-frank text-2xl font-semibold leading-snug tracking-tight text-black sm:text-3xl">
              {review.title}
            </h3>

            <p className="whitespace-pre-line text-base leading-relaxed text-gray-800">
              {review.desc}
            </p>

            <div className="flex items-center gap-3 border-t border-neutral-200 pt-3">
              <ReviewAvatar
                src={resolveImage(review.avatar)}
                name={review.name}
                className="h-11 w-11"
              />

              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-black">
                  {review.name}
                </p>
                <p className="truncate text-sm text-gray-600">
                  {review.country} · {review.date}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const Chevron = ({ open }) => (
  <svg
    className={`h-4 w-4 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
  >
    <path d="m6 9 6 6 6-6" />
  </svg>
);

// -----------------------------------------------------------------------------
// "Leave your review" block
// -----------------------------------------------------------------------------
const HdIcon = () => (
  <svg
    className="h-7 w-7 sm:h-8 sm:w-8"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="2" y="5" width="20" height="14" rx="3" />
    <path d="M6.5 9v6M6.5 12h3M9.5 9v6" />
    <path d="M13 9v6h1.5a3 3 0 0 0 0-6H13Z" />
  </svg>
);

const DefaultNumberBadge = ({ children }) => (
  <div className="flex h-14 w-14 items-center justify-center rounded-none bg-black font-frank text-xl font-black text-white  sm:h-16 sm:w-16 sm:text-2xl">
    {children}
  </div>
);

const AnimatedNumberBadge = ({ children, NumberBadge }) => {
  const badgeRef = useRef(null);

  useLayoutEffect(() => {
    const badge = badgeRef.current;
    if (!badge) return undefined;

    const shine = badge.querySelector(".badge-shine");
    const wash = badge.querySelector(".badge-color-wash");

    const ctx = gsap.context(() => {
      gsap.set(badge, {
        transformOrigin: "center center",
        force3D: true,
        willChange: "transform",
      });

      gsap.set(shine, { xPercent: -150, force3D: true });
      gsap.set(wash, { opacity: 0 });

      const tl = gsap.timeline({ repeat: -1, repeatDelay: 1.35 });

      tl.to(
        badge,
        {
          scale: 1.025,
          duration: 1.2,
          yoyo: true,
          repeat: 1,
          ease: "sine.inOut",
        },
        0,
      )
        .to(
          wash,
          {
            opacity: 0.32,
            duration: 0.55,
            yoyo: true,
            repeat: 1,
            ease: "sine.inOut",
          },
          0,
        )
        .fromTo(
          shine,
          { xPercent: -150 },
          { xPercent: 260, duration: 0.62, ease: "power2.inOut" },
          0.18,
        )
        .fromTo(
          shine,
          { xPercent: -150 },
          { xPercent: 260, duration: 0.62, ease: "power2.inOut" },
          0.9,
        );
    }, badge);

    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={badgeRef}
      className="relative inline-flex shrink-0 overflow-hidden rounded-none"
    >
      <NumberBadge>{children}</NumberBadge>

      <span className="badge-color-wash pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgba(187,247,208,0.48),rgba(96,165,250,0.42),rgba(15,10,113,0.34))] mix-blend-screen" />
      <span className="badge-shine pointer-events-none absolute inset-y-0 left-[-65%] w-[46%] skew-x-[-22deg] bg-white/28" />
    </div>
  );
};

// Shown in place of the form once a review has been submitted successfully.
const ReviewSuccessPanel = ({ onClose }) => (
  <div className="flex flex-col items-center gap-4 bg-white/95 px-6 py-10 text-center sm:px-10 sm:py-12">
    <motion.div
      initial={{ scale: 0.4, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 18 }}
      className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-600 text-white  sm:h-20 sm:w-20"
    >
      <motion.svg
        width="30"
        height="30"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.5, delay: 0.15, ease: "easeOut" }}
      >
        <path d="M4 12.5 9.5 18 20 6" />
      </motion.svg>
    </motion.div>

    <motion.div
      initial={{ y: 10, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.25, duration: 0.4 }}
    >
      <p className="font-frank text-2xl font-bold text-black/85 sm:text-3xl">
        Review submitted!
      </p>
      <p className="mx-auto mt-3 max-w-md font-mont text-sm leading-6 text-black/60 sm:text-base">
        Thanks for sharing your trip. Our team checks every submission against
        your tour reference to keep things genuine, and yours will go live on
        the site within{" "}
        <span className="font-bold text-black/75">24–48 hours</span>.
      </p>
    </motion.div>

    <motion.button
      type="button"
      onClick={onClose}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.4 }}
      className="mt-2 rounded-none border border-black/10 px-5 py-2.5 font-bitter text-xs font-black uppercase tracking-[0.16em] text-black/60 transition hover:bg-black/[0.03]"
    >
      Close
    </motion.button>
  </div>
);

const labelClass =
  "mb-1.5 block font-bitter text-xs font-black uppercase tracking-[0.18em] text-black/45";
const fieldClass =
  "w-full rounded-none border border-black/10 bg-black/[0.03] px-4 py-2.5 font-mont text-black outline-none transition focus:border-black/20 focus:bg-white disabled:opacity-60";

const LeaveReviewBlock = ({
  NumberBadge = DefaultNumberBadge,
  onSubmitReview,
  onOpenChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [reviewCode, setReviewCode] = useState("");
  const [reviewForm, setReviewForm] = useState(EMPTY_REVIEW_FORM);
  // idle | submitting | success | error
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");

  const bannerShellRef = useRef(null);
  const bannerRef = useRef(null);

  // Tour dropdown is sourced straight from /src/data/tours.js.
  const tourOptions = useMemo(
    () =>
      Array.isArray(tours) ? tours.map((t) => t.title).filter(Boolean) : [],
    [],
  );

  const canSubmit =
    REVIEW_CODE_PATTERN.test(reviewCode) &&
    Boolean(reviewForm.title.trim()) &&
    Boolean(reviewForm.review.trim()) &&
    Boolean(reviewForm.name.trim()) &&
    EMAIL_PATTERN.test(reviewForm.email.trim()) &&
    status !== "submitting";

  // Let the parent know when the form opens/closes (used to pause the
  // mobile carousel while someone is typing).
  useEffect(() => {
    onOpenChange?.(isOpen);
  }, [isOpen, onOpenChange]);

  useEffect(() => {
    const open = () => setIsOpen(true);
    window.addEventListener("open-review-form", open);
    return () => window.removeEventListener("open-review-form", open);
  }, []);

  // Banner scroll animation
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      if (!bannerShellRef.current || !bannerRef.current) return;

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: bannerShellRef.current,
          start: "top 70%",
          end: "top 40%",
          scrub: true,
        },
      });

      tl.fromTo(
        bannerRef.current,
        {
          y: 0,
          backgroundColor: "rgba(255, 255, 255, 0)",
          boxShadow: "0 18px 40px rgba(0,0,0,0.05)",
        },
        {
          y: -8,
          backgroundColor: "rgba(255,255,255,0.98)",
          boxShadow: "0 24px 60px rgba(15,10,113,0.12)",
          ease: "none",
        },
        0,
      );
    }, bannerShellRef);

    return () => ctx.revert();
  }, [isOpen]);

  const updateField = (field) => (e) =>
    setReviewForm((prev) => ({ ...prev, [field]: e.target.value }));

  const closeForm = () => {
    setIsOpen(false);
    setStatus("idle");
    setError("");
    setReviewCode("");
    setReviewForm(EMPTY_REVIEW_FORM);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;

    const payload = { code: reviewCode, ...reviewForm };

    setStatus("submitting");
    setError("");

    try {
      if (onSubmitReview) {
        await onSubmitReview(payload);
      } else {
        await sendReviewEmailNotification(payload);
      }
      setStatus("success");
    } catch (err) {
      console.error("Review submission failed", err);
      setStatus("error");
      setError(
        err?.message ||
          "Something went wrong sending your review — please try again.",
      );
    }
  };

  const CloseFormButton = (
    <button
      type="button"
      onClick={closeForm}
      className="group flex items-center gap-3 rounded-none border border-black/10 bg-white px-4 py-2 font-bitter text-xs font-black uppercase tracking-[0.18em] text-black/70  transition duration-300 hover:-translate-y-0.5 hover:border-blue-400/40 hover:text-blue-700"
    >
      <span>Close form</span>

      <span className="flex h-8 w-8 items-center justify-center rounded-none bg-white text-black transition-transform duration-300 group-hover:translate-y-0.5">
        <Chevron open />
      </span>
    </button>
  );

  return (
    <div
      id="leave-review"
      ref={bannerShellRef}
      aria-labelledby="leave-review-title"
      className="relative mt-5 overflow-visible pb-2 pt-2 md:mt-6"
    >
      <div
        ref={bannerRef}
        className="relative z-20 overflow-hidden rounded-none border border-black/6 bg-white/88 "
      >
        {/* Header hidden once the submission succeeds */}
        {status !== "success" && (
          <div className="flex flex-col gap-4 p-4 transition-colors sm:p-5 lg:p-6">
            <div className="flex min-w-0 items-center gap-4 sm:gap-5">
              <div className="shrink-0">
                <AnimatedNumberBadge NumberBadge={NumberBadge}>
                  <HdIcon />
                </AnimatedNumberBadge>
              </div>

              <div className="min-w-0 flex-1">
                <p
                  className="font-bitter text-[10px] font-black uppercase tracking-[0.2em] sm:text-sm sm:tracking-[0.24em]"
                  style={{ color: "var(--color-brand-lightblue)" }}
                >
                  Feedback step
                </p>

                <p
                  id="leave-review-title"
                  className="mt-1 font-frank text-3xl font-semibold leading-[0.95] sm:text-5xl lg:text-6xl"
                  style={{ color: "var(--color-brand-darkblue)" }}
                >
                  Leave your review.
                </p>
              </div>

              {isOpen && (
                <div className="hidden shrink-0 items-center gap-3 md:flex">
                  {CloseFormButton}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <p className="max-w-2xl font-mont text-sm leading-6 text-black/60 sm:text-base">
                <span className="font-bold text-black">
                  Share your experience
                </span>{" "}
                using your tour reference and help future guests discover what
                made your route memorable.
              </p>

              {isOpen && (
                <div className="flex items-center gap-3 self-start md:hidden">
                  {CloseFormButton}
                </div>
              )}
            </div>

            {!isOpen && (
              <motion.button
                type="button"
                onClick={() => setIsOpen(true)}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                className="group relative flex w-full items-center justify-center gap-3 overflow-hidden rounded-none hero-gradient-bl px-6 py-4 font-frank text-base font-bold text-white  transition-shadow duration-300 hover: sm:text-lg"
              >
                <span className="pointer-events-none absolute inset-y-0 left-[-40%] w-1/3 -skew-x-12 bg-white/25 transition-transform duration-700 group-hover:translate-x-[260%]" />

                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="shrink-0"
                >
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
                </svg>

                <span className="tracking-[0.01em]">Write a review</span>

                <span className="rounded-none bg-white/20 px-2 py-0.5 font-bitter text-[10px] font-black uppercase tracking-[0.14em]">
                  2 min
                </span>
              </motion.button>
            )}
          </div>
        )}

        <AnimatePresence initial={false}>
          {isOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.28, ease: "easeOut" }}
              className="overflow-hidden"
            >
              {status === "success" ? (
                <ReviewSuccessPanel onClose={closeForm} />
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="grid gap-3 bg-white/92 p-4 sm:p-5 lg:grid-cols-2 lg:gap-4 lg:p-6"
                >
                  <div className="lg:col-span-2">
                    <label className={labelClass}>Tour reference</label>

                    <input
                      value={reviewCode}
                      onChange={(e) =>
                        setReviewCode(formatReviewCode(e.target.value))
                      }
                      placeholder="TOUR-H8VUM5DN"
                      disabled={status === "submitting"}
                      className="w-full rounded-none border border-black/10 bg-black/[0.03] px-4 py-2.5 font-mono text-base tracking-[0.14em] text-black outline-none transition focus:border-black/20 focus:bg-white disabled:opacity-60"
                    />

                    <p className="mt-1.5 text-xs text-black/45">
                      Use your tour reference from your booking confirmation, in
                      this format: TOUR-XXXXXXXX
                    </p>
                  </div>

                  <div>
                    <label className={labelClass}>Tour</label>

                    <select
                      value={reviewForm.tour}
                      onChange={updateField("tour")}
                      disabled={status === "submitting"}
                      className={fieldClass}
                    >
                      <option value="">Select a tour</option>

                      {tourOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>Rating</label>

                    <select
                      value={reviewForm.rating}
                      onChange={(e) =>
                        setReviewForm((prev) => ({
                          ...prev,
                          rating: Number(e.target.value),
                        }))
                      }
                      disabled={status === "submitting"}
                      className={fieldClass}
                    >
                      {[5, 4, 3, 2, 1].map((value) => (
                        <option key={value} value={value}>
                          {value} / 5
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>Review title</label>

                    <input
                      value={reviewForm.title}
                      onChange={updateField("title")}
                      placeholder="A route worth taking"
                      disabled={status === "submitting"}
                      className={fieldClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Your name</label>

                    <input
                      value={reviewForm.name}
                      onChange={updateField("name")}
                      placeholder="Aaliyah M"
                      disabled={status === "submitting"}
                      className={fieldClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Your email</label>

                    <input
                      type="email"
                      value={reviewForm.email}
                      onChange={updateField("email")}
                      placeholder="you@example.com"
                      disabled={status === "submitting"}
                      className={fieldClass}
                    />

                    <p className="mt-1.5 text-xs text-black/45">
                      Only used if we have a question about your review — never
                      shown publicly.
                    </p>
                  </div>

                  <div className="lg:col-span-2">
                    <label className={labelClass}>Your review</label>

                    <textarea
                      rows={4}
                      value={reviewForm.review}
                      onChange={updateField("review")}
                      placeholder="Tell future travellers what made this route special..."
                      disabled={status === "submitting"}
                      className={`${fieldClass} resize-none`}
                    />
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:col-span-2">
                    <p
                      className={`text-xs ${
                        status === "error" ? "text-red-600" : "text-black/45"
                      }`}
                    >
                      {status === "error"
                        ? error
                        : "Reviews can only be submitted with a valid tour reference and email."}
                    </p>

                    <div className="flex flex-col gap-3 sm:flex-row">
                      <button
                        type="button"
                        onClick={closeForm}
                        disabled={status === "submitting"}
                        className="rounded-none border border-black/10 px-5 py-2.5 font-bitter text-sm font-black text-black/70 transition hover:bg-black/[0.03] disabled:opacity-60"
                      >
                        Cancel
                      </button>

                      <button
                        type="submit"
                        disabled={!canSubmit}
                        className="hero-gradient-bl rounded-none px-5 py-2.5 font-bitter text-sm font-black text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {status === "submitting"
                          ? "Submitting…"
                          : "Submit review"}
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

const useIsMobileReviews = () => {
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.innerWidth < 768;
  });

  useEffect(() => {
    const update = () => {
      setIsMobile(window.innerWidth < 768);
    };

    update();

    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);

    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);

  return isMobile;
};

const TestimonialsSection = ({ NumberBadge, onSubmitReview, featuredQuote }) => {
  const isMobileReviews = useIsMobileReviews();
  const [activeTopReviewIndex, setActiveTopReviewIndex] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const [showMoreReviews, setShowMoreReviews] = useState(false);
  const [selectedReview, setSelectedReview] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const topTrackRef = useRef(null);
  const topCardRefs = useRef([]);

  // First 3 on top, next 4 on the bottom, the rest is collapsible.
  const topReviews = reviews.slice(0, TOP_ROW_COUNT);
  const bottomReviews = reviews.slice(
    TOP_ROW_COUNT,
    TOP_ROW_COUNT + BOTTOM_ROW_COUNT,
  );
  const extraReviews = reviews.slice(TOP_ROW_COUNT + BOTTOM_ROW_COUNT);

  // "See more" is hidden when there are 3 or fewer reviews overall.
  const showSeeMore = reviews.length > TOP_ROW_COUNT && extraReviews.length > 0;

  const closeModal = () => setSelectedReview(null);

  useEffect(() => {
    // Pause the mobile auto-rotation while a review or the form is open.
    if (
      hoveredIndex !== null ||
      topReviews.length <= 1 ||
      selectedReview ||
      isFormOpen
    )
      return undefined;

    const interval = window.setInterval(() => {
      setActiveTopReviewIndex((current) => (current + 1) % topReviews.length);
    }, 6000);

    return () => window.clearInterval(interval);
  }, [activeTopReviewIndex, hoveredIndex, topReviews.length, selectedReview, isFormOpen]);

  useLayoutEffect(() => {
    if (!isMobileReviews) return;

    const track = topTrackRef.current;
    const activeCard = topCardRefs.current[activeTopReviewIndex];

    if (!track || !activeCard) return;

    const targetLeft =
      activeCard.getBoundingClientRect().left -
      track.getBoundingClientRect().left + track.scrollLeft -
      (track.clientWidth - activeCard.clientWidth) / 2;

    track.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: "smooth",
    });
  }, [activeTopReviewIndex, isMobileReviews]);

  // Expanding/collapsing changes page height, so let ScrollTrigger
  // recalculate once the animation has settled.
  useLayoutEffect(() => {
    const timer = window.setTimeout(() => ScrollTrigger.refresh(), 600);
    return () => window.clearTimeout(timer);
  }, [showMoreReviews]);

  return (
    <div className={`w-full font-bitter ${featuredQuote ? "" : "px-4 py-4 md:py-5"}`}>
      <div className="mx-auto max-w-6xl">
        <div className="hero-gradient-bl flex items-center justify-between px-4 py-3 text-white sm:px-6">
          <h2 className="font-frank text-lg font-medium sm:text-xl">Guest reviews</h2>
          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            <span className="hidden text-xs sm:inline">{reviews.length} reviews</span>
            <span className="text-xs tabular-nums" aria-live="polite">{topReviews.length ? activeTopReviewIndex + 1 : 0} / {topReviews.length}</span>
            <div className="flex divide-x divide-white/25 border border-white/30">
              {[-1, 1].map((direction) => (
                <button key={direction} type="button" disabled={topReviews.length < 2}
                  aria-label={direction < 0 ? "Previous review" : "Next review"}
                  onClick={() => { setHoveredIndex(null); setActiveTopReviewIndex(i => (i + direction + topReviews.length) % topReviews.length); }}
                  className="grid h-9 w-9 place-items-center transition-colors hover:bg-white/20 focus-visible:outline focus-visible:outline-white disabled:opacity-40 sm:h-10 sm:w-10">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={`h-5 w-5 ${direction < 0 ? "rotate-180" : ""}`} aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
                </button>
              ))}
            </div>
          </div>
        </div>
        {featuredQuote}
        {/* top reviews
            mx-8 only on mobile (carousel); on md+ the row spans the full
            max-w-6xl so it lines up with the bottom row and Paystack pill. */}
        <div
          ref={topTrackRef}
          className="relative mt-3 flex min-w-0 snap-x snap-mandatory items-stretch gap-3 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none]
          md:mx-0 md:grid md:h-auto md:grid-cols-3 md:items-stretch md:gap-3 md:overflow-visible md:pb-0 [&::-webkit-scrollbar]:hidden"
        >
          {topReviews.map((review, index) => {
            const expanded = index === (hoveredIndex ?? activeTopReviewIndex);
            return (
              <div key={review.id} ref={(el) => { topCardRefs.current[index] = el; }}
                onMouseEnter={() => { if (!isMobileReviews) setHoveredIndex(index); }}
                onMouseLeave={() => setHoveredIndex(null)}
                onFocus={() => { if (!isMobileReviews) setHoveredIndex(index); }}
                onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHoveredIndex(null); }}
                className="group relative h-[29rem] w-full min-w-0 shrink-0 snap-center overflow-hidden border border-neutral-200 bg-[#242424] md:h-[30rem] md:w-full md:min-w-0">
                <div className={`absolute inset-x-0 top-0 overflow-hidden transition-[height] duration-[950ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${expanded ? "h-[32%] md:h-[36%]" : "h-1/2"}`}>
                  <TourReviewImage src={resolveImage(review.img)} alt={review.tour} />
                  <div className={`absolute bottom-3 left-3 right-3 flex flex-wrap gap-1.5 transition-[transform,opacity] duration-[800ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${expanded ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"}`}>
                    <span className="bg-white px-2.5 py-1 text-xs font-semibold text-black">{review.tour}</span>
                    {review.verified && <span className="bg-white px-2 py-1 text-xs text-neutral-700">Verified</span>}
                  </div>
                </div>
                <div className={`absolute inset-x-0 bottom-0 overflow-hidden transition-[height,background-color] duration-[950ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${expanded ? "h-[68%] bg-white md:h-[64%]" : "h-1/2 bg-[#242424]"}`}>
                  <button type="button" tabIndex={expanded ? -1 : 0} onClick={() => setActiveTopReviewIndex(index)} aria-label={`Show review by ${review.name}`} className={`absolute inset-0 flex flex-col items-center justify-center gap-3 px-4 text-center text-white transition-[transform,opacity] duration-[800ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${expanded ? "pointer-events-none -translate-y-16 opacity-0" : "translate-y-0 opacity-100"}`}>
                    <svg className="h-9 w-9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></svg>
                    <span className="font-frank text-xl font-medium">{review.name}</span>
                  </button>
                  <div inert={!expanded ? true : undefined} className={`absolute inset-0 flex flex-col overflow-y-auto p-4 transition-[transform,opacity] duration-[800ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${expanded ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-16 opacity-0"}`}>
                    <StarRating rating={review.rating} />
                    <h3 className="mt-2 shrink-0 line-clamp-2 font-frank text-xl font-semibold leading-snug text-black">{review.title}</h3>
                    <p className="my-2 min-h-0 line-clamp-3 text-sm leading-relaxed text-neutral-700">{review.desc}</p>
                    <ReadMoreButton onClick={() => setSelectedReview(review)} />
                    <ReviewMeta review={review} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-3 mb-4 flex items-center justify-center gap-1.5 md:hidden">
          {topReviews.map((review, index) => (
            <button
              key={`top-review-dot-${review.id}`}
              type="button"
              onClick={() => setActiveTopReviewIndex(index)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                index === activeTopReviewIndex
                  ? "w-7 bg-blue-700"
                  : "w-2 bg-black/20"
              }`}
              aria-label={`Show top review ${index + 1}`}
            />
          ))}
        </div>

        {/* bottom reviews: next 4 (md and up; mobile keeps the carousel only) */}
        {bottomReviews.length > 0 && (
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {bottomReviews.map((review) => (
              <CompactReviewCard
                key={review.id}
                review={review}
                onOpen={setSelectedReview}
              />
            ))}
          </div>
        )}

        {/* collapsible: anything past 7 reviews; hidden entirely for 3 or fewer */}
        {showSeeMore && (
          <div>
            <div
              className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out ${
                showMoreReviews
                  ? "grid-rows-[1fr] opacity-100"
                  : "grid-rows-[0fr] opacity-0"
              }`}
              aria-hidden={!showMoreReviews}
            >
              {/* Extra side/bottom padding so the blue hover glow isn't clipped */}
              <div className="-mx-3 min-h-0 overflow-hidden px-3">
                <div className="grid grid-cols-1 gap-3 pb-6 pt-3 sm:grid-cols-2 lg:grid-cols-4">
                  {extraReviews.map((review) => (
                    <CompactReviewCard
                      key={review.id}
                      review={review}
                      onOpen={setSelectedReview}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="mb-3 mt-4 flex justify-center">
              <button
                type="button"
                onClick={() => setShowMoreReviews((current) => !current)}
                aria-expanded={showMoreReviews}
                className="group flex items-center gap-3 rounded-none border border-black/10 bg-white px-4 py-2.5 text-xs font-black uppercase tracking-[0.18em] text-black/70  transition duration-300 hover:-translate-y-0.5 hover:border-blue-500 hover:text-blue-700"
              >
                <span>
                  {showMoreReviews
                    ? "Show fewer reviews"
                    : `See more reviews (${extraReviews.length})`}
                </span>

                <span className="flex h-7 w-7 items-center justify-center rounded-none bg-white text-black">
                  <Chevron open={showMoreReviews} />
                </span>
              </button>
            </div>
          </div>
        )}

        {/* leave your review */}
        {/* <LeaveReviewBlock
          NumberBadge={NumberBadge}
          onSubmitReview={onSubmitReview}
          onOpenChange={setIsFormOpen}
        /> */}
      </div>

      <ReviewModal review={selectedReview} onClose={closeModal} />


    </div>
  );
};

export default TestimonialsSection;