"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollSmoother } from "gsap/ScrollSmoother";

export function PageMotion({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const wrapper = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const viewport = wrapper.current;
    const page = content.current;
    if (!viewport || !page) return;
    gsap.registerPlugin(ScrollTrigger, ScrollSmoother);
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference) and (min-width: 981px) and (pointer: fine)", () => {
      let smoother: ScrollSmoother | undefined;
      let pins: ScrollTrigger[] = [];
      function sync() {
        const scrollable = page!.offsetHeight > window.innerHeight + 12;
        if (scrollable && !smoother) {
          smoother = ScrollSmoother.create({ wrapper: viewport!, content: page!, smooth: 2, effects: true });
          pins = Array.from(page!.querySelectorAll<HTMLElement>(".shape"), shape =>
            ScrollTrigger.create({ trigger: shape, pin: true, start: "center center", end: "+=300" }),
          );
        } else if (!scrollable && smoother) {
          pins.forEach(pin => pin.kill());
          pins = [];
          smoother.kill();
          smoother = undefined;
        }
      }
      function jump(event: MouseEvent) {
        if (!smoother || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const trigger = (event.target as Element).closest<HTMLElement>("[data-scroll-to]");
        const target = trigger?.dataset.scrollTo;
        const section = target ? document.getElementById(target) : null;
        if (!section) return;
        event.preventDefault();
        smoother.scrollTo(section, true, "center center");
      }
      sync();
      const resize = new ResizeObserver(sync);
      resize.observe(page);
      window.addEventListener("resize", sync);
      page.addEventListener("click", jump);
      return () => {
        resize.disconnect();
        window.removeEventListener("resize", sync);
        page.removeEventListener("click", jump);
        pins.forEach(pin => pin.kill());
        smoother?.kill();
      };
    });
    return () => media.revert();
  }, [pathname]);

  return <div ref={wrapper}><div ref={content}>{children}</div></div>;
}
