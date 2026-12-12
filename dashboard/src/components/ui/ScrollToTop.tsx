import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

interface ScrollToTopProps {
  target?: HTMLElement | null;
  label?: string;
  dashboard?: boolean;
}

export default function ScrollToTop({ target, label = "العودة إلى أعلى الصفحة", dashboard = false }: ScrollToTopProps) {
  const scrollTarget = target === undefined ? window : target;
  const [visibility, setVisibility] = useState<{ target: Window | HTMLElement; visible: boolean } | null>(null);
  const visible = visibility?.target === scrollTarget && visibility.visible;

  useEffect(() => {
    if (!scrollTarget) return;
    const onScroll = () => setVisibility({
      target: scrollTarget,
      visible: (scrollTarget === window ? window.scrollY : (scrollTarget as HTMLElement).scrollTop) > 400,
    });
    onScroll();
    scrollTarget.addEventListener("scroll", onScroll, { passive: true });
    return () => scrollTarget.removeEventListener("scroll", onScroll);
  }, [scrollTarget]);

  const backToTop = () => {
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scrollTarget?.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <div
      className={`fixed bottom-6 end-6 ${dashboard ? "z-20" : "z-40"} transition-all duration-300 motion-reduce:transition-none ${
        visible
          ? "visible translate-y-0 opacity-100"
          : "invisible translate-y-4 opacity-0"
      }`}
    >
      <button
        type="button"
        onClick={backToTop}
        aria-label={label}
        tabIndex={visible ? 0 : -1}
        className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-white shadow-[0_10px_30px_-12px_rgba(15,22,50,0.55)] transition-colors hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <ArrowUp size={20} aria-hidden="true" />
      </button>
    </div>
  );
}
