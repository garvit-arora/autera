"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function LandingMotion() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const context = gsap.context(() => {
      gsap.from("[data-hero]", { opacity: 0, y: 22, duration: .75, stagger: .1, ease: "power2.out" });
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((element) => {
        gsap.from(element, { opacity: 0, y: 28, duration: .7, ease: "power2.out", scrollTrigger: { trigger: element, start: "top 86%", once: true } });
      });
    });
    return () => context.revert();
  }, []);
  return null;
}
