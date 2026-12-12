import type { MessageKey } from "../../i18n";

type Translate = (key: MessageKey) => string;

export default function HeroVisual({ t }: { t: Translate }) {
  return <div className="hero-composition">
    <img className="hero-composition__art" src="/images/landing/hero-composition.webp" alt={t("public.image.heroAlt")} />
  </div>;
}
