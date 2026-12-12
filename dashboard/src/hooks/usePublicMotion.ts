import { useEffect, useLayoutEffect, type RefObject } from "react";

const revealSelector = [
  ".sawn-hero__copy > .public-kicker",
  ".sawn-hero__copy > h1",
  ".sawn-hero__copy > p:not(.public-kicker)",
  ".public-hero__actions",
  ".hero-composition",
  ".public-intro",
  ".sawn-capability",
  ".sawn-journey__board",
  ".sawn-solutions__grid article",
  ".sawn-value li",
  ".public-cta .public-shell > div",
  ".public-cta .public-button",
  ".platform-hero .public-shell > div > *",
  ".platform-hero .public-shell img",
  ".platform-process__intro",
  ".platform-process li",
  ".platform-section-heading",
  ".platform-explorer",
  ".platform-editorial__row > *",
  ".platform-permissions__grid > *",
  ".about-hero .public-shell > div > *",
  ".about-project .public-shell > div > *",
  ".about-principles article",
  ".contact-hero .public-shell > *",
  ".contact-intro",
  ".contact-form",
  ".public-footer__grid > *",
  ".public-footer__bottom",
].join(",");

function clearReveal(nodes: HTMLElement[]) {
  nodes.forEach((node) => {
    node.removeAttribute("data-reveal");
    node.classList.remove("is-revealed");
    node.style.removeProperty("--reveal-delay");
  });
}

export function usePublicMotion<T extends HTMLElement>(rootRef: RefObject<T | null>) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const nodes = Array.from(root.querySelectorAll<HTMLElement>(revealSelector));
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    root.classList.add("public-motion-ready");

    if (reduce || typeof IntersectionObserver === "undefined") {
      nodes.forEach((node) => node.classList.add("is-revealed"));
      return () => {
        root.classList.remove("public-motion-ready");
        clearReveal(nodes);
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -4% 0px" },
    );

    nodes.forEach((node, index) => {
      node.setAttribute("data-reveal", "");
      node.style.setProperty("--reveal-delay", `${(index % 6) * 60}ms`);
      observer.observe(node);
    });

    return () => {
      observer.disconnect();
      root.classList.remove("public-motion-ready");
      clearReveal(nodes);
    };
  }, [rootRef]);

  useEffect(() => {
    const header = document.querySelector<HTMLElement>(".public-header");
    if (!header) return;
    const update = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      header.classList.remove("is-scrolled");
    };
  }, []);
}
