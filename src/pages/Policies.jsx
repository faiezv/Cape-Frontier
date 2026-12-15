import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Seo from "../components/Seo";

const policies = [
  {
    id: "pickup-window",
    eyebrow: "Pick-Up Window",
    title: "Pick-Up Window",
    summary: "Customers should be ready during the specified pickup window.",
    points: [
      "Your driver may arrive anytime within a 10–15 minute pickup window.",
      "Please be ready outside your accommodation before the start of your pickup window.",
    ],
  },

  {
    id: "cancellation-policy",
    eyebrow: "Cancellation Policy",
    title: "Cancellation & Refund Policy",
    summary:
      "Cancellations must be made at least 2 days before the scheduled experience. Refunds are subject to Cape Frontier's discretion.",
    points: [
      "Cancellations must be made at least 2 days before the scheduled date.",
      "Refunds are subject to Cape Frontier's discretion.",
      "Late arrivals may reduce the duration of the activity.",
    ],
  },

  {
    id: "waiting-time-limit",
    eyebrow: "Waiting Time Limit",
    title: "Waiting Time Limit",
    summary:
      "Drivers can only wait for a limited amount of time before continuing.",
    points: [
      "Our drivers will wait for a maximum of 10–15 minutes.",
      "After the waiting period has expired, the booking will be treated as a no-show and the tour will continue.",
    ],
  },

  {
    id: "no-show-policy",
    eyebrow: "No-Show Policy",
    title: "No-Show Policy",
    summary:
      "Failure to arrive for pickup may result in forfeiture of the booking.",
    points: [
      "If the guest is not present at the agreed pickup time and cannot be reached via WhatsApp or phone call, the booking will be considered a no-show.",
      "No refund will be issued unless a valid reason is accepted by Cape Frontier.",
      "Where appropriate, a partial refund may be considered at Cape Frontier's discretion.",
    ],
  },

  {
    id: "shared-vs-private-tours",
    eyebrow: "Shared vs Private Tours",
    title: "Shared vs Private Tours",
    summary: "Pickup times may vary depending on the type of tour booked.",
    points: [
      "Shared tours may include multiple pickups.",
      "Pickup times can vary depending on traffic, route planning, and other guests.",
      "Private tours generally have more direct pickup arrangements.",
    ],
  },

  {
    id: "communication-requirement",
    eyebrow: "Communication Requirement",
    title: "Communication Requirement",
    summary: "Guests must remain reachable on the morning of the tour.",
    points: [
      "Guests must be contactable via WhatsApp, SMS, or phone call on the morning of the tour.",
      "Please ensure your provided contact number is active.",
    ],
  },

  // ---- NEW POLICY STARTS HERE ----
  {
    id: "booking-confirmation",
    eyebrow: "Booking Confirmation",
    title: "Booking Confirmation & Lead Times",
    summary:
      "All bookings are manually confirmed after payment, and same‑day bookings are not accepted.",
    points: [
      "Same‑day bookings are not permitted. All tours must be booked at least 24/48/72 hours in advance.",
      "After booking and payment, you will receive an email receipt. Cape Frontier will then contact you via your preferred contact method (WhatsApp, email, or phone) to confirm vehicle details, pickup times, and any other relevant tour information not included in the receipt.",
      "For booking exceeding R30, 000.00 may be paid in two installments: a deposit and a final balance payment of which a payment link will be sent to you for the final balance payment. The booking will only be confirmed once the final balance payment has been received.",
      "Booking are confirmed once payment has been received and the booking is accepted by Cape Frontier. You will receive a confirmation email with your booking details.",
      "For multi‑day tours, we require a minimum of 30 days' advance booking to secure accommodation and confirm all logistics. Bookings made with less notice may be subject to availability.",
    ],
  },
  // ---- NEW POLICY ENDS HERE ----

  {
    id: "vehicle-identification",
    eyebrow: "Vehicle Identification",
    title: "Vehicle Identification",
    summary:
      "You'll receive information to help identify your driver and vehicle.",
    points: [
      "Cape Frontier will provide vehicle identification details where applicable.",
      "This may include the driver's name, vehicle registration number, or Cape Frontier branding.",
    ],
  },

  {
    id: "special-conditions",
    eyebrow: "Special Conditions",
    title: "Special Conditions",
    summary: "Certain tours require stricter pickup times.",
    points: [
      "Sunrise tours, early-morning hikes, and airport pickups may require stricter timing.",
      "Guests should be ready earlier where instructed.",
    ],
  },

  {
    id: "accessibility-notes",
    eyebrow: "Accessibility Notes",
    title: "Accessibility Notes",
    summary: "Some pickup locations may require alternative meeting points.",
    points: [
      "Certain accommodations may have restricted vehicle access.",
      "Examples include narrow streets, gated communities, and security-controlled properties.",
      "Where necessary, Cape Frontier will provide an alternative nearby pickup location.",
    ],
  },

  {
    id: "weather-safety-adjustments",
    eyebrow: "Weather & Safety Adjustments",
    title: "Weather or Safety Adjustments",
    summary: "Pickup times may change if operational conditions require it.",
    points: [
      "Pickup times may be adjusted due to severe weather.",
      "Road closures, public safety concerns, or other operational issues may also affect pickup schedules.",
      "Guests will be notified as soon as reasonably possible of any changes.",
    ],
  },
];

const Policies = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const tabsRef = useRef(null);
  const [query, setQuery] = useState("");
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = terms.length
    ? policies.filter((policy) => {
        const content = [
          policy.title,
          policy.eyebrow,
          policy.summary,
          ...policy.points,
        ]
          .join(" ")
          .toLowerCase();
        return terms.every((term) => content.includes(term));
      })
    : [];
  const openResult = (id) => {
    setQuery("");
    select(id);
  };
  const active =
    policies.find((p) => p.id === location.hash.slice(1)) || policies[0];
  const index = policies.indexOf(active);
  useEffect(() => {
    const tab = tabsRef.current?.querySelector('[aria-selected="true"]');
    if (tab && tabsRef.current) {
      const strip = tabsRef.current;
      strip.scrollTo({
        left:
          tab.offsetLeft -
          strip.offsetLeft -
          (strip.clientWidth - tab.clientWidth) / 2,
        behavior: "smooth",
      });
    }
  }, [active.id]);
  const select = (id) =>
    navigate(`/policies#${id}`, { preventScrollReset: true });
  return (
    <>
      <Seo
        title="Policies | Cape Frontier Travel"
        description="Booking, cancellation, and travel policies."
        path="/policies"
      />
      <main className="min-h-screen bg-stone-50 pt-28 text-center text-neutral-950 sm:pt-32">
        <header className="mx-auto max-w-6xl px-5 pb-10 pt-8 sm:pb-14">
          <button
            onClick={() => navigate("/")}
            className="mb-8 font-bitter text-xs text-neutral-500 transition hover:text-blue-700"
          >
            ← Back home
          </button>
          <svg
            viewBox="0 0 160 132"
            fill="none"
            aria-hidden="true"
            className="mx-auto mb-6 h-32 w-40 sm:h-44 sm:w-52"
          >
            <g className="policy-paper-back">
              <rect
                x="23"
                y="20"
                width="89"
                height="105"
                rx="3"
                fill="#e8edff"
              />
            </g>
            <g className="policy-paper">
              <path
                d="M39 8h62l25 25v80H39z"
                fill="white"
                stroke="#172554"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path
                d="M101 8v25h25M54 47h55M54 59h55M54 71h34M54 83h27"
                stroke="#172554"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>
            <g className="policy-stamp">
              <rect
                x="96"
                y="76"
                width="48"
                height="48"
                rx="3"
                fill="#1644ed"
              />
              <path
                className="policy-tick"
                d="m108 100 8 8 16-17"
                stroke="white"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            <path
              className="policy-spark"
              d="M12 39h12M18 33v12M137 14h12M143 8v12"
              stroke="#1644ed"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <p className="font-bitter text-xs font-semibold uppercase tracking-[0.2em] text-blue-700">
            Cape Frontier
          </p>
          <h1 className="mt-3 font-frank text-4xl font-bold tracking-tight sm:text-6xl">
            Policies before you book.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl font-bitter text-sm leading-7 text-neutral-600 sm:text-base">
            These are the current provisional Cape Frontier policies for
            booking, pickup, payment, cancellation, rescheduling, private tours,
            and vehicle arrangements. Final operational details should still be
            confirmed by Cape Frontier.
          </p>
          <div className="relative mx-auto mt-8 max-w-xl text-left">
            <div className="flex items-center gap-3 border border-black/15 bg-white px-4 focus-within:border-blue-700">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                aria-hidden="true"
                className="h-5 w-5 shrink-0 text-blue-700"
              >
                <circle cx="10.5" cy="10.5" r="6.5" />
                <path d="m16 16 5 5" strokeLinecap="round" />
              </svg>
              <input
                type="search"
                aria-label="Search policies"
                placeholder="Search policies..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setQuery("");
                  if (e.key === "Enter" && matches.length)
                    openResult(matches[0].id);
                }}
                className="min-w-0 flex-1 bg-transparent py-3.5 font-bitter text-sm outline-none"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                  className="px-2 text-xl text-neutral-500 hover:text-blue-700"
                >
                  ×
                </button>
              )}
            </div>
            {terms.length > 0 && (
              <div className="mt-2 max-h-72 overflow-y-auto border border-black/10 bg-white">
                <p
                  role="status"
                  className="border-b border-black/10 px-4 py-2 font-bitter text-xs text-neutral-500"
                >
                  {matches.length
                    ? `${matches.length} matching ${matches.length === 1 ? "policy" : "policies"}`
                    : "No matching policies. Try another keyword."}
                </p>
                {matches.map((policy) => (
                  <button
                    key={policy.id}
                    type="button"
                    onClick={() => openResult(policy.id)}
                    className="flex w-full items-center justify-between gap-4 border-b border-black/5 px-4 py-3 text-left transition-colors last:border-0 hover:bg-blue-50 focus-visible:bg-blue-50"
                  >
                    <span>
                      <span className="block font-frank text-sm font-semibold text-blue-800">
                        {policy.title}
                      </span>
                      <span className="mt-1 block font-bitter text-xs leading-5 text-neutral-500">
                        {policy.summary}
                      </span>
                    </span>
                    <span aria-hidden="true" className="text-blue-700">
                      →
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </header>
        <div className="hero-gradient-bl bg-blue-800 text-white">
          <div
            ref={tabsRef}
            role="tablist"
            aria-label="Policies"
            className="relative mx-auto flex max-w-6xl overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {policies.map((policy, i) => (
              <button
                key={policy.id}
                id={`tab-${policy.id}`}
                role="tab"
                aria-selected={active.id === policy.id}
                aria-controls={policy.id}
                tabIndex={active.id === policy.id ? 0 : -1}
                onClick={() => select(policy.id)}
                onKeyDown={(e) => {
                  if (
                    !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)
                  )
                    return;
                  e.preventDefault();
                  const next =
                    e.key === "Home"
                      ? 0
                      : e.key === "End"
                        ? policies.length - 1
                        : (i +
                            (e.key === "ArrowRight" ? 1 : -1) +
                            policies.length) %
                          policies.length;
                  select(policies[next].id);
                  document.getElementById(`tab-${policies[next].id}`)?.focus();
                }}
                className={`shrink-0 border-b-2 px-5 py-4 font-frank text-sm transition-colors ${active.id === policy.id ? "border-white bg-white text-blue-800" : "border-transparent text-white/85 hover:bg-white/10 hover:text-white"}`}
              >
                {policy.eyebrow}
              </button>
            ))}
          </div>
        </div>
        <section
          key={active.id}
          id={active.id}
          role="tabpanel"
          aria-labelledby={`tab-${active.id}`}
          className="policy-panel mx-auto max-w-6xl px-4 py-10 sm:py-16"
        >
          <span className="font-bitter text-xs tabular-nums text-neutral-400">
            {String(index + 1).padStart(2, "0")} /{" "}
            {String(policies.length).padStart(2, "0")}
          </span>
          <h2 className="mt-3 font-frank text-3xl font-bold sm:text-5xl">
            {active.title}
          </h2>
          <p className="mx-auto mt-4 max-w-2xl font-bitter text-sm leading-7 text-neutral-500">
            {active.summary}
          </p>
          <div className="mx-auto mt-8 max-w-3xl divide-y divide-black/10 border-y border-black/10 bg-white">
            {active.points.map((point, i) => (
              <div key={point} className="px-5 py-6 sm:px-10">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  aria-hidden="true"
                  className="mx-auto mb-3 h-6 w-6 text-blue-700"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path
                    d="m8 12 3 3 5-6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <p className="font-bitter text-sm leading-7 text-neutral-700">
                  {point}
                </p>
              </div>
            ))}
          </div>
          <div className="mx-auto mt-6 flex max-w-3xl justify-between gap-3 font-frank text-sm">
            <button
              disabled={index === 0}
              onClick={() => select(policies[index - 1].id)}
              className="border border-black/10 px-4 py-3 hover:bg-white disabled:opacity-30"
            >
              ← Previous
            </button>
            <button
              disabled={index === policies.length - 1}
              onClick={() => select(policies[index + 1].id)}
              className="bg-blue-700 px-4 py-3 text-white hover:bg-blue-800 disabled:opacity-30"
            >
              Next policy →
            </button>
          </div>
        </section>
        <style>{`.policy-paper,.policy-paper-back,.policy-stamp,.policy-spark { transform-box: fill-box; transform-origin: center; }
.policy-paper { animation: policyFloat 5s ease-in-out infinite; }
.policy-paper-back { animation: policyBack 5s ease-in-out infinite; }
.policy-stamp { animation: policyStamp 5s ease-in-out infinite; }
.policy-tick { stroke-dasharray: 40; animation: policyTick 5s ease-in-out infinite; }
.policy-spark { animation: policySpark 5s ease-in-out infinite; }
@keyframes policyFloat { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
@keyframes policyBack { 0%,100% { transform: translate(0,0); } 50% { transform: translate(-4px,2px); } }
@keyframes policyStamp { 0%,100% { transform: translateY(0); } 35% { transform: translateY(-5px) rotate(-4deg); } 55% { transform: translateY(0) rotate(0); } }
@keyframes policyTick { 0%,25%,100% { stroke-dashoffset: 0; } 35% { stroke-dashoffset: 40; } 55%,95% { stroke-dashoffset: 0; } }
@keyframes policySpark { 0%,100% { opacity: .5; transform: scale(.9); } 50% { opacity: 1; transform: scale(1.08); } }
@keyframes policyPanelIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } } .policy-panel { animation: policyPanelIn .3s ease-out both; } @media (prefers-reduced-motion: reduce) { .policy-panel,.policy-paper,.policy-paper-back,.policy-stamp,.policy-tick,.policy-spark { animation: none; } }`}</style>
      </main>
    </>
  );
};
export default Policies;
