import React from "react";

const badgeBase =
  "flex h-8 shrink-0 items-center justify-center gap-1 px-2.5";

const PAYMENT_METHODS = [
  {
    label: "Visa",
    node: (
      <span className="text-[13px] font-extrabold italic tracking-tight text-[#1A1F71]">
        VISA
      </span>
    ),
  },
  {
    label: "Mastercard",
    node: (
      <svg
        viewBox="0 0 32 20"
        aria-hidden="true"
        className="h-5 w-auto"
      >
        <circle cx="11" cy="10" r="9" fill="#EB001B" />
        <circle cx="21" cy="10" r="9" fill="#F79E1B" />
        <path
          d="M16 2.52A9 9 0 0 1 16 17.48A9 9 0 0 1 16 2.52z"
          fill="#FF5F00"
        />
      </svg>
    ),
  },
  {
    label: "Apple Pay",
    node: (
      <>
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-black"
          fill="currentColor"
        >
          <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
        </svg>

        <span className="text-[13px] font-semibold leading-none tracking-tight text-black">
          Pay
        </span>
      </>
    ),
  },
  {
    label: "Google Pay",
    node: (
      <>
        <span className="text-[13px] font-bold leading-none">
          <span className="text-[#4285F4]">G</span>
          <span className="text-[#EA4335]">o</span>
          <span className="text-[#FBBC05]">o</span>
          <span className="text-[#4285F4]">g</span>
          <span className="text-[#34A853]">l</span>
          <span className="text-[#EA4335]">e</span>
        </span>

        <span className="text-[12px] font-semibold text-neutral-600">
          Pay
        </span>
      </>
    ),
  },
  {
    label: "QR",
    node: (
      <>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-neutral-700"
        >
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3" />
        </svg>

        <span className="text-[11px] font-bold text-neutral-700">
          QR
        </span>
      </>
    ),
  },
];

function PaystackSupported() {
  return (
    <div className="relative z-40 w-full px-4">
      <div className="mx-auto max-w-6xl">
        <div
          className="
            flex w-full flex-col items-center gap-3
            border-y border-black/10 bg-[#fafaf9]
            px-3 py-4
            md:flex-row md:justify-between
            md:gap-6 md:px-6
          "
        >
          {/* Secure checkout */}
          <div className="flex min-w-0 items-center gap-3">
            <img
              src="/icons/paystack-logo.svg"
              alt="Paystack"
              className="h-8 w-auto shrink-0 object-contain sm:h-10"
            />

            <div className="min-w-0">
              <p className="font-frank text-base font-semibold leading-tight text-black">
                Secure online payments
              </p>

              <p className="mt-1 font-bitter text-xs text-black/50">
                Powered by{" "}
                <span className="font-semibold text-blue-700">
                  Paystack
                </span>
              </p>
            </div>
          </div>

          {/* Accepted payment methods */}
          <ul
            aria-label="Accepted payment methods"
            className="
              flex w-full flex-wrap items-center
              justify-center gap-1
              border-t border-black/10 pt-3
              md:w-auto md:shrink-0 md:flex-nowrap
              md:border-l md:border-t-0 md:pl-5 md:pt-0
            "
          >
            {PAYMENT_METHODS.map(({ label, node }) => (
              <li
                key={label}
                aria-label={label}
                title={label}
                className={`
                  ${badgeBase}
                  transition-transform duration-300
                  ease-out hover:-translate-y-0.5
                `}
              >
                {node}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export default PaystackSupported;