import React, { useRef } from "react";

import PaystackSupported from "./PaystackSupported.jsx";
import WhatMakesUsDifferent from "./WhatMakesUsDifferent.jsx";
import Affiliations from "../Affiliations.jsx";


// <TourCategories /> is intentionally not rendered: the same four categories
// are already the tabs inside <Tours />. Re-import it if you want it back.

const About = () => {
  const toursSectionRef = useRef(null);

  return (
    <div className="relative flex w-full max-w-full flex-col bg-white">
      {/* Background pattern */}
      {/* <img
        src={bgPattern}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-70"
        alt=""
      /> */}


      {/* Tour browser (single entry point for finding a tour)
      <section id="tours" ref={toursSectionRef} className="relative z-30">
        <Tours />
      </section> */}

      {/* Featured tours, then payment trust note, in one container */}
      <section className="relative z-20 w-full ">
          <PaystackSupported />
      </section>

      <section className="relative z-20 w-full scroll-mt-24 mb-16">
        <WhatMakesUsDifferent />
      </section>

      <Affiliations />
    </div>
  );
};

export default About;