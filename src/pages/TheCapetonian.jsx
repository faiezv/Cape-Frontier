import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import SiteFooter from '../components/SiteFooter';
import { resolveImage } from '../utils/ImageLoader.js';

const HOTEL_URL = 'https://www.capetonian.co.za';
const imagePaths = Object.keys(import.meta.glob('/src/assets/images/content/TheCapetonian/*.{webp,jpg,JPG,jpeg,JPEG,png,PNG}'))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
;
const images = imagePaths.map(path => resolveImage(path.replace('/src', '')));
const hotelPhoto = name => images[imagePaths.findIndex(path => path.toLowerCase().includes(name))] || images[0];

const wrap = 'mx-auto w-full max-w-[1500px] min-w-0 px-4 sm:px-6 lg:px-10';
const eyebrow = 'text-[11px] font-bold uppercase tracking-[0.2em] text-blue-600';
const heading = 'font-frank text-3xl font-bold leading-tight tracking-tight sm:text-5xl';
const primary = 'inline-flex items-center justify-center gap-3 rounded-full bg-blue-600 px-6 py-3.5 font-bold text-white transition hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600';
const secondary = 'inline-flex items-center justify-center gap-3 rounded-full border border-neutral-300 bg-white px-6 py-3.5 font-bold text-neutral-900 transition hover:border-blue-600 hover:text-blue-600';

function Arrow({ external = false, reverse = false }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`h-5 w-5 shrink-0 ${reverse ? 'rotate-180' : ''}`} aria-hidden="true"><path d={external ? 'M7 17 17 7M7 7h10v10' : 'M4 12h16m-6-6 6 6-6 6'} /></svg>;
}

function ContactIcon({ name }) {
  const paths = {
    Website: <><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></>,
    Telephone: <path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.5 3a2 2 0 0 1-.6 1.8L7.7 9.8a16 16 0 0 0 6.5 6.5l1.3-1.3a2 2 0 0 1 1.8-.6l3 .5a2 2 0 0 1 1.7 2Z"/>,
    Email: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></>,
    Facebook: <path d="M14 21v-8h3l.5-4H14V7c0-1 .4-2 2-2h2V2h-3c-4 0-5 2-5 5v2H7v4h3v8"/>,
    Instagram: <><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0" aria-hidden="true">{paths[name]}</svg>;
}

function HotelLink({ className = primary, children = 'Visit hotel website' }) {
  return <a href={HOTEL_URL} target="_blank" rel="noopener noreferrer" className={className}>{children}<Arrow external /></a>;
}

function HotelGallery() {
  const count = images.length;
  const [position, setPosition] = useState(1);
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);
  const active = count ? (position - 1 + count) % count : 0;
  const slides = count > 1 ? [images[count - 1], ...images, images[0]] : images;
  const move = delta => {
    if (count < 2) return;
    setAnimate(true);
    setPosition(i => i > 0 && i <= count ? i + delta : i);
  };
  useEffect(() => {
    if (paused || count < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => move(1), 4500);
    return () => window.clearInterval(timer);
  }, [paused, count]);
  const settle = () => {
    if (position === 0 || position === count + 1) {
      setAnimate(false);
      setPosition(position === 0 ? count : 1);
    }
  };

  return (
    <div className="min-w-0" aria-label="The Capetonian photo gallery" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)} onBlurCapture={e => { if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false); }}>
      <div className="relative aspect-[4/3] overflow-hidden bg-blue-950 sm:aspect-[16/10]">
        <div className="absolute inset-0 flex" onTransitionEnd={settle} style={{ transform: `translateX(-${count > 1 ? position * 100 : 0}%)`, transition: animate ? 'transform 650ms cubic-bezier(0.65, 0, 0.35, 1)' : 'none' }}>
          {slides.map((src, i) => <img key={i} src={src} alt={`The Capetonian — photograph ${count > 1 ? (i - 1 + count) % count + 1 : 1}`} aria-hidden={count > 1 && i !== position} loading="eager" className="h-full w-full shrink-0 object-cover" />)}
        </div>
        {count > 1 && <div className="absolute bottom-3 right-3 flex items-center gap-px bg-white text-neutral-900 sm:bottom-5 sm:right-5">
          <button type="button" onClick={() => move(-1)} aria-label="Previous photograph" className="grid h-11 w-11 place-items-center hover:bg-blue-50"><Arrow reverse /></button>
          <span aria-live="polite" className="px-3 text-xs font-bold tabular-nums">{String(active + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}</span>
          <button type="button" onClick={() => move(1)} aria-label="Next photograph" className="grid h-11 w-11 place-items-center hover:bg-blue-50"><Arrow /></button>
        </div>}
      </div>
      {count > 1 && <div className="mt-2 grid gap-2" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
        {images.map((src, i) => <button key={i} type="button" onClick={() => { setAnimate(true); setPosition(i + 1); }} aria-label={`Show photograph ${i + 1}`} aria-pressed={active === i} className={`relative aspect-[4/3] overflow-hidden border-2 transition ${active === i ? 'border-blue-600' : 'border-transparent opacity-70 hover:opacity-100'}`}><img src={src} alt="" className="h-full w-full object-cover" loading="lazy" /></button>)}
      </div>}
    </div>
  );
}

export default function TheCapetonian() {
  const [heroExpanded, setHeroExpanded] = useState(false);
  const bannerRef = useRef(null);
  const pageRef = useRef(null);
  useEffect(() => {
    const nodes = pageRef.current?.querySelectorAll('[data-reveal]');
    if (!nodes || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('hotel-visible');
        observer.unobserve(entry.target);
      }
    }), { threshold: 0.08 });
    nodes.forEach(node => { node.classList.add('hotel-reveal'); observer.observe(node); });
    return () => observer.disconnect();
  }, []);
  const [pastTop, setPastTop] = useState(false);
  const [overFooter, setOverFooter] = useState(false);
  useEffect(() => {
    const update = () => {
      setPastTop(window.scrollY > 40);
      const banner = bannerRef.current;
      if (banner) {
        const start = window.innerHeight * 0.95;
        const end = window.innerHeight * 0.25;
        const progress = Math.max(0, Math.min(1, (start - banner.getBoundingClientRect().top) / (start - end)));
        banner.style.setProperty('--inset', window.matchMedia('(prefers-reduced-motion: reduce)').matches ? '0px' : `calc(clamp(12px, 6vw, 160px) * ${1 - progress})`);
      }
      const footer = document.getElementById("site-footer");
      setOverFooter(Boolean(footer && footer.getBoundingClientRect().top <= 84));
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => { window.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
  }, []);
  return (
    <>
      <Seo title="The Capetonian | Stay & Explore Cape Town | Cape Frontier" description="Discover The Capetonian in Cape Town's CBD, with comfortable accommodation, Halaal hospitality and versatile conference and event venues." path="/the-capetonian" regionalTag={false} />
      <main ref={pageRef} className="relative min-h-screen bg-white font-bitter text-neutral-900">
        <style>{`
          .hotel-reveal > * { opacity: 0; transform: translateY(24px); transition: opacity 650ms cubic-bezier(.22,1,.36,1), transform 850ms cubic-bezier(.22,1,.36,1); }
          .hotel-visible > * { opacity: 1; transform: translateY(0); }
          .hotel-reveal > :nth-child(2) { transition-delay: 80ms; }
          .hotel-reveal > :nth-child(3) { transition-delay: 160ms; }
          .hotel-reveal > :nth-child(4) { transition-delay: 240ms; }
          .hotel-reveal > :nth-child(5) { transition-delay: 320ms; }
          .hotel-reveal > :nth-child(n+6) { transition-delay: 400ms; }
          @media(prefers-reduced-motion:reduce) { .hotel-reveal > * { opacity:1; transform:none; transition:none; } }
        `}</style>
        <div aria-hidden="true" className={`hero-gradient-bl fixed inset-x-0 top-0 z-[9989] bg-blue-950 pointer-events-none transition-[height,opacity] duration-300 motion-reduce:transition-none ${overFooter ? 'opacity-0' : 'opacity-100'} ${pastTop ? 'h-[72px] sm:h-[80px] lg:h-[84px]' : 'h-[96px] sm:h-[104px] lg:h-[108px]'}`} />
        <section className={`${wrap} relative pb-12 pt-[140px] sm:pt-[148px] lg:pb-20 lg:pt-[172px]`}>
          <div className="grid items-center gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
            <div data-reveal>
              <img src="/assets/brand/logo-the-capetonian.webp" alt="The Capetonian" className="mb-7 h-16 w-auto max-w-full object-contain object-left sm:h-20" />
              <p className={eyebrow}>Cape Town · City centre</p>
              <h1 className="mt-4 font-frank text-[clamp(2.15rem,8vw,5.8rem)] lg:text-[clamp(2.8rem,5.5vw,5.8rem)] font-bold leading-[0.98] tracking-tight">Meet, Stay &amp;<br /> Experience <span className="text-blue-600">Cape Town…</span></h1>
              <h2 className="mt-6 font-frank text-xl font-bold sm:text-2xl">Make The Capetonian Your Base For Discovering Cape Town.</h2>
              <div className="mt-4 max-w-xl text-base leading-[1.8] font-medium text-neutral-800 sm:text-lg">
                <p>Ideally situated in the heart of Cape Town's CBD, The Capetonian offers comfortable accommodation, warm hospitality and a convenient location from which to explore the <span className={heroExpanded ? '' : 'bg-gradient-to-r from-neutral-800 to-neutral-400 bg-clip-text text-transparent'}>Mother City.</span>{!heroExpanded && <><span className="text-neutral-400">… </span><button type="button" aria-expanded={false} aria-controls="hotel-hero-more" onClick={() => setHeroExpanded(true)} className="inline font-bold text-blue-600 hover:underline">See more</button></>}</p>
                <div id="hotel-hero-more" inert={!heroExpanded} aria-hidden={!heroExpanded} className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${heroExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                  <div className="min-h-0 overflow-hidden"><p className="pt-4">Whether you're discovering Cape Town's iconic attractions, experiencing its rich culture and heritage or enjoying its beautiful coastline, you'll always have a welcoming base to return to. <button type="button" aria-expanded={heroExpanded} aria-controls="hotel-hero-more" onClick={() => setHeroExpanded(false)} className="inline font-bold text-blue-600 hover:underline">See less</button></p></div>
                </div>
              </div>
              <div className="mt-7 grid gap-2 sm:flex sm:flex-wrap sm:gap-3"><HotelLink /><a href="#hotel-facilities" className={secondary}>Explore the hotel<Arrow /></a></div>
            </div>
            <div data-reveal><HotelGallery /></div>
          </div>
        </section>
        <div ref={bannerRef} style={{ clipPath: 'inset(0 var(--inset, clamp(12px, 6vw, 160px)) 0 var(--inset, clamp(12px, 6vw, 160px)))' }} className="w-full bg-white">
        <section className="relative isolate flex min-h-[300px] items-center justify-center overflow-hidden bg-neutral-900 px-12 py-12 sm:px-[clamp(48px,12vw,184px)] sm:py-20 text-center text-white sm:min-h-[420px]">
          <img src={hotelPhoto("bedroom")} alt="The Capetonian guest room" className="absolute inset-0 -z-20 h-full w-full object-cover" />
          <div className="absolute inset-0 -z-10 bg-black/50" />
          <div>
            <h2 className="font-serif text-4xl italic tracking-tight sm:text-7xl lg:text-8xl">Stay in comfort.</h2>
            <p className="mx-auto mt-5 max-w-xl font-bitter text-xs font-semibold uppercase tracking-[0.22em] sm:text-sm">Warm hospitality in the heart of Cape Town</p>
          </div>
        </section>
          <div className={"hero-gradient-bl bg-blue-950 text-white px-2 sm:px-[clamp(32px,10vw,160px)]"}>
            <div className="mx-auto grid max-w-6xl grid-cols-3 divide-x divide-white/20 py-3 sm:py-4">
              {[
                { value: '169', label: 'Comfortable guest rooms', icon: <><path d="M3 18V8m18 10v-7a2 2 0 0 0-2-2H9v6M3 15h18M3 11h6"/><path d="M3 18v2m18-2v2"/></> },
                { value: '6', label: 'Conference venues', icon: <><rect x="3" y="3" width="18" height="12" rx="1"/><path d="M12 15v5m-5 1h10M7 11l3-3 3 2 4-4"/></> },
                { value: '4', label: 'Hotel rating', icon: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/> },
              ].map(({value, label, icon}, index) => (
                <div key={label} className="cf-stat group relative flex min-w-0 flex-col items-center justify-center gap-1 px-1 text-center sm:flex-row sm:gap-3 sm:px-4" style={{ "--stat-delay": `${index * 3}s` }}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`cf-stat-icon cf-stat-icon-${index} h-5 w-5 shrink-0 text-white sm:h-8 sm:w-8`}>{icon}</svg>
                  <div className="min-w-0"><span className="cf-stat-number font-frank block text-2xl font-bold leading-none tracking-tight text-white sm:text-4xl">{value}</span>
                  <span className="mt-1 block text-[10px] font-semibold leading-tight text-white sm:text-xs">{label}</span></div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <section id="hotel-facilities" className="scroll-mt-28 bg-white">
          <div className={`${wrap} grid items-center gap-6 py-10 sm:gap-10 sm:py-16 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14 lg:py-24`}>
            <div data-reveal>
              <p className={eyebrow}>Accommodation & hospitality</p>
              <h2 className={`${heading} mt-3`}><span className="block">A Comfortable Stay,</span><span className="block text-blue-600">Close To It All</span></h2>
              <p className="mt-5 text-base leading-[1.8] font-medium text-neutral-800 sm:text-lg">With 169 well-appointed rooms, 6 conference venues and welcoming spaces to relax and unwind, The Capetonian caters to couples, families, individual travellers and groups.</p>
              <p className="mt-5 font-bold">Guests can enjoy:</p>
              <div className="mt-3 border-t border-neutral-200">
                {['A Club Lounge', 'Halaal dining and hospitality', 'Conferencing and event facilities'].map(item => <div key={item} className="border-b border-neutral-200 py-4 font-frank text-xl font-semibold">{item}</div>)}
              </div>
            </div>
            <div data-reveal><img src={hotelPhoto('bedroom')} alt="Hotel accommodation" className="aspect-[16/10] w-full object-cover" /><div className="mt-2 grid grid-cols-2 gap-2"><img src={hotelPhoto('foyer')} alt="Hotel foyer" className="aspect-[16/10] w-full object-cover" /><img src={hotelPhoto('restaurant')} alt="Hotel restaurant" className="aspect-[16/10] w-full object-cover" /></div></div>
          </div>
          <div className="hero-gradient-bl bg-blue-950 text-white">
          <div className={`${wrap} grid items-center gap-6 py-10 sm:gap-10 sm:py-16 lg:grid-cols-2 lg:gap-16 lg:py-24`}>
            <div data-reveal><img src={hotelPhoto('conference')} alt="Conference venue" className="aspect-[16/10] w-full object-cover" /></div>
            <div data-reveal>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/80">Conferences & events</p>
              <h2 className={`${heading} mt-3`}>Versatile Venues For Every Occasion</h2>
              <p className="mt-5 text-base leading-[1.8] font-medium text-white sm:text-lg">From conferences and corporate functions to gala dinners, celebrations and private events, The Capetonian offers versatile venues in the heart of Cape Town.</p>
              <p className="mt-4 text-base leading-[1.8] font-medium text-white sm:text-lg">Recently refurbished, our modern, flexible spaces can accommodate up to 400 delegates, with options for both large-scale events and more intimate gatherings. Supported by an experienced team and warm hospitality, we make bringing people together easy.</p>
              <a href="mailto:enquiries@capetonian.co.za?subject=Conference%20and%20event%20enquiry" className={`${secondary} mt-6 w-full text-sm sm:w-auto sm:text-base`}>Enquire about events<Arrow /></a>
            </div>
          </div>
          </div>
        </section>
        <section id="contact-details" className={`${wrap} py-10 sm:py-16 lg:py-24`}>
          <div className="grid min-w-0 gap-10 lg:grid-cols-2 lg:gap-16">
            <div data-reveal><p className={eyebrow}>Contact The Capetonian</p><h2 className={`${heading} mt-3`}>Discover Cape Town. <span className="text-blue-600">Stay With Us.</span></h2><p className="mt-4 text-base leading-[1.8] font-medium text-neutral-800 sm:text-lg">From vibrant attractions and cultural landmarks to beautiful beaches and scenic routes, there's plenty to explore during your stay.</p><Link to="/tours" className={`${primary} mt-6 w-full text-sm sm:w-auto sm:text-base`}>Explore Cape Town tours<Arrow /></Link></div>
            <div data-reveal className="min-w-0 border-t border-neutral-200 pt-7 lg:border-0 lg:pt-0"><h2 className="font-frank text-2xl font-bold">Ready To Plan Your Stay?</h2><p className="my-4 text-base leading-[1.8] font-medium text-neutral-800 sm:text-lg">Visit our website to discover more about The Capetonian, explore our accommodation and facilities and get in touch with our team.</p><div className="border-t border-neutral-200">{[['Website', 'www.capetonian.co.za', HOTEL_URL], ['Telephone', '+27 21 405 5670', 'tel:+27214055670'], ['Email', 'enquiries@capetonian.co.za', 'mailto:enquiries@capetonian.co.za']].map(([label, value, href]) => <a key={label} href={href} className="group flex min-w-0 items-center gap-2 border-b border-neutral-200 py-3 sm:gap-3 sm:py-5 hover:text-blue-600"><span className="grid h-9 w-9 shrink-0 place-items-center bg-blue-600/10 sm:h-11 sm:w-11 text-blue-600"><ContactIcon name={label} /></span><div className="min-w-0 flex-1"><p className="text-xs font-bold uppercase tracking-wider text-neutral-500">{label}</p><p className="mt-1 [overflow-wrap:anywhere] font-frank text-base font-semibold sm:text-xl">{value}</p></div><span className="hidden shrink-0 sm:block"><Arrow /></span></a>)}</div><p className="mt-5 font-bold">Follow The Capetonian:</p><div className="mt-3 grid grid-cols-2 gap-2 text-sm text-neutral-600 sm:flex sm:flex-wrap sm:gap-5 sm:text-base">{['Facebook', 'Instagram'].map(name => <span key={name} className="inline-flex min-w-0 items-center gap-2 border border-neutral-200 px-2 py-3 sm:border-0 sm:p-0"><span className="text-blue-600"><ContactIcon name={name} /></span>{name}</span>)}</div></div>
          </div>
        </section>
      </main>
      <style>{`
        .cf-stat-icon, .cf-stat-number {
          animation-duration: 9s; animation-delay: var(--stat-delay); animation-iteration-count: infinite;
          animation-timing-function: cubic-bezier(.22,1,.36,1);
        }
        .cf-stat-icon { transform-origin: center; transform-box: fill-box; }
        .cf-stat-icon-0 { animation-name: cf-bed; }
        .cf-stat-icon-1 { animation-name: cf-conference; }
        .cf-stat-icon-2 { animation-name: cf-star; }
        .cf-stat-number { animation-name: cf-number; }
        @keyframes cf-bed { 0%, 30%, 100% { transform: none; } 8% { transform: translateY(-5px) rotate(-9deg) scale(1.12); } 16% { transform: translateY(-3px) rotate(4deg); } }
        @keyframes cf-conference { 0%, 30%, 100% { transform: none; } 8% { transform: translateY(-4px) perspective(100px) rotateY(-35deg) scale(1.12); } 16% { transform: perspective(100px) rotateY(12deg); } }
        @keyframes cf-star { 0%, 30%, 100% { transform: none; } 10% { transform: translateY(-4px) rotate(72deg) scale(1.2); } 20% { transform: rotate(144deg); } 29% { transform: rotate(144deg); } }
        @keyframes cf-number { 0%, 30%, 100% { transform: none; } 12% { transform: translateY(-3px); } }
        @media (prefers-reduced-motion: reduce) { .cf-stat-icon, .cf-stat-number { animation: none; } }
      `}</style>
      <SiteFooter />
    </>
  );
}