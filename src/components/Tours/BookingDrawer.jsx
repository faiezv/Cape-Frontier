import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import CheckoutSummary, {
  PRIVATE_TOUR_EXTRA_KEY as _PRIVATE_TOUR_EXTRA_KEY_IMPORT,
} from "../Booking/CheckoutSummary";
import TourOptions from "../TourDetails/TourOptions.jsx";
import KidsActivities from "../TourDetails/KidsActivities.jsx";
import { KIDS_ACTIVITIES } from "../../data/kidsActivities.js";
import { resolveImage } from "../../utils/ImageLoader";
import { useCurrency } from "../../utils/currency";
import CurrencySelector from "./CurrencySelector";
import {
  computePricing,
  convertPrice,
  formatMoney,
} from "../../utils/pricingEngine.js";

import { BAND_AGE, MAX_GUESTS } from "../Booking/BookingConstants.js";
import {
  GroupSizeSection,
  PickupLocationSection,
} from "../Booking/BookingSections.jsx";

// Hard fallback: if the import above is undefined (e.g. a stale duplicate
// CheckoutSummary is on disk), we still key the extras the same way the
// component does. This is the exact string CheckoutSummary writes.
const PRIVATE_TOUR_EXTRA_KEY = _PRIVATE_TOUR_EXTRA_KEY_IMPORT || "Private tour";

const DEFAULT_CENTER = { lat: -33.9249, lng: 18.4241 };
const PV_SPARKS = [0, 60, 120, 180, 240, 300];

// Private tour requests are POSTed here (no payment). Change to match your API.
const QUOTE_API_URL = "/api/quote-request";

export const CONTACT_EMAIL = "admin@cape-frontier.co.za";
export const CONTACT_NUMBER = "(+27)72 264 7284";
export const CONTACT_TEL = "+27722647284";

// ─── Reading the selected currency from the shared currency context ──────────
const CODE_RE = /^[A-Z]{3}$/;
const toCode = (v) => {
  if (!v) return null;
  if (typeof v === "string") {
    const u = v.trim().toUpperCase();
    return CODE_RE.test(u) ? u : null;
  }
  if (typeof v === "object")
    return toCode(v.code ?? v.currency ?? v.id ?? v.value);
  return null;
};
const getContextCurrency = (ctx) => {
  if (!ctx) return "ZAR";
  for (const k of [
    "currency",
    "code",
    "currencyCode",
    "selected",
    "selectedCurrency",
    "current",
    "active",
  ]) {
    const c = toCode(ctx[k]);
    if (c) return c;
  }
  for (const v of Object.values(ctx)) {
    if (typeof v === "string") {
      const c = toCode(v);
      if (c) return c;
    }
  }
  return "ZAR";
};

// ─── Booking / checkout helpers ──────────────────────────────────────────────

export const getTourSlug = (tour) =>
  tour?.slug ||
  String(tour?.title || tour?.info || "")
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const toMinorUnit = (amount, currency) => {
  const n = Number(amount);
  if (!Number.isFinite(n)) return 0;
  const zeroDecimal = new Set(["JPY", "KRW"]);
  return zeroDecimal.has(String(currency).toUpperCase())
    ? Math.round(n)
    : Math.round(n * 100);
};

const generateBookingReference = () =>
  `TOUR-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;

const formatDisplayTime = (value) => {
  if (!value) return "";
  const text = String(value).trim();
  if (!text || /\b(am|pm)\b/i.test(text)) return text;
  return text.replace(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g, (_, h, m) => {
    const hour = Number(h);
    return `${hour % 12 || 12}:${m} ${hour >= 12 ? "PM" : "AM"}`;
  });
};

const getPickupTime = (tour) => {
  const direct = tour?.pickupTime || tour?.startTime || tour?.departureTime;
  if (direct) return formatDisplayTime(direct);
  const pickupStop = tour?.stops?.find((s) => {
    const text = `${s?.id || ""} ${s?.name || ""}`.toLowerCase();
    return (text.includes("pickup") || text.includes("meeting")) && s?.time;
  });
  if (pickupStop?.time) return formatDisplayTime(pickupStop.time);
  const firstTimed = tour?.stops?.find((s) => s?.time);
  return firstTimed?.time
    ? formatDisplayTime(firstTimed.time)
    : "To be confirmed";
};

const getCheckoutStops = (tour) =>
  Array.isArray(tour?.stops)
    ? tour.stops
        .map((stop, i) => ({
          id: stop?.id || i + 1,
          name: stop?.name || stop?.title || `Stop ${i + 1}`,
          time: formatDisplayTime(stop?.time || ""),
          duration: stop?.duration || "",
        }))
        .filter((s) => s.name)
    : [];

// Today + n days as YYYY-MM-DD in the visitor's local time
const addDaysISO = (n = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};

// ─── Seat helpers (same logic as Booking.jsx) ────────────────────────────────

const deriveSeatState = (assignments) => {
  const bandCounts = { adult: 0, teen: 0, child: 0, toddler: 0 };
  const childAgesArr = [];
  let participantCount = 0;
  for (const band of assignments || []) {
    if (!band) continue;
    bandCounts[band] = (bandCounts[band] || 0) + 1;
    participantCount++;
    const age = BAND_AGE[band];
    if (age !== undefined) childAgesArr.push(age);
  }
  return {
    bandCounts,
    adults: Math.max(bandCounts.adult, 1),
    childAges: childAgesArr,
    children: bandCounts.child,
    teens: bandCounts.teen,
    toddlers: bandCounts.toddler,
    participantCount,
  };
};

const syncSeatDerived = (prev, assignments) => {
  const d = deriveSeatState(assignments);
  const maxEmails = Math.max(d.participantCount - 1, 0);
  return {
    ...prev,
    seatAssignments: assignments,
    adults: String(d.adults),
    children: String(d.children),
    childAges: d.childAges,
    participants: String(d.participantCount),
    participantEmails: (prev.participantEmails || []).slice(0, maxEmails),
    ccParticipants: maxEmails === 0 ? false : prev.ccParticipants,
  };
};

const startingSeats = (minPeople) => {
  const start = Math.max(1, Math.min(minPeople, MAX_GUESTS));
  const assignments = Array(MAX_GUESTS).fill(null);
  for (let i = 0; i < start; i++) assignments[i] = "adult";
  return assignments;
};

// ─── Floating-label input ────────────────────────────────────────────────────
function FloatingField({
  id,
  label,
  alwaysFloat = false,
  className = "",
  ...props
}) {
  return (
    <div className={`relative ${className}`}>
      <input
        id={id}
        placeholder=" "
        {...props}
        className="peer block w-full rounded-xl border border-neutral-300 bg-white px-3.5 pb-2.5 pt-3 text-base text-neutral-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 sm:text-sm"
      />
      <label
        htmlFor={id}
        className={`pointer-events-none absolute left-3 origin-left rounded bg-white px-1 font-semibold text-neutral-400 transition-all duration-200 ease-out
          peer-focus:top-0 peer-focus:-translate-y-1/2 peer-focus:text-[11px] peer-focus:text-blue-600
          peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:-translate-y-1/2 peer-[:not(:placeholder-shown)]:text-[11px]
          ${
            alwaysFloat
              ? "top-0 -translate-y-1/2 text-[11px]"
              : "top-1/2 -translate-y-1/2 text-sm"
          }`}
      >
        {label}
      </label>
    </div>
  );
}

// ─── Booking drawer ──────────────────────────────────────────────────────────

export default function BookingDrawer({ tour, onClose, embedded = false, onPrevTour, onNextTour, tourPosition }) {
  const minPeople = tour?.minPeople ?? 1;
  const childFriendly = tour?.childFriendly !== false;
  const daysInAdvance = Math.max(Number(tour?.daysInAdvance) || 0, 0);
  const minDate = addDaysISO(daysInAdvance);
  const supportedCurrencies =
    tour.supportedCurrencies?.length > 0
      ? tour.supportedCurrencies
      : ["ZAR", "USD", "EUR", "GBP"];

  const tourDescription = String(
    tour?.description || tour?.summary || tour?.shortDescription || "",
  ).trim();
  const detailsHref = tour?.detailsPath || `/tours/${getTourSlug(tour)}`;

  const currencyCtx = useCurrency();
  const chosenCurrency = getContextCurrency(currencyCtx);
  const currency = supportedCurrencies.includes(chosenCurrency)
    ? chosenCurrency
    : "ZAR";
  const [formData, setFormData] = useState(() =>
    syncSeatDerived(
      {
        fullName: "",
        mobile: "",
        email: "",
        date: "",
        selectedExtras: {},
        seatAssignments: Array(MAX_GUESTS).fill(null),
        adults: "1",
        children: "0",
        childAges: [],
        participants: "0",
        pickupLocation: "",
        pickupCoords: null,
        isPrivate: false,
        isCustom: false,
        ccParticipants: false,
        participantEmails: [],
        selectedKidsActivity: null,
        selectedOption: null,
        notes: "",
      },
      startingSeats(minPeople),
    ),
  );
  const patch = (p) => setFormData((prev) => ({ ...prev, ...p }));

  // ── Private tour (price on request) ───────────────────────────────
  const privateRequested = !!formData.selectedExtras?.[PRIVATE_TOUR_EXTRA_KEY];

  // The private flag has no price, so keep it out of the pricing engine and
  // the price-verification request.
  const engineExtras = useMemo(() => {
    const { [PRIVATE_TOUR_EXTRA_KEY]: _ignored, ...rest } =
      formData.selectedExtras || {};
    return rest;
  }, [formData.selectedExtras]);

  const [quoteSent, setQuoteSent] = useState(false);
  const [quoteRef, setQuoteRef] = useState("");

  // Pickup / map
  const [mapCenter, setMapCenter] = useState(DEFAULT_CENTER);
  const [markerPosition, setMarkerPosition] = useState(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState("");
  // The map stays hidden until the user searches an address and a result is found
  const [mapRevealed, setMapRevealed] = useState(false);
  const pickupFeedbackRef = useRef(null);

  // Price verification + payment
  const [verifyStatus, setVerifyStatus] = useState("idle"); // idle | pending | verified | failed
  const [verifyError, setVerifyError] = useState("");
  const [verifiedToken, setVerifiedToken] = useState(null);
  const [verifyRetry, setVerifyRetry] = useState(0);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");
  const [fadeOut, setFadeOut] = useState(false);

  const scrollRef = useRef(null);
  const heroRef = useRef(null);

  // Un-tick private → clear any "request sent" state
  useEffect(() => {
    if (!privateRequested) setQuoteSent(false);
  }, [privateRequested]);

  // FIX: clear any stale error banner when the private flag flips.
  // Without this, an earlier "Please wait for the price to be verified."
  // banner survives the toggle and looks like the button is stuck.
  useEffect(() => {
    setPayError("");
  }, [privateRequested]);

  // One-shot checkout-button flourish when Private tour is switched on
  const [btnBurst, setBtnBurst] = useState(0);
  const [btnPlaying, setBtnPlaying] = useState(false);
  useEffect(() => {
    if (!privateRequested) {
      setBtnPlaying(false);
      return undefined;
    }
    setBtnBurst((n) => n + 1);
    setBtnPlaying(true);
    const t = setTimeout(() => setBtnPlaying(false), 1000);
    return () => clearTimeout(t);
  }, [privateRequested]);

  // Lock page scroll while the standalone drawer is open
  useEffect(() => {
    if (embedded) return undefined;
    const html = document.documentElement.style.overflow;
    const body = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    window.lenis?.stop?.();
    const onKey = (e) => e.key === "Escape" && !paying && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = html;
      document.body.style.overflow = body;
      window.lenis?.start?.();
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, paying, embedded]);

  // Scroll-linked header
  useEffect(() => {
    const el = scrollRef.current;
    const hero = heroRef.current;
    if (!el || !hero) return undefined;

    let range = 1;
    let raf = 0;

    function update() {
      raf = 0;
      const p = Math.min(Math.max(el.scrollTop / range, 0), 1);
      el.style.setProperty("--p", p.toFixed(4));
    }
    function measure() {
      range = Math.max(hero.offsetHeight, 1);
      update();
    }
    function onScroll() {
      if (!raf) raf = requestAnimationFrame(update);
    }

    measure();
    el.addEventListener("scroll", onScroll, { passive: true });
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(measure)
        : null;
    ro?.observe(hero);
    return () => {
      el.removeEventListener("scroll", onScroll);
      ro?.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // ── Derived seat state ────────────────────────────────────────────
  const seatDerived = useMemo(
    () => deriveSeatState(formData.seatAssignments),
    [formData.seatAssignments],
  );
  const adultCount = seatDerived.adults;
  const childAges = seatDerived.childAges;
  const bandCounts = seatDerived.bandCounts;
  const participantCount = seatDerived.participantCount;
  const toddlers = seatDerived.toddlers;
  const children = seatDerived.children;
  const teens = seatDerived.teens;

  // ── Seat handlers ─────────────────────────────────────────────────
  const handleSeatTap = (seatIndex) => {
    if (seatIndex < 0 || seatIndex >= MAX_GUESTS) return;

    const assignments =
      formData.seatAssignments || Array(MAX_GUESTS).fill(null);
    const current = assignments[seatIndex];

    if (current) {
      if (participantCount - 1 < Math.max(minPeople, 1)) return;
      if (current === "adult") {
        const adultSeats = assignments.filter((a) => a === "adult").length;
        if (adultSeats <= 1) return;
      }
      setFormData((prev) => {
        const p = prev.seatAssignments || Array(MAX_GUESTS).fill(null);
        const next = [...p];
        next[seatIndex] = null;
        return syncSeatDerived(prev, next);
      });
      return;
    }

    setFormData((prev) => {
      const p = prev.seatAssignments || Array(MAX_GUESTS).fill(null);
      const next = [...p];
      next[seatIndex] = "adult";
      return syncSeatDerived(prev, next);
    });
  };

  const handleBandChange = (bandKey, delta) => {
    setFormData((prev) => {
      const p = [...(prev.seatAssignments || Array(MAX_GUESTS).fill(null))];
      if (delta > 0) {
        const i = p.findIndex((a) => !a);
        if (i === -1) return prev;
        p[i] = bandKey;
      } else {
        const i = p.lastIndexOf(bandKey);
        if (i === -1) return prev;
        p[i] = null;
      }
      return syncSeatDerived(prev, p);
    });
  };

  const handleResetSeats = () => {
    setFormData((prev) => syncSeatDerived(prev, startingSeats(minPeople)));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // ── Completion flags ──────────────────────────────────────────────
  const contactDetailsComplete = Boolean(
    formData.fullName.trim() && formData.mobile.trim() && formData.email.trim(),
  );
  const dateDetailsComplete = Boolean(
    formData.date && formData.date >= minDate,
  );
  const pickupDetailsComplete = Boolean(formData.pickupCoords);
  const optionsOk =
    !(Array.isArray(tour.options) && tour.options.length > 0) ||
    Boolean(formData.selectedOption);
  const detailsReady =
    contactDetailsComplete &&
    dateDetailsComplete &&
    pickupDetailsComplete &&
    optionsOk;

  // ── Pricing (single source of truth: pricingEngine) ───────────────
  const pricing = useMemo(
    () =>
      computePricing({
        tour,
        childAges,
        adultCount,
        currency,
        selectedOption: formData.selectedOption,
        selectedExtras: engineExtras,
        formData,
        kidsActivities: KIDS_ACTIVITIES,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      tour,
      JSON.stringify(childAges),
      adultCount,
      currency,
      formData.selectedOption,
      JSON.stringify(engineExtras),
      formData.isPrivate,
      formData.isCustom,
      formData.selectedKidsActivity,
    ],
  );

  // Private tour overrides the price: label says "On request", amount is 0.
  const totalAmountLabel = privateRequested
    ? "On request"
    : formatMoney(pricing.finalTotal, currency);
  const totalMinorUnit = privateRequested
    ? 0
    : toMinorUnit(pricing.finalTotal, currency);
  const zeroIfPrivate = (v) => (privateRequested ? 0 : v);

  // ── Pre-flight price verification (skipped for private tours) ─────
  useEffect(() => {
    if (pricing.isCustomQuote || privateRequested) {
      setVerifyStatus("idle");
      setVerifyError("");
      setVerifiedToken(null);
      return;
    }

    const ready =
      contactDetailsComplete &&
      dateDetailsComplete &&
      pickupDetailsComplete &&
      (!pricing.hasOptions || formData.selectedOption);

    if (!ready) {
      setVerifyStatus("idle");
      setVerifyError("");
      setVerifiedToken(null);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    setVerifyStatus("pending");
    setVerifyError("");
    setVerifiedToken(null);

    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/verify-price", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            tourId: tour.id ?? getTourSlug(tour),
            adultCount,
            childAges,
            currency,
            selectedOption: formData.selectedOption,
            selectedExtras: engineExtras,
            isPrivate: formData.isPrivate,
            isCustom: formData.isCustom,
            selectedKidsActivity: formData.selectedKidsActivity,
          }),
        });
        if (cancelled) return;

        const contentType = res.headers.get("content-type") || "";
        if (
          res.status === 404 ||
          res.status === 405 ||
          contentType.includes("text/html")
        ) {
          console.warn(
            "[Tours] /api/verify-price unavailable; using client-side price.",
          );
          setVerifyStatus("verified");
          setVerifiedToken(null);
          return;
        }
        if (!res.ok) {
          let detail = "";
          try {
            const j = await res.json();
            detail = j?.error || j?.message || "";
          } catch {
            /* not JSON */
          }
          throw new Error(detail || `HTTP ${res.status}`);
        }
        const data = await res.json();
        if (cancelled) return;
        if (data?.isCustomQuote) {
          setVerifyStatus("idle");
          return;
        }
        setVerifyStatus("verified");
        setVerifiedToken(data?.token || null);
      } catch (err) {
        if (cancelled || err.name === "AbortError") return;
        console.error("[Tours] Price verification failed:", err);
        setVerifyStatus("failed");
        setVerifyError(err?.message || "Price verification failed");
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    tour,
    adultCount,
    JSON.stringify(childAges),
    currency,
    formData.selectedOption,
    JSON.stringify(engineExtras),
    formData.isPrivate,
    formData.isCustom,
    formData.selectedKidsActivity,
    contactDetailsComplete,
    dateDetailsComplete,
    pickupDetailsComplete,
    pricing.isCustomQuote,
    pricing.hasOptions,
    privateRequested,
    verifyRetry,
  ]);

  // ── Pickup handlers ────────────────────────────────────────────────
  const handlePickupInputChange = (e) => {
    const { value } = e.target;
    setMarkerPosition(null);
    setFormData((prev) => ({
      ...prev,
      pickupLocation: value,
      pickupCoords: null,
    }));
  };

  const applyPickup = (coords, location) => {
    setMarkerPosition(coords);
    setMapCenter(coords);
    setFormData((prev) => ({
      ...prev,
      pickupLocation: location,
      pickupCoords: coords,
    }));
  };

  const handleMapPick = async (coords) => {
    setLocationError("");
    applyPickup(coords, `${coords.lat.toFixed(6)}, ${coords.lng.toFixed(6)}`);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${coords.lat}&lon=${coords.lng}`,
      );
      const data = await res.json();
      if (data?.display_name) {
        setFormData((prev) =>
          prev.pickupCoords?.lat === coords.lat &&
          prev.pickupCoords?.lng === coords.lng
            ? { ...prev, pickupLocation: data.display_name }
            : prev,
        );
      }
    } catch {
      /* keep the coordinate label */
    }
  };

  const handleFindAddress = async () => {
    const query = formData.pickupLocation.trim();
    if (!query) {
      setLocationError("Enter a pickup address first.");
      return;
    }
    try {
      setLocationLoading(true);
      setLocationError("");
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(query)}`,
      );
      if (!res.ok) throw new Error("Search failed");
      const data = await res.json();
      if (!data.length) {
        setLocationError("No matching location found.");
        return;
      }
      const result = data[0];
      applyPickup(
        { lat: Number(result.lat), lng: Number(result.lon) },
        result.display_name || formData.pickupLocation,
      );
      // Reveal the map (it slides open, then flies to the found location)
      setMapRevealed(true);
    } catch {
      setLocationError("Could not find that address.");
    } finally {
      setLocationLoading(false);
    }
  };

  // ── Pay (or, for a private tour, request a quote) ─────────────────
  const handlePay = async (e) => {
    e?.preventDefault();
    if (paying || quoteSent) return;
    setPayError("");

    // Read the flag at click time so a stale closure can't send a private
    // request down the paid path.
    const isPrivateNow = !!formData.selectedExtras?.[PRIVATE_TOUR_EXTRA_KEY];

    // ── Shared validation (private + paid) ──
    if (!contactDetailsComplete) {
      setPayError("Please add your name, mobile and email.");
      return;
    }
    if (!formData.date) {
      setPayError("Please choose a tour date.");
      return;
    }
    if (!dateDetailsComplete) {
      setPayError(
        `This tour needs ${daysInAdvance} day${daysInAdvance === 1 ? "" : "s"} notice. Earliest date is ${minDate}.`,
      );
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      setPayError("Please check your email address.");
      return;
    }
    if (!pickupDetailsComplete) {
      setPayError(
        "Please set your pickup point (search an address or tap the map).",
      );
      return;
    }
    if (!optionsOk) {
      setPayError("Please choose a tour option.");
      return;
    }

    // ── Paid-only checks. Private tours never reach these. ──
    if (!isPrivateNow) {
      if (pricing.isCustomQuote) {
        setPayError(
          "This group size needs a custom quote. Please contact us to book.",
        );
        return;
      }
      if (verifyStatus === "failed") {
        setVerifyRetry((n) => n + 1);
        return;
      }
      if (verifyStatus !== "verified") {
        setPayError("Please wait for the price to be verified.");
        return;
      }
      if (!Number.isFinite(totalMinorUnit) || totalMinorUnit < 1) {
        setPayError("Invalid total amount. Please check your booking.");
        return;
      }
    }

    setPaying(true);

    try {
      // ── Build payloads ──
      const find = (prefix) =>
        tour.pricing?.find((p) => p.category?.toLowerCase().startsWith(prefix));
      const optionObj = tour.options?.find(
        (o) => o.id === formData.selectedOption,
      );

      let adultBase =
        Number((find("adult") || tour.pricing?.[0])?.pricePerPerson) || 0;
      if (optionObj && typeof optionObj.pricePerPerson === "number") {
        adultBase = optionObj.pricePerPerson;
      }

      const zero = (v) => (isPrivateNow ? 0 : v);
      const adultPrice = zero(convertPrice(adultBase, currency));
      const teenPrice = zero(
        convertPrice(Number(find("teen")?.pricePerPerson) || 0, currency),
      );
      const childPrice = zero(
        convertPrice(Number(find("child")?.pricePerPerson) || 0, currency),
      );
      const toddlerPrice = zero(
        convertPrice(Number(find("toddler")?.pricePerPerson) || 0, currency),
      );

      const finalMinor = isPrivateNow ? 0 : totalMinorUnit;
      const finalLabel = isPrivateNow ? "On request" : totalAmountLabel;

      const pickupTimeLabel = getPickupTime(tour);
      const checkoutStops = getCheckoutStops(tour);
      const bookingReference = generateBookingReference();
      const notes = formData.isCustom ? formData.notes : "";
      const participantEmails = (formData.participantEmails || [])
        .map((x) => x.trim())
        .filter(Boolean);

      const pricingSummary = {
        currency,
        adults: adultCount,
        children,
        toddlers,
        teens,
        adultPrice,
        teenPrice,
        childPrice,
        toddlerPrice,
        participants: participantCount,
        subtotalBeforeDiscount: zero(pricing.originalSubtotal),
        groupDiscountPercent: zero(pricing.groupDiscountPercent),
        groupDiscountAmount: zero(pricing.groupDiscountAmount),
        discountedTourSubtotal: zero(pricing.discountedSubtotal),
        extrasTotal: zero(pricing.extrasTotal),
        kidsActivityFee: zero(pricing.kidsActivityTotal),
        isPrivate: formData.isPrivate || isPrivateNow,
        privateFee: zero(pricing.privateFee),
        isCustom: formData.isCustom,
        customFee: zero(pricing.customFee),
        totalPrice: zero(pricing.finalTotal),
        totalMinorUnit: finalMinor,
        totalAmountLabel: finalLabel,
        privateTourRequested: isPrivateNow,
        priceOnRequest: isPrivateNow,
      };

      const bookingDetails = {
        fullName: formData.fullName.trim(),
        mobile: formData.mobile.trim(),
        email: formData.email.trim(),
        date: formData.date,
        adults: adultCount,
        children,
        toddlers,
        teens,
        childAges,
        participants: String(participantCount),
        participantEmails,
        ccParticipantEmails: formData.ccParticipants ? participantEmails : [],
        ccParticipants: Boolean(formData.ccParticipants),
        seatAssignments: formData.seatAssignments,
        pickupLocation: formData.pickupLocation,
        pickupCoords: formData.pickupCoords,
        pickupTimeLabel,
        isPrivate: formData.isPrivate || isPrivateNow,
        isCustom: formData.isCustom,
        selectedOption: formData.selectedOption,
        selectedExtras: formData.selectedExtras || {},
        selectedKidsActivity: formData.selectedKidsActivity,
        kidsActivityFee: zero(pricing.kidsActivityTotal),
        customerNotes: notes,
        pricingOptions: {
          ...pricingSummary,
          privateFee: zero(pricing.privateFee),
          customFee: zero(pricing.customFee),
          subtotalBeforeGroupDiscount: zero(pricing.originalSubtotal),
          estimatedTotal: zero(pricing.finalTotal),
        },
      };

      const emailPayload = {
        bookingReference,
        bookingRef: bookingReference,
        customerName: bookingDetails.fullName,
        customerEmail: bookingDetails.email,
        mobile: bookingDetails.mobile,
        tourTitle: tour.title || tour.info,
        tourId: tour.id,
        tourSlug: tour.slug,
        tourStops: checkoutStops,
        stops: checkoutStops,
        date: bookingDetails.date,
        pickupTime: pickupTimeLabel,
        participants: bookingDetails.participants,
        participantEmails: bookingDetails.participantEmails,
        ccParticipantEmails: bookingDetails.ccParticipantEmails,
        ccParticipants: bookingDetails.ccParticipants,
        isPrivate: bookingDetails.isPrivate,
        isCustom: bookingDetails.isCustom,
        pricingOptions: bookingDetails.pricingOptions,
        pricingSummary,
        customerNotes: notes,
        pickupLocation: bookingDetails.pickupLocation || "Not provided",
        pickupCoords: bookingDetails.pickupCoords || null,
        selectedCurrency: currency,
        totalAmount: finalLabel,
        policyAcknowledgement: {
          customerBooksOwnGroup: true,
          participantsMustMatchOwnParty: true,
          lowerRatesRequireFullSelectedGroupPayment: true,
          finalPickupVehicleOperationallyConfirmed: true,
        },
      };

      // ════════════════════════════════════════════════════════════
      // PRIVATE TOUR: quote request only. No verify, no Paystack.
      // ════════════════════════════════════════════════════════════
      if (isPrivateNow) {
        const res = await fetch(QUOTE_API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...emailPayload,
            requestType: "private-tour-quote",
            privateTourRequested: true,
            priceOnRequest: true,
            amount: 0,
            totalPrice: 0,
            totalMinorUnit: 0,
            bookingDetails,
          }),
        });

        const raw = await res.text();
        let data = null;
        try {
          data = JSON.parse(raw);
        } catch {
          data = null;
        }

        if (!res.ok || (data && data.error)) {
          throw new Error(
            data?.error || `Could not send your request (HTTP ${res.status}).`,
          );
        }
        if (!data) {
          throw new Error(
            `The quote API (${QUOTE_API_URL}) isn't reachable. Check your backend route.`,
          );
        }

        setQuoteRef(bookingReference);
        setQuoteSent(true);
        setPaying(false);
        return;
      }

      // ════════════════════════════════════════════════════════════
      // PAID BOOKING: Paystack
      // ════════════════════════════════════════════════════════════
      const snapshot = {
        tour,
        bookingDetails,
        selectedCurrency: currency,
        totalAmountLabel,
        pricingSummary,
        checkoutStops,
        notes,
        bookingReference,
        emailPayload,
        paymentProvider: "paystack",
        savedAt: new Date().toISOString(),
      };

      sessionStorage.setItem("lastCheckout", JSON.stringify(snapshot));

      const res = await fetch("/api/paystack-initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: bookingDetails.email,
          amount: totalMinorUnit,
          currency,
          bookingReference,
          callbackUrl: `${window.location.origin}/success`,
          priceToken: verifiedToken || undefined,
          metadata: {
            bookingReference,
            tourId: tour.id,
            tourSlug: tour.slug,
            tourTitle: tour.title || tour.info,
            customerName: bookingDetails.fullName,
            customerEmail: bookingDetails.email,
            mobile: bookingDetails.mobile,
            participants: bookingDetails.participants,
            totalAmountLabel,
          },
        }),
      });

      const raw = await res.text();
      let data = null;
      try {
        data = JSON.parse(raw);
      } catch {
        data = null;
      }
      if (!data) {
        const looksLikeHtml = /^\s*<(!doctype|html)/i.test(raw);
        throw new Error(
          looksLikeHtml
            ? "The payment API (/api/paystack-initialize) isn't reachable. Run the site with your serverless dev server (e.g. `vercel dev`) or proxy /api to your backend."
            : `Unexpected response from payment server (HTTP ${res.status}).`,
        );
      }
      if (!res.ok)
        throw new Error(data.error || "Could not start Paystack checkout.");
      if (!data.authorization_url || !data.reference) {
        throw new Error("Paystack did not return a payment URL.");
      }

      sessionStorage.setItem(
        "lastCheckout",
        JSON.stringify({
          ...snapshot,
          paystackReference: data.reference,
          accessCode: data.access_code || "",
          authorizationUrl: data.authorization_url,
        }),
      );

      setFadeOut(true);
      await new Promise((r) => window.setTimeout(r, 350));
      window.location.href = data.authorization_url;
    } catch (err) {
      console.error("Checkout error:", err);
      setPayError(
        err.message ||
          (isPrivateNow
            ? "Could not send your request."
            : "Could not start Paystack payment."),
      );
      setPaying(false);
    }
  };

  const payLabel = privateRequested
    ? paying
      ? "Sending request…"
      : "Request private tour quote"
    : paying
      ? "Redirecting to Paystack…"
      : pricing.isCustomQuote
        ? "Custom quote needed"
        : verifyStatus === "pending"
          ? "Verifying price…"
          : verifyStatus === "failed"
            ? "Retry price check"
            : `Pay ${totalAmountLabel}`;

  const payDisabled = privateRequested
    ? paying || quoteSent
    : paying || verifyStatus === "pending" || pricing.isCustomQuote;

  const hintClass = "px-1 text-[11px] leading-4 text-neutral-500";

  // ─── The drawer panel (shared by standalone + embedded) ───────────
  const panel = (
    <div
      className={`relative flex ${
        embedded
          ? "h-full min-h-0 w-full"
          : "h-full max-h-[52rem] w-full max-w-3xl"
      }`}
      style={
        embedded
          ? undefined
          : { animation: "tourDrawerIn 0.3s cubic-bezier(0.16,1,0.3,1) both" }
      }
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className={`flex h-full min-h-0 w-full flex-col overflow-hidden bg-white ${
          embedded ? "" : "shadow-2xl"
        }`}
      >
        <div
          ref={scrollRef}
          data-lenis-prevent
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
          style={{ "--p": 0 }}
        >
          {!embedded && (
            <div
              ref={heroRef}
              className="relative h-52 overflow-hidden bg-neutral-900 sm:h-60"
            >
              <img
                src={resolveImage(tour.image)}
                alt=""
                className="absolute inset-0 h-full w-full object-cover grayscale-[15%] will-change-transform"
                style={{
                  transform:
                    "translate3d(0, calc(var(--p) * 36px), 0) scale(1.12)",
                }}
                onError={(e) => {
                  e.currentTarget.src = "/images/content/random/1.webp";
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-black/25" />
            </div>
          )}

          <div className="space-y-5 bg-[#faf9f7] px-4 pb-6 pt-3 sm:px-6 xl:px-7">
            <header key={tour.id ?? tour.title} className="bd-intro relative isolate overflow-hidden rounded-xl border border-neutral-200 bg-white p-5 sm:p-6">
              <div aria-hidden="true" className="bd-rays pointer-events-none absolute inset-0 -z-10" />
              <div aria-hidden="true" className="bd-sweep pointer-events-none absolute inset-x-0 top-0 h-px" />
              <div className="bd-enter flex items-center gap-2 text-xs font-bold text-neutral-600">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-50 text-blue-600"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="4" y="6" width="16" height="15" rx="2"/><path d="M8 3v6m8-6v6M4 11h16m4 5 2 2 4-4"/></svg></span>
                <span>01 / Book your tour</span>
              </div>

              <h2 className="bd-enter mt-4 text-2xl font-bold leading-tight tracking-tight text-neutral-950 sm:text-3xl">
                {tour.title}
              </h2>

              {(tour.duration || tour.location) && (
                <div className="bd-enter mt-3 flex flex-wrap items-center gap-2">
                  {tour.duration && (
                    <span className="inline-flex items-center rounded-md border border-neutral-200 bg-[#faf9f7] px-2.5 py-1.5 text-xs font-semibold text-neutral-700">
                      {tour.duration}
                    </span>
                  )}
                  {tour.location && (
                    <span className="inline-flex items-center rounded-md border border-neutral-200 bg-[#faf9f7] px-2.5 py-1.5 text-xs font-semibold text-neutral-700">
                      {tour.location}
                    </span>
                  )}
                </div>
              )}

              <div className="mt-4">
                {tourDescription && (
                  <p className="bd-enter line-clamp-4 text-sm leading-relaxed text-neutral-600">
                    {tourDescription}
                  </p>
                )}
              </div>
              <Link
                to={detailsHref}
                className="group relative -mx-5 -mb-5 mt-5 flex items-center justify-center gap-2 overflow-hidden bg-blue-600 px-5 py-3.5 text-sm font-bold text-white transition-colors hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-white sm:-mx-6 sm:-mb-6 sm:mt-6"
              >
                <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -translate-x-full skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 group-hover:translate-x-[400%] motion-reduce:hidden" />
                See full tour details
                <span aria-hidden="true" className="transition-transform group-hover:translate-x-1 motion-reduce:transition-none">→</span>
              </Link>
            </header>

            {Array.isArray(tour.options) && tour.options.length > 0 && (
              <TourOptions
                compact
                tour={tour}
                selectedOption={formData.selectedOption}
                onOptionChange={(id) => patch({ selectedOption: id })}
                currency={currency}
              />
            )}

            <form
              id="booking-drawer-form"
              onSubmit={(e) => e.preventDefault()}
              className="grid min-w-0 grid-cols-1 gap-4 xl:gap-5"
            >
              <div className="grid grid-cols-1 gap-3.5 rounded-xl border border-neutral-200 bg-white p-4 sm:grid-cols-2">
                <div className="sm:col-span-2"><p className="text-xs font-bold text-blue-600">02 / Your details</p><p className="mt-1 text-sm font-semibold text-neutral-900">Who are we booking for?</p></div>
                <FloatingField
                  id="bd-name"
                  name="fullName"
                  label="Full name"
                  type="text"
                  autoComplete="name"
                  value={formData.fullName}
                  onChange={handleChange}
                  className="sm:col-span-2"
                />
                <FloatingField
                  id="bd-mobile"
                  name="mobile"
                  label="Mobile number"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={formData.mobile}
                  onChange={handleChange}
                />
                <FloatingField
                  id="bd-email"
                  name="email"
                  label="Email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={formData.email}
                  onChange={handleChange}
                />
                <div className="sm:col-span-2">
                  <FloatingField
                    id="bd-date"
                    name="date"
                    label="Tour date"
                    type="date"
                    alwaysFloat
                    min={minDate}
                    value={formData.date}
                    onChange={handleChange}
                    aria-describedby="bd-date-hint"
                  />
                  <p
                    id="bd-date-hint"
                    className={`mt-1 ${hintClass} ${
                      formData.date && !dateDetailsComplete
                        ? "font-semibold text-red-600"
                        : ""
                    }`}
                  >
                    {daysInAdvance > 0
                      ? `Book at least ${daysInAdvance} day${daysInAdvance === 1 ? "" : "s"} ahead: earliest date is ${minDate}.`
                      : "Choose the day you'd like to go."}
                  </p>
                </div>
              </div>

              <GroupSizeSection
                compact
                tour={tour}
                seatAssignments={formData.seatAssignments}
                bandCounts={bandCounts}
                participantCount={participantCount}
                minPeople={minPeople}
                maxGuests={MAX_GUESTS}
                tourMaxPeople={tour?.maxPeople}
                childFriendly={childFriendly}
                hideVehicle={embedded}
                isEditing
                hasSnapshot={false}
                onSeatTap={handleSeatTap}
                onBandChange={handleBandChange}
                onResetSeats={handleResetSeats}
                onOpenEditor={() => {}}
                onCancelEdit={() => {}}
                onConfirm={() => {}}
              />

              <PickupLocationSection
                compact
                formData={formData}
                onInputChange={handlePickupInputChange}
                showPicker
                showMap={mapRevealed}
                pendingPickup={null}
                markerPosition={markerPosition}
                mapCenter={mapCenter}
                locationLoading={locationLoading}
                locationError={locationError}
                onConfirm={() => {}}
                onFind={handleFindAddress}
                onMapPick={handleMapPick}
                onReset={() => {}}
                onChangeClick={() => {}}
                pickupFeedbackRef={pickupFeedbackRef}
              />
            </form>

            {formData.isCustom && (
              <textarea
                rows={3}
                value={formData.notes}
                onChange={(e) => patch({ notes: e.target.value })}
                className="bd-serif w-full resize-none rounded-none border border-black/30 bg-white p-3 text-sm outline-none focus:border-black focus:ring-0"
                placeholder="Custom route requests, pickup timing, accessibility needs, dietary restrictions…"
              />
            )}

            <CheckoutSummary
              tour={tour}
              adultCount={adultCount}
              childCount={children}
              toddlerCount={toddlers}
              currency={currency}
              selectedOption={formData.selectedOption}
              selectedExtras={formData.selectedExtras}
              formData={formData}
              contactDetailsComplete={contactDetailsComplete}
              dateDetailsComplete={dateDetailsComplete}
              pickupDetailsComplete={pickupDetailsComplete}
              isEmbedded
              stacked
              hideSubmit
              hideTotal
              submitting={paying}
              verifyStatus={verifyStatus}
              verifyError={verifyError}
              onExtrasChange={(extras) => patch({ selectedExtras: extras })}
            />

            {!pricing.isCustomQuote &&
              !privateRequested &&
              verifyStatus !== "idle" && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`flex items-center justify-center gap-2 py-2 text-[10px] font-semibold uppercase tracking-[0.22em] ${
                    verifyStatus === "failed"
                      ? "text-red-700"
                      : "text-neutral-700"
                  }`}
                >
                  {verifyStatus === "pending" && (
                    <>
                      <span
                        aria-hidden="true"
                        className="h-3 w-3 animate-spin rounded-full border border-neutral-300 border-t-black"
                      />
                      <span>Verifying price</span>
                    </>
                  )}
                  {verifyStatus === "verified" && (
                    <>
                      <span aria-hidden="true">✓</span>
                      <span>Price verified</span>
                    </>
                  )}
                  {verifyStatus === "failed" && (
                    <>
                      <span className="min-w-0 truncate normal-case tracking-normal">
                        {verifyError || "Price verification failed"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setVerifyRetry((n) => n + 1)}
                        className="shrink-0 font-bold underline underline-offset-4"
                      >
                        Retry
                      </button>
                    </>
                  )}
                </div>
              )}

            <KidsActivities
              childFriendly={tour.childFriendly === true}
              adultCount={adultCount}
              childCount={children}
              toddlerCount={toddlers}
              selectedActivity={formData.selectedKidsActivity}
              onActivityChange={(id) => patch({ selectedKidsActivity: id })}
            />

            <p className="bd-serif px-2 text-center text-[12px] italic leading-5 text-neutral-500">
              Cancellation within 24 hours of booking gets a full refund. 2–3
              days before the trip has a 20% penalty; within 24 hours there is
              no refund.{" "}
              <Link
                to="/policies"
                className="font-semibold not-italic text-black underline underline-offset-4"
              >
                Read policies
              </Link>
              . Pickup and vehicle details are confirmed after payment.
            </p>
          </div>
        </div>

        <div className="shrink-0 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-7 sm:py-4 xl:px-9">
          {quoteSent ? (
            <div
              role="status"
              className="border border-black px-4 py-4 text-center"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-black">
                Request sent
              </p>
              <p className="bd-serif mt-1.5 text-sm leading-relaxed text-neutral-700">
                Thank you! We'll email a custom quote for your private tour to{" "}
                {formData.email.trim()}. Nothing has been charged.
                {quoteRef ? ` Reference: ${quoteRef}.` : ""}
              </p>
            </div>
          ) : (
            <>
              {pricing.isCustomQuote && !privateRequested && (
                <p className="mb-2 border border-black px-3 py-2 text-xs font-semibold text-black">
                  This group size needs a custom quote. Email {CONTACT_EMAIL} or
                  call {CONTACT_NUMBER}.
                </p>
              )}
              {payError && (
                <p
                  className="mb-2 border border-red-600 px-3 py-2 text-xs font-semibold text-red-700"
                  role="alert"
                >
                  {payError}
                </p>
              )}
              {currency !== chosenCurrency && !privateRequested && (
                <p className="bd-serif mb-2 text-center text-[11px] italic text-neutral-600">
                  {chosenCurrency} isn’t available for this tour, so it’s priced
                  in {currency}.
                  {currency === "ZAR" && currencyCtx?.format
                    ? ` (about ${currencyCtx.format(pricing.finalTotal)})`
                    : ""}
                </p>
              )}
              {privateRequested && !payError && (
                <p className="mb-2 text-center text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-700">
                  Private tour · price on request · nothing charged now
                </p>
              )}
              {!payError &&
                !pricing.isCustomQuote &&
                verifyStatus === "idle" &&
                !privateRequested && (
                  <p className="mb-2 text-center text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-400">
                    {!contactDetailsComplete || !dateDetailsComplete
                      ? "Add your details and date to continue"
                      : !pickupDetailsComplete
                        ? "Set your pickup point to continue"
                        : !optionsOk
                          ? "Choose a tour option to continue"
                          : ""}
                  </p>
                )}
              <div className="bd-payment-actions">
                {!privateRequested && (
                  <div className="bd-payment-currency">
                    <CurrencySelector />
                  </div>
                )}
              <button
                type="button"
                onClick={handlePay}
                disabled={payDisabled}
                className={`relative isolate flex w-full items-center justify-center gap-2 overflow-hidden rounded-full border px-6 py-3.5 text-sm font-bold text-white transition-[color,background-color,border-color,filter] duration-500 disabled:cursor-not-allowed disabled:opacity-50 ${
                  detailsReady
                    ? "border-emerald-600 bg-emerald-600 hover:brightness-105"
                    : "border-neutral-800 bg-neutral-800 hover:bg-neutral-700 disabled:hover:bg-neutral-800 disabled:hover:text-white"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute inset-0 -z-10 origin-left bg-emerald-600 transition-transform duration-[900ms] ease-out ${
                    detailsReady ? "scale-x-100" : "scale-x-0"
                  }`}
                />

                {btnPlaying && privateRequested && (
                  <>
                    <span
                      key={`flash-${btnBurst}`}
                      aria-hidden="true"
                      className="bd-pv-flash"
                    />
                    <span
                      key={`ring-${btnBurst}`}
                      aria-hidden="true"
                      className="bd-pv-burst"
                    />
                    {PV_SPARKS.map((a) => (
                      <span
                        key={`${btnBurst}-${a}`}
                        aria-hidden="true"
                        className="bd-pv-spark"
                        style={{ "--a": `${a}deg` }}
                      />
                    ))}
                  </>
                )}

                <span className="relative">{payLabel}</span>
              </button>
              </div>
            </>
          )}
          {!privateRequested && (
            <div className="mt-2.5 flex items-center justify-center gap-2">
              <img
                src="/icons/paystack-logo.svg"
                alt="Paystack"
                className="h-4 grayscale"
                loading="lazy"
              />
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
                Secure payment · 3D Secure
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-[45] flex h-[4.5rem] items-center justify-between px-4 sm:px-5">
        <div aria-hidden="true" />
        {!embedded && tourPosition?.total > 1 && onPrevTour && onNextTour && (
          <div className="pointer-events-auto absolute left-1/2 top-full flex -translate-x-1/2 items-center gap-3 bg-white p-2 sm:top-auto">
            <button type="button" aria-label="Previous tour" onClick={onPrevTour} disabled={paying} className="grid h-11 w-11 shrink-0 place-items-center rounded-none border border-neutral-200 bg-white text-xl text-neutral-900 transition-colors hover:bg-[#f5f5f5] disabled:opacity-30">‹</button>
            <span aria-live="polite" className="min-w-[56px] bg-white px-2 py-1 text-center text-sm font-bold tabular-nums text-neutral-950">{tourPosition.index + 1} / {tourPosition.total}</span>
            <button type="button" aria-label="Next tour" onClick={onNextTour} disabled={paying} className="grid h-11 w-11 shrink-0 place-items-center rounded-none border border-neutral-200 bg-white text-xl text-neutral-900 transition-colors hover:bg-[#f5f5f5] disabled:opacity-30">›</button>
          </div>
        )}
        {!embedded && (
          <button
            type="button"
            onClick={onClose}
            disabled={paying}
            aria-label="Close booking"
            className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-lg text-neutral-800 shadow ring-1 ring-black/10 transition hover:bg-white disabled:opacity-40"
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );

  const fadeOverlay = fadeOut ? (
    <div
      className="fixed inset-0 z-[260] bg-white"
      style={{ animation: "tourFadeToWhite 350ms ease-out forwards" }}
      aria-hidden="true"
    />
  ) : null;

  const styles = (
    <style>{`
      .bd-payment-actions { display: flex; flex-wrap: wrap; align-items: stretch; gap: 8px; }
      .bd-payment-actions > button { flex: 1 1 220px; min-width: 0; width: auto; min-height: 48px; }
      .bd-payment-currency { flex: 1 0 120px; max-width: 100%; display: flex; align-items: stretch; position: relative; z-index: 10; }
      .bd-payment-currency > * { width: 100%; }
      .bd-payment-currency button { width: 100%; min-height: 48px; justify-content: center; }
      .bd-payment-currency [class*="absolute"][class*="top-"] { top: auto; bottom: 100%; margin-top: 0; margin-bottom: 6px; }
      .tour-drawer-wrap { padding-top: 5.5rem; }
      @media (min-width: 640px) { .tour-drawer-wrap { padding-top: 9rem; } }
      @media (min-width: 1024px) { .tour-drawer-wrap { padding-top: 9.5rem; } }
      .bd-rays { background: repeating-conic-gradient(from 235deg at 85% -15%, transparent 0deg 11deg, rgba(100,116,139,.09) 11deg 11.5deg, transparent 11.5deg 22deg); mask-image: radial-gradient(ellipse at 85% 0%, black, transparent 72%); }
      .bd-sweep { background: linear-gradient(90deg, transparent, #60a5fa, transparent); width: 45%; animation: bdSweep 2.6s ease-in-out infinite; }
      .bd-enter { animation: bdEnter .45s cubic-bezier(.2,.8,.2,1) both; }
      .bd-intro h2 { animation-delay: 45ms; }
      .bd-intro p { animation-delay: 90ms; }
      @keyframes bdSweep { from { transform: translateX(-110%); } to { transform: translateX(330%); } }
      @keyframes bdEnter { from { transform: translateY(8px); } to { transform: translateY(0); } }
      @media (prefers-reduced-motion: reduce) { .bd-enter, .bd-sweep { animation: none; } }
      .bd-serif {
        font-family: inherit;
        font-weight: 400;
      }
      @keyframes tourDrawerIn {
        from { opacity: 0; transform: translateY(40px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes tourFadeToWhite { from { opacity: 0; } to { opacity: 1; } }

      @keyframes pvFlash {
        0%   { left: -60%; opacity: 0; }
        20%  { opacity: 1; }
        100% { left: 130%; opacity: 0; }
      }
      @keyframes pvBtnBurst {
        0%   { transform: scale(0.2); opacity: 0.8; }
        100% { transform: scale(16); opacity: 0; }
      }
      @keyframes pvBtnSpark {
        0%   { transform: rotate(var(--a)) translateX(10px) scale(1); opacity: 1; }
        100% { transform: rotate(var(--a)) translateX(80px) scale(0); opacity: 0; }
      }
      .bd-pv-flash {
        position: absolute; top: 0; bottom: 0; left: -60%; width: 45%;
        transform: skewX(-18deg); pointer-events: none;
        background: linear-gradient(100deg, transparent, rgba(255,255,255,0.35), transparent);
        animation: pvFlash 0.9s ease-out forwards;
      }
      .bd-pv-burst {
        position: absolute; left: 50%; top: 50%; width: 24px; height: 24px; margin: -12px 0 0 -12px;
        border-radius: 9999px; border: 2px solid rgba(147,197,253,0.9); pointer-events: none;
        animation: pvBtnBurst 0.9s ease-out forwards;
      }
      .bd-pv-spark {
        position: absolute; left: 50%; top: 50%; width: 4px; height: 4px; margin: -2px 0 0 -2px;
        border-radius: 9999px; background: #fde68a; pointer-events: none;
        box-shadow: 0 0 6px 1px rgba(253,224,71,0.7);
        animation: pvBtnSpark 0.8s cubic-bezier(0.2,0.8,0.2,1) forwards;
      }
      @media (prefers-reduced-motion: reduce) {
        .bd-pv-flash, .bd-pv-burst, .bd-pv-spark { animation: none !important; }
      }
    `}</style>
  );

  if (embedded) {
    return (
      <div className="relative flex h-full min-h-0 w-full flex-1">
        {fadeOverlay}
        {panel}
        {styles}
      </div>
    );
  }

  return createPortal(
    <div
      className="tour-drawer-wrap fixed inset-0 z-[200] flex items-end justify-center bg-black/55 px-0 backdrop-blur-sm sm:px-4"
      onClick={() => !paying && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label={`Book ${tour.title}`}
    >
      {fadeOverlay}
      {panel}
      {styles}
    </div>,
    document.body,
  );
}