// api/verify-price.js
//
// Dependencies are imported inside the handler so a failing import is caught
// and returned as JSON, naming the file that failed.

const PRIVATE_TOUR_EXTRA_KEY = "Private tour";

const load = async (label, fn) => {
  try {
    return await fn();
  } catch (err) {
    err.message = `Could not load ${label}: ${err?.message || err}`;
    throw err;
  }
};

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const body = req.body || {};

    // Private tour = price on request. Never price it, never sign a token.
    const rawExtras =
      body.selectedExtras && typeof body.selectedExtras === "object"
        ? body.selectedExtras
        : {};
    const privateRequested =
      Boolean(rawExtras[PRIVATE_TOUR_EXTRA_KEY]) || Boolean(body.isPrivateRequest);

    if (privateRequested) {
      return res.status(200).json({
        isCustomQuote: true,
        privateRequested: true,
        finalTotal: 0,
      });
    }

    // Strip the flag so the engine never sees an unknown key.
    const { [PRIVATE_TOUR_EXTRA_KEY]: _ignored, ...selectedExtras } = rawExtras;

    const { computePricing } = await load("pricingEngine.js", () =>
      import("../src/utils/pricingEngine.js"),
    );
    const allTours = (
      await load("tours.js", () => import("../src/data/tours.js"))
    ).default;
    const { KIDS_ACTIVITIES } = await load("kidsActivities.js", () =>
      import("../src/data/kidsActivities.js"),
    );
    const { signPricePayload, TOKEN_TTL_MS } = await load(
      "verifyPriceToken.js",
      () => import("./_lib/verifyPriceToken.js"),
    );

    const {
      tourId,
      adultCount,
      childAges,
      currency = "ZAR",
      selectedOption,
      isPrivate,
      isCustom,
      selectedKidsActivity,
    } = body;

    const tour = allTours.find((t) => t.id === tourId || t.slug === tourId);
    if (!tour) {
      return res.status(404).json({ error: "Tour not found" });
    }

    const safeAdultCount = Math.max(0, Number(adultCount) || 0);
    const safeChildAges = Array.isArray(childAges) ? childAges : [];
    const safeCurrency = String(currency || "ZAR").toUpperCase();

    // Recompute from scratch: client-supplied prices are ignored.
    const pricing = computePricing({
      tour,
      childAges: safeChildAges,
      adultCount: safeAdultCount,
      currency: safeCurrency,
      selectedOption: selectedOption || null,
      selectedExtras,
      formData: {
        isPrivate: Boolean(isPrivate),
        isCustom: Boolean(isCustom),
        selectedKidsActivity: selectedKidsActivity || null,
      },
      kidsActivities: KIDS_ACTIVITIES,
    });

    if (pricing.isCustomQuote) {
      return res.status(200).json({ isCustomQuote: true });
    }

    if (!Number.isFinite(pricing.finalTotal) || pricing.finalTotal <= 0) {
      return res.status(500).json({
        error: "Pricing engine returned an invalid total",
      });
    }

    const token = signPricePayload({
      tourId: tour.id ?? tour.slug ?? tourId,
      adultCount: safeAdultCount,
      childAges: safeChildAges,
      currency: safeCurrency,
      selectedOption: selectedOption || null,
      selectedExtras,
      isPrivate: Boolean(isPrivate),
      isCustom: Boolean(isCustom),
      selectedKidsActivity: selectedKidsActivity || null,
      finalTotal: pricing.finalTotal,
      exp: Date.now() + TOKEN_TTL_MS,
    });

    return res.status(200).json({
      token,
      finalTotal: pricing.finalTotal,
      currency: safeCurrency,
    });
  } catch (err) {
    console.error("[verify-price] error:", err);
    return res
      .status(500)
      .json({ error: err?.message || "Verification failed" });
  }
}