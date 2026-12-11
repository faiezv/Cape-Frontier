import { useEffect, useRef, useState } from "react";
import { resolveImage } from "../../utils/ImageLoader";
import { CONTACT_EMAIL, CONTACT_TEL } from "./BookingDrawer";
import luxuryVideo1 from "../../assets/videos/content/luxury-cars-1.mp4";
import luxuryVideo2 from "../../assets/videos/content/luxury-cars-2.mp4";
import luxuryVideo3 from "../../assets/videos/content/luxury-cars-3.mp4";

const vehicles = [
  { name: "Audi R8", file: "audi-r8", detail: "Mid-engine sports car", character: "Quattro performance" },
  { name: "Porsche 911", file: "porsche-911", detail: "Rear-engine sports car", character: "Iconic silhouette" },
  { name: "Ferrari 360 Spider", file: "ferrari-360-spider", detail: "Open-top supercar", character: "Italian V8 character" },
];
const experiences = [
  { name: "Chasing the Sun", duration: "2.5 hours", description: "Sunrise or sunset along the iconic curves of Chapman’s Peak Drive." },
  { name: "Cape Point Experience", duration: "Half day", description: "Cape Point Nature Reserve and a relaxing brunch at Steenberg Estate." },
  { name: "Winelands Escape", duration: "Full day", description: "Explore the Cape Winelands with a gourmet lunch at Webersburg Wine Estate." },
];
const clips = [luxuryVideo1, luxuryVideo2, luxuryVideo3];
const INTERVAL = 4500;
function ArrowIcon({ direction = "right" }) {
  const paths = { left: "m15 5-7 7 7 7", right: "m9 5 7 7-7 7", diagonal: "M7 17 17 7M7 7h10v10" };
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0"><path d={paths[direction]} /></svg>;
}
const navClass = "flex h-10 w-10 shrink-0 items-center justify-center border border-blue-200 bg-transparent text-neutral-800 transition-colors hover:border-blue-500 hover:bg-transparent0 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 active:scale-95";

export default function SupercarCollection() {
  const root = useRef(null);
  const video = useRef(null);
  const progress = useRef(null);
  const elapsed = useRef(0);
  const [visible, setVisible] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [activeClip, setActiveClip] = useState(0);
  const [car, setCar] = useState(0);
  const [carLocked, setCarLocked] = useState(false);
  const [experience, setExperience] = useState(0);
  const interacting = hovered || focused;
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
  useEffect(() => {
    if (!visible || reduced || interacting || carLocked) return;
    let frame, previous;
    const tick = now => {
      if (previous !== undefined) elapsed.current += Math.min(now - previous, 100);
      previous = now;
      if (elapsed.current >= INTERVAL) {
        elapsed.current = 0;
        setCar(i => (i + 1) % vehicles.length);
      }
      if (progress.current) progress.current.style.transform = `scaleX(${elapsed.current / INTERVAL})`;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [visible, reduced, interacting, carLocked]);
  const selectCar = i => {
    setCarLocked(true);
    elapsed.current = 0;
    if (progress.current) progress.current.style.transform = "scaleX(0)";
    setCar(i);
  };
  const selectExperience = i => { setExperience(i); setActiveClip(i); };
  const step = direction => {
    setCarLocked(true);
    elapsed.current = 0;
    if (progress.current) progress.current.style.transform = "scaleX(0)";
    setCar(i => (i + direction + vehicles.length) % vehicles.length);
  };
  return (
    <section ref={root} aria-label="Ultimate Supercar Collection" className="col-span-full my-28 overflow-hidden text-neutral-900">
      <div className="grid items-stretch lg:grid-cols-[58%_42%]">
        <div className="flex min-w-0 flex-col justify-center bg-transparent">
          <div className="relative isolate overflow-hidden bg-transparent">
            <div ref={progress} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 origin-left bg-gradient-to-r from-neutral-200/45 to-transparent" style={{ transform: "scaleX(0)" }} />
            <header className="relative isolate overflow-hidden px-5 py-5 text-center sm:px-7">
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 sc-rays" />
              <div className="mx-auto mb-2 flex items-center justify-center gap-2 text-[10px] font-semibold uppercase tracking-[.2em] text-blue-600"><span className="h-px w-6 bg-blue-300" /> Cape Frontier · Supercars <span className="h-px w-6 bg-blue-300" /></div>
              <h2 className="font-sans text-2xl font-semibold tracking-[-.045em] sm:text-3xl">The driving <span className="text-blue-600">collection.</span></h2>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-px overflow-hidden"><div className="sc-sweep h-full w-1/3 bg-gradient-to-r from-transparent via-blue-500 to-transparent" /></div>
            </header>
            <div className="relative isolate overflow-hidden" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} onFocus={() => setFocused(true)} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false); }}>
              <div className="overflow-hidden">
                <div className="flex motion-safe:transition-transform motion-safe:duration-700 motion-safe:ease-[cubic-bezier(.22,1,.36,1)]" style={{ transform: `translateX(-${car * 100}%)` }}>
                  {vehicles.map((v, i) => <div key={v.file} aria-hidden={i !== car} className="w-full shrink-0"><img src={resolveImage(`content/vehicles/${v.file}.webp`)} alt={v.name} loading="lazy" className="h-[135px] w-full object-contain px-5 pt-3 sm:h-[160px]" /></div>)}
                </div>
              </div>
              <div className="flex flex-col items-center gap-3 px-3 pb-4 text-center">
                <div key={car} aria-live={interacting ? "polite" : "off"}>
                  <div className="overflow-hidden"><p className="sc-rise font-sans text-lg font-bold tracking-tight">{vehicles[car].name}</p></div>
                  <div className="overflow-hidden"><p className="sc-rise mt-1 text-xs text-neutral-600" style={{ animationDelay: "70ms" }}>{vehicles[car].detail} · {vehicles[car].character}</p></div>
                </div>
                <div className="flex items-center justify-center gap-3">
                  <button type="button" aria-label="Previous vehicle" onClick={() => step(-1)} className={navClass}><ArrowIcon direction="left" /></button>
                  <span className="min-w-[48px] text-center text-xs font-bold tabular-nums">{car + 1} / {vehicles.length}</span>
                  <button type="button" aria-label="Next vehicle" onClick={() => step(1)} className={navClass}><ArrowIcon /></button>
                </div>
              </div>
            </div>
            <div className="bg-transparent px-4 pb-4 pt-3 sm:px-5">
              <div className="mx-auto mb-4 flex max-w-xl flex-col items-center gap-3 text-center">
                {/* <h3 className="text-sm font-semibold">Enquire about your drive</h3> */}
                <p className="text-xs text-neutral-500" aria-live={carLocked ? "polite" : "off"}>Selected: <span className="font-semibold text-neutral-900">{vehicles[car].name} · {experiences[experience].name}</span></p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <a href={`https://wa.me/${CONTACT_TEL.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi, I'd like to enquire about the supercar collection.\nVehicle: ${vehicles[car].name}\nExperience: ${experiences[experience].name}`)}`} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-full bg-[#059669] px-4 py-2.5 text-center text-xs font-bold text-white transition-colors hover:bg-emerald-700">Send via WhatsApp</a>
                <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Supercar collection enquiry")}&body=${encodeURIComponent(`Hi, I'd like to enquire about the supercar collection.\nVehicle: ${vehicles[car].name}\nExperience: ${experiences[experience].name}`)}`} className="flex items-center justify-center gap-2 rounded-full border border-neutral-300 px-4 py-2.5 text-center text-xs font-bold transition-colors hover:bg-neutral-100">Send via email</a>
              </div>
            </div>
          </div>
        </div>
        <div className="flex min-w-0 flex-col justify-center bg-transparent px-4 py-5 sm:px-6">
          <div className="grid gap-1.5" aria-label="Driving experiences">
            {experiences.map((e, i) => (
              <div key={e.name} className={`min-w-0 overflow-hidden border transition-colors duration-300 ${experience === i ? "border-blue-500 bg-transparent" : "border-blue-200/70 bg-transparent hover:bg-blue-100/50"}`}>
                <button type="button" aria-expanded={experience === i} aria-controls={`sc-drive-${i}`} onClick={() => { selectCar(car); selectExperience(i); }} className={`grid w-full grid-cols-[2rem_minmax(0,1fr)_auto_auto] items-center gap-2 px-3 py-2.5 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 ${experience === i ? "bg-neutral-900 text-white" : "text-neutral-800"}`}>
                  <span className={`text-xs font-bold tabular-nums ${experience === i ? "text-white/70" : "text-blue-600"}`}>0{i + 1}</span>
                  <span className="text-xs font-semibold leading-tight sm:text-sm">{e.name}</span>
                  <span className={`text-[11px] whitespace-nowrap ${experience === i ? "text-white/80" : "text-neutral-500"}`}>{e.duration}</span>
                  <span className={`transition-transform duration-300 ${experience === i ? "rotate-90" : ""}`}><ArrowIcon /></span>
                </button>
                <div id={`sc-drive-${i}`} aria-hidden={experience !== i} className="grid motion-safe:transition-[grid-template-rows] motion-safe:duration-500 motion-safe:ease-[cubic-bezier(.22,1,.36,1)]" style={{gridTemplateRows: experience === i ? "1fr" : "0fr"}}>
                  <div className="min-h-0 overflow-hidden">
                    <div className="grid gap-0 p-2">
                      <div className={`relative isolate overflow-hidden bg-neutral-950 ${i === 0 ? "aspect-video" : "h-[210px] sm:h-[230px]"}`}>
                        {experience === i && <video key={i} ref={video} src={visible ? clips[i] : undefined} muted loop playsInline preload="none" controls={reduced} className={`absolute inset-0 h-full w-full ${i === 0 ? "object-cover" : "object-contain"}`} aria-label={`Supercar film ${i + 1}`} />}
                        <div className="pointer-events-none absolute left-2 top-2 flex items-center gap-1.5 bg-black/60 px-2 py-1 text-[9px] font-medium uppercase tracking-widest text-white"><span className="h-1.5 w-1.5 rounded-full bg-white" /> Film 0{i + 1}</div>
                      </div>
                      <p className="border-l-2 border-blue-500 px-3 py-2.5 text-xs leading-relaxed text-neutral-600">{e.description}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <style>{`
        .sc-rays { background: repeating-conic-gradient(from 0deg at 50% 0%, transparent 0deg 12deg, rgba(59,130,246,.09) 12deg 12.5deg, transparent 12.5deg 24deg); mask-image: radial-gradient(ellipse at 50% 0%, black, transparent 75%); }
        @keyframes scRise { from { transform: translateY(115%); } to { transform: translateY(0); } }
        @keyframes scSweep { from { transform: translateX(-100%); } to { transform: translateX(400%); } }
        .sc-rise { animation: scRise .5s cubic-bezier(.22,1,.36,1) both; }
        .sc-sweep { animation: scSweep 2.8s linear infinite; }
        @media(prefers-reduced-motion: reduce) { .sc-rise, .sc-sweep { animation: none; } }
      `}</style>
    </section>
  );
}