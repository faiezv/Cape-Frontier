import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import SiteFooter from '../components/SiteFooter';
import { resolveImage } from '../utils/ImageLoader.js';

const HOTEL_URL = 'https://www.capetonian.co.za';
const images = Object.keys(import.meta.glob('/src/assets/images/content/TheCapetonian/*.webp'))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  .map(path => resolveImage(path.replace('/src', '')));

const wrap = 'mx-auto w-full max-w-[1500px] px-4 sm:px-6 lg:px-10';
const eyebrow = 'text-[11px] font-bold uppercase tracking-[0.2em] text-blue-600';
const heading = 'font-frank text-3xl font-bold leading-tight tracking-tight sm:text-5xl';
const primary = 'inline-flex items-center justify-center gap-3 rounded-full bg-blue-600 px-6 py-3.5 font-bold text-white transition hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600';
const secondary = 'inline-flex items-center justify-center gap-3 rounded-full border border-neutral-300 bg-white px-6 py-3.5 font-bold text-neutral-900 transition hover:border-blue-600 hover:text-blue-600';

function Arrow({ external = false, reverse = false }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`h-5 w-5 shrink-0 ${reverse ? 'rotate-180' : ''}`} aria-hidden="true"><path d={external ? 'M7 17 17 7M7 7h10v10' : 'M4 12h16m-6-6 6 6-6 6'} /></svg>;
}

function HotelLink({ className = primary, children = 'Visit hotel website' }) {
  return <a href={HOTEL_URL} target="_blank" rel="noopener noreferrer" className={className}>{children}<Arrow external /></a>;
}

function HotelGallery() {
  const [active, setActive] = useState(0);
  const count = images.length;
  const move = delta => setActive(i => (i + delta + count) % count);
  return (
    <div className="min-w-0" aria-label="The Capetonian photo gallery">
      <div className="relative aspect-[4/3] overflow-hidden bg-blue-950 sm:aspect-[16/10]">
        {images.map((src, i) => <img key={i} src={src} alt={`The Capetonian — photograph ${i + 1}`} aria-hidden={i !== active} loading={i === 0 ? 'eager' : 'lazy'} className={`absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out motion-reduce:transition-none ${i === active ? 'translate-x-0' : i < active ? '-translate-x-full' : 'translate-x-full'}`} />)}
        {count > 1 && <div className="absolute bottom-3 right-3 flex items-center gap-px bg-white text-neutral-900 sm:bottom-5 sm:right-5">
          <button type="button" onClick={() => move(-1)} aria-label="Previous photograph" className="grid h-11 w-11 place-items-center hover:bg-blue-50"><Arrow reverse /></button>
          <span aria-live="polite" className="px-3 text-xs font-bold tabular-nums">{String(active + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}</span>
          <button type="button" onClick={() => move(1)} aria-label="Next photograph" className="grid h-11 w-11 place-items-center hover:bg-blue-50"><Arrow /></button>
        </div>}
      </div>
      {count > 1 && <div className="mt-2 grid gap-2" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
        {images.map((src, i) => <button key={i} type="button" onClick={() => setActive(i)} aria-label={`Show photograph ${i + 1}`} aria-pressed={active === i} className={`relative aspect-[4/3] overflow-hidden border-2 transition ${active === i ? 'border-blue-600' : 'border-transparent opacity-70 hover:opacity-100'}`}><img src={src} alt="" className="h-full w-full object-cover" loading="lazy" /></button>)}
      </div>}
    </div>
  );
}

export default function TheCapetonian() {
  return (
    <>
      <Seo title="The Capetonian | Stay & Explore Cape Town | Cape Frontier" description="Discover The Capetonian in Cape Town's CBD, with comfortable accommodation, Halaal hospitality and versatile conference and event venues." path="/the-capetonian" regionalTag={false} />
      <main className="relative min-h-screen bg-white font-bitter text-neutral-900">
        <div aria-hidden="true" className="hero-gradient-bl absolute inset-x-0 top-0 h-[128px] bg-blue-950" style={{ maskImage: 'linear-gradient(to bottom, black 65%, transparent)' }} />
        <section className={`${wrap} relative pb-12 pt-[116px] sm:pt-[124px] lg:pb-20 lg:pt-[148px]`}>
          <div className="grid items-center gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
            <div>
              <img src="/assets/brand/logo-the-capetonian.webp" alt="The Capetonian" className="mb-7 h-16 w-auto max-w-full object-contain object-left sm:h-20" />
              <p className={eyebrow}>Cape Town · City centre</p>
              <h1 className="mt-4 font-frank text-[clamp(2.8rem,5.5vw,5.8rem)] font-bold leading-[0.98] tracking-tight">Meet, Stay &amp;<br /> Experience <span className="text-blue-600">Cape Town.</span></h1>
              <h2 className="mt-6 font-frank text-xl font-bold sm:text-2xl">Make The Capetonian your base for discovering Cape Town.</h2>
              <p className="mt-4 max-w-xl leading-relaxed text-neutral-600">Ideally situated in the heart of Cape Town's CBD, The Capetonian offers comfortable accommodation, warm hospitality and a convenient location from which to explore the Mother City.</p>
              <div className="mt-7 flex flex-wrap gap-3"><HotelLink /><a href="#hotel-facilities" className={secondary}>Explore the hotel<Arrow /></a></div>
            </div>
            <HotelGallery />
          </div>
        </section>
        <section className="bg-blue-700 text-white">
          <div className={`${wrap} grid grid-cols-3 divide-x divide-white/25 py-7 sm:py-10`}>
            {[['169', 'Guest rooms'], ['6', 'Function venues'], ['400', 'Delegates, up to']].map(([number, label]) => <div key={label} className="px-2 text-center"><p className="font-frank text-4xl font-bold sm:text-6xl">{number}</p><p className="mt-2 text-xs text-blue-100 sm:text-sm">{label}</p></div>)}
          </div>
        </section>
        <section id="hotel-facilities" className={`${wrap} scroll-mt-28 py-14 lg:py-24`}>
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-20">
            <div><p className={eyebrow}>Accommodation & hospitality</p><h2 className={`${heading} mt-3`}>A comfortable stay,<br /> close to it all.</h2><p className="mt-5 max-w-xl leading-relaxed text-neutral-600">With 169 well-appointed rooms, 6 function venues and welcoming spaces to relax and unwind, The Capetonian caters to couples, families, individual travellers and groups.</p><p className="mt-4 max-w-xl leading-relaxed text-neutral-600">Whether you're discovering Cape Town's iconic attractions, experiencing its rich culture and heritage or enjoying its beautiful coastline, you'll always have a welcoming base to return to.</p></div>
            <div className="border-t border-neutral-200">{['169 comfortable guest rooms', '6 function venues', 'A Club Lounge', 'Halaal dining and hospitality', 'Conferencing and event facilities'].map((item, i) => <div key={item} className="flex items-center gap-5 border-b border-neutral-200 py-5"><span className="text-xs font-bold text-blue-600">0{i + 1}</span><span className="font-frank text-lg font-semibold sm:text-xl">{item}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="ml-auto h-5 w-5 shrink-0 text-blue-600" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg></div>)}</div>
          </div>
        </section>
        <section className="bg-neutral-950 text-white">
          <div className={`${wrap} grid items-center gap-8 py-14 lg:grid-cols-[1fr_0.85fr] lg:gap-16 lg:py-20`}>
            <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-300">Conferences & events</p><h2 className={`${heading} mt-4`}>Versatile venues for every occasion.</h2><p className="mt-5 leading-relaxed text-neutral-300">From conferences and corporate functions to gala dinners, celebrations and private events, The Capetonian offers versatile venues in the heart of Cape Town.</p><p className="mt-4 leading-relaxed text-neutral-300">Recently refurbished, our modern, flexible spaces can accommodate up to 400 delegates, with options for both large-scale events and more intimate gatherings. Supported by an experienced team and warm hospitality, we make bringing people together easy.</p><a href="mailto:enquiries@capetonian.co.za?subject=Conference%20and%20event%20enquiry" className={`${primary} mt-7`}>Enquire about events<Arrow /></a></div>
            <div className="border-l-4 border-blue-500 bg-white/5 p-7 sm:p-12"><p className="text-sm font-bold text-blue-300">Space to bring people together</p><p className="mt-4 font-frank text-7xl font-bold tracking-tight sm:text-9xl">400</p><p className="mt-2 text-lg text-neutral-300">Delegates, up to</p><div className="mt-7 border-t border-white/20 pt-5 font-frank text-2xl font-bold">6 function venues</div></div>
          </div>
        </section>
        <section className="bg-blue-50"><div className={`${wrap} flex flex-col items-start justify-between gap-6 py-12 lg:flex-row lg:items-center lg:py-16`}><div><p className={eyebrow}>Explore the Mother City</p><h2 className={`${heading} mt-3`}>Discover Cape Town. Stay with us.</h2><p className="mt-4 max-w-2xl leading-relaxed text-neutral-600">From vibrant attractions and cultural landmarks to beautiful beaches and scenic routes, there's plenty to explore during your stay.</p></div><Link to="/tours" className={`${primary} shrink-0`}>Browse all tours<Arrow /></Link></div></section>
        <section className={`${wrap} py-14 lg:py-24`}>
          <div className="grid gap-8 lg:grid-cols-2 lg:gap-20"><div><p className={eyebrow}>Plan your stay</p><h2 className={`${heading} mt-3`}>Ready to plan your stay?</h2><p className="mt-5 max-w-xl leading-relaxed text-neutral-600">Visit our website to discover more about The Capetonian, explore our accommodation and facilities and get in touch with our team.</p><HotelLink className={`${primary} mt-6`} /></div><div className="border-t border-neutral-200">{[['Website', 'www.capetonian.co.za', HOTEL_URL], ['Telephone', '+27 21 405 5670', 'tel:+27214055670'], ['Email', 'enquiries@capetonian.co.za', 'mailto:enquiries@capetonian.co.za']].map(([label, value, href]) => <a key={label} href={href} {...(href.startsWith('https:') ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="group flex items-center justify-between gap-3 border-b border-neutral-200 py-5 hover:text-blue-600"><div className="min-w-0"><p className="text-xs font-bold uppercase tracking-wider text-neutral-500">{label}</p><p className="mt-1 break-words font-frank text-lg font-semibold sm:text-xl">{value}</p></div><Arrow external={href.startsWith('https:')} /></a>)}</div></div>
        </section>
      </main>
      <div id="contact-details"><SiteFooter /></div>
    </>
  );
}