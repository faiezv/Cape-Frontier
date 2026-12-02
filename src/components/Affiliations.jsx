import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";

// Put the files here:
//   src/assets/images/affiliations/cape-town-tourism-certificate.webp
//   public/documents/cape-town-tourism-certificate.pdf
import cttCertificate from "../assets/images/affiliations/cape-town-tourism-certificate.webp";

// Add future affiliations (SATSA, TGCSA, etc.) to this list.
const AFFILIATIONS = [
  {
    id: "ctt",
    name: "Cape Town Tourism",
    badge: "Classic member",
    detail: "Member no. CH50620 · 2026/2027",
    blurb:
      "Accredited and affiliated Classic Member of Cape Town Tourism, recognised for quality service and remarkable visitor experiences.",
    image: cttCertificate,
    pdf: "/documents/cape-town-tourism-certificate.pdf",
    url: "https://www.capetown.travel",
  },
];

function CertificateLightbox({ item, onClose }) {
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

  return createPortal(
    <div
      className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${item.name} certificate`}
    >
      <div
        data-lenis-prevent
        className="relative flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close certificate"
          className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-lg font-bold text-neutral-800 shadow-md transition hover:bg-neutral-100 active:scale-95"
        >
          ✕
        </button>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-neutral-100">
          <img
            src={item.image}
            alt={`${item.name} ${item.badge} certificate for Cape Frontier Travel & Tours`}
            className="mx-auto block h-auto w-full"
          />
        </div>

        {item.pdf && (
          <div className="border-t border-neutral-200 bg-white p-4">
            <a
              href={item.pdf}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center rounded-full bg-blue-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-blue-700 active:scale-95"
            >
              Download certificate (PDF)
            </a>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

export default function Affiliations() {
  const [open, setOpen] = useState(null);

  return (
    <section
      aria-labelledby="affiliations-heading"
      className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8"
    >
      <div className="mb-8 text-center">
        <p className="text-[11px] font-black uppercase tracking-[0.18em] text-blue-600">
          Trusted &amp; accredited
        </p>
        <h2
          id="affiliations-heading"
          className="mt-2 font-frank text-3xl font-bold text-neutral-950 sm:text-4xl"
        >
          Our affiliations
        </h2>
      </div>

      <div className="flex flex-wrap justify-center gap-4">
        {AFFILIATIONS.map((a) => (
          <article
            key={a.id}
            className="group flex w-full max-w-sm flex-col overflow-hidden rounded-3xl border border-neutral-200/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-900/10"
          >
            <button
              type="button"
              onClick={() => setOpen(a)}
              aria-label={`View ${a.name} certificate`}
              className="relative block aspect-[4/3] w-full overflow-hidden bg-neutral-100 text-left"
            >
              {/* Crop to the top of the certificate so the heading shows in the card */}
              <img
                src={a.image}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover object-top transition duration-700 group-hover:scale-105"
              />
              <span className="absolute bottom-3 right-3 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-blue-700 shadow-sm">
                View certificate
              </span>
            </button>

            <div className="flex flex-1 flex-col p-5">
              <p className="text-[11px] font-semibold text-neutral-500">
                {a.badge}
              </p>
              <h3 className="mt-1 font-frank text-2xl font-bold leading-snug text-neutral-950">
                {a.name}
              </h3>
              <p className="mt-1 text-xs font-semibold text-blue-700">
                {a.detail}
              </p>
              <p className="mt-3 font-bitter text-sm leading-relaxed text-neutral-600">
                {a.blurb}
              </p>
              {a.url && (
                <a
                  href={a.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 text-xs font-bold text-blue-700 underline underline-offset-4"
                >
                  Visit {a.name}
                </a>
              )}
            </div>
          </article>
        ))}
      </div>

      {open && (
        <CertificateLightbox item={open} onClose={() => setOpen(null)} />
      )}
    </section>
  );
}