import { useEffect, useRef, useState } from "react";
import { resolveImage } from "../../utils/ImageLoader";
import { CONTACT_EMAIL, CONTACT_TEL } from "./BookingDrawer";
import luxuryVideo1 from "../../assets/videos/content/luxury-cars-1.mp4";
import luxuryVideo2 from "../../assets/videos/content/luxury-cars-2.mp4";
import luxuryVideo3 from "../../assets/videos/content/luxury-cars-3.mp4";

const vehicles = [
  { name: "Ferrari 360 Spider", file: "supercar-1", detail: "Open-top supercar", character: "Italian V8 character" },
  { name: "Porsche 911", file: "supercar-3", detail: "Rear-engine sports car", character: "Iconic silhouette" },
  { name: "Audi R8", file: "supercar-2", detail: "Mid-engine sports car", character: "Quattro performance" },
];
const experiences = [
  { name: "Chasing the Sun", duration: "2.5 hours", description: "Sunrise or sunset along the iconic curves of Chapman’s Peak Drive." },
  { name: "Cape Point Experience", duration: "Half day", description: "Cape Point Nature Reserve and a relaxing brunch at Steenberg Estate." },
  { name: "Winelands Escape", duration: "Full day", description: "Explore the Cape Winelands with a gourmet lunch at Webersburg Wine Estate." },
];
const clips = [luxuryVideo1, luxuryVideo2, luxuryVideo3];
function ArrowIcon({ direction = "right" }) {
  const paths = { left: "m15 5-7 7 7 7", right: "m9 5 7 7-7 7", diagonal: "M7 17 17 7M7 7h10v10" };
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0"><path d={paths[direction]} /></svg>;
}
export default function SupercarCollection() {
  const root = useRef(null);
  const video = useRef(null);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [activeClip, setActiveClip] = useState(0);
  const [car, setCar] = useState(0);
  const [experience, setExperience] = useState(0);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(media.matches);
    sync(); media.addEventListener("change", sync);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.15 });
    if (root.current) observer.observe(root.current);
    return () => { observer.disconnect(); media.removeEventListener("change", sync); };
  }, []);
  useEffect(() => {
    const el = video.current;
    if (!el) return;
    if (visible && !reduced) el.play().catch(() => {});
    else el.pause();
    return () => el.pause();
  }, [visible, reduced, activeClip]);
  const selectExperience = i => { setExperience(i); setActiveClip(i); };
  return (
    <section ref={root} aria-label="Ultimate Supercar Collection" className="col-span-full mx-auto my-12 w-full max-w-7xl min-w-0 scroll-mt-[160px] px-3 pt-8 text-neutral-900 sm:my-16 sm:px-6 lg:my-24 lg:pt-12">
      <div className="grid items-stretch gap-4 lg:grid-cols-2 lg:gap-6">
        <div className="flex min-w-0 flex-col border border-neutral-200">
          <div className="flex min-h-[46px] items-center justify-between bg-neutral-900 px-4 text-[10px] font-semibold uppercase tracking-[.15em] text-white">
            <span>Vehicle collection</span><span>03 vehicles</span>
          </div>
          <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-[1.15fr_1fr] gap-1 bg-white p-1">
            {vehicles.map((v, i) => (
              <button key={v.file} type="button" aria-pressed={car === i}
                onClick={() => setCar(i)}
                className={`sc-vehicle group relative isolate min-w-0 overflow-hidden text-left text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 ${i === 0 ? "col-span-2 min-h-[190px] sm:min-h-[220px]" : "min-h-[135px] sm:min-h-[160px]"}`}>
                <img src={resolveImage(`content/vehicles/${v.file}.webp`)} alt={v.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover object-center motion-safe:transition-transform motion-safe:duration-700 group-hover:scale-105" />
                <span className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/80 to-transparent" aria-hidden="true" />
                <span className={`absolute right-2 top-2 z-10 flex h-7 w-7 items-center justify-center border text-xs ${car === i ? "border-blue-600 bg-blue-600" : "border-white/60 bg-black/30"}`} aria-hidden="true">
                  {car === i ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4"><path d="m5 12 4 4L19 6" /></svg> : `0${i + 1}`}
                </span>
                <span className="absolute inset-x-0 bottom-0 isolate overflow-hidden px-3 py-2 sm:px-4 sm:py-3">
                  <span aria-hidden="true" className="sc-hover-strip absolute inset-0 -z-10 bg-blue-600/95" />
                  <span className={`block font-semibold leading-tight ${i === 0 ? "text-lg sm:text-xl" : "text-sm sm:text-base"}`}>{v.name}</span>
                  <span className="mt-1 block text-[10px] leading-snug text-white/90 sm:text-xs">{v.detail} · {v.character}</span>
                </span>
              </button>
            ))}
          </div>
            <div className="mt-auto flex flex-col items-center justify-center gap-3 border-t border-neutral-200 px-3 py-4 sm:px-5">
              <div className="flex min-w-0 flex-col gap-2 text-center">
                {/* <h3 className="text-sm font-semibold">Enquire about your drive</h3> */}
                <p className="text-xs text-neutral-500" aria-live="polite">Selected: <span className="font-semibold text-neutral-900">{vehicles[car].name} · {experiences[experience].name}</span></p>
              </div>
              <div className="grid w-full grid-cols-2 gap-2">
                <a href={`https://wa.me/${CONTACT_TEL.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi, I'd like to enquire about the supercar collection.\nVehicle: ${vehicles[car].name}\nExperience: ${experiences[experience].name}`)}`} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-full bg-[#059669] px-2 py-3 text-center text-xs font-bold text-white transition-colors hover:bg-emerald-700">Send via WhatsApp</a>
                <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Supercar collection enquiry")}&body=${encodeURIComponent(`Hi, I'd like to enquire about the supercar collection.\nVehicle: ${vehicles[car].name}\nExperience: ${experiences[experience].name}`)}`} className="flex items-center justify-center gap-2 rounded-full border border-neutral-300 px-2 py-3 text-center text-xs font-bold transition-colors hover:bg-neutral-100">Send via email</a>
              </div>
            </div>
        </div>
        <div className="min-w-0">
          <div className="grid gap-2" aria-label="Driving experiences">
            {experiences.map((e, i) => (
              <div key={e.name} className={`min-w-0 overflow-hidden border transition-colors duration-300 ${experience === i ? "border-neutral-300 bg-transparent" : "border-neutral-200 bg-transparent hover:bg-neutral-50"}`}>
                <button type="button" aria-expanded={experience === i} aria-controls={`sc-drive-${i}`} onClick={() => selectExperience(i)} className={`grid min-h-[46px] w-full grid-cols-[1.5rem_minmax(0,1fr)_auto_auto] items-center gap-2 px-3 py-2 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 ${experience === i ? "bg-neutral-900 text-white" : "text-neutral-800"}`}>
                  <span className={`text-xs font-bold tabular-nums ${experience === i ? "text-white/70" : "text-blue-600"}`}>0{i + 1}</span>
                  <span className="text-sm font-semibold leading-tight">{e.name}</span>
                  <span className={`text-[11px] whitespace-nowrap ${experience === i ? "text-white/80" : "text-neutral-500"}`}>{e.duration}</span>
                  <span className={`transition-transform duration-300 ${experience === i ? "rotate-90" : ""}`}><ArrowIcon /></span>
                </button>
                <div id={`sc-drive-${i}`} aria-hidden={experience !== i} className="grid motion-safe:transition-[grid-template-rows] motion-safe:duration-500 motion-safe:ease-[cubic-bezier(.22,1,.36,1)]" style={{gridTemplateRows: experience === i ? "1fr" : "0fr"}}>
                  <div className="min-h-0 overflow-hidden">
                    <div className="grid gap-0">
                      <div className={`relative isolate overflow-hidden bg-neutral-950 aspect-video`}>
                        {experience === i && <video key={i} ref={video} src={visible ? clips[i] : undefined} muted loop playsInline preload="none" controls={reduced} className={`absolute inset-0 h-full w-full object-contain`} aria-label={`Supercar film ${i + 1}`} />}
                        <div className="pointer-events-none absolute left-2 top-2 flex items-center gap-1.5 bg-black/60 px-2 py-1 text-[9px] font-medium uppercase tracking-widest text-white"><span className="h-1.5 w-1.5 rounded-full bg-white" /> Film 0{i + 1}</div>
                      </div>
                      <p className="border-l-2 border-blue-500 px-3 py-3.5 text-xs leading-relaxed text-neutral-600">{e.description}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <style>{`
        .sc-hover-strip { transform: translateY(101%); transition: transform .35s cubic-bezier(.22,1,.36,1); }
        .sc-vehicle:hover .sc-hover-strip, .sc-vehicle:focus-visible .sc-hover-strip, .sc-vehicle[aria-pressed="true"] .sc-hover-strip { transform: translateY(0); }
        @media (prefers-reduced-motion: reduce) { .sc-hover-strip { transition: none; } }
      `}</style>
    </section>
  );
}