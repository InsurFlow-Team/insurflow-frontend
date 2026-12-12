import { useEffect, useRef, useState, type ReactNode } from "react";
import { Contact, Home, Info, Layers3, LogIn, Mail, Menu, X } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import LanguageSwitcher from "../ui/LanguageSwitcher";
import { useTranslation } from "../../i18n/context";
import { usePublicMotion } from "../../hooks/usePublicMotion";
import "../../styles/public-site.css";

const links = [
  ["public.nav.home", "/", Home],
  ["public.nav.platform", "/platform", Layers3],
  ["public.nav.about", "/about", Info],
  ["public.nav.contact", "/contact", Contact],
] as const;

export function PublicHeader() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false); const drawerRef = useRef<HTMLElement>(null);
  useEffect(() => { if (!open) return; const previousOverflow = document.body.style.overflow; document.body.style.overflow = "hidden"; drawerRef.current?.focus(); const dismiss = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); }; window.addEventListener("keydown", dismiss); return () => { document.body.style.overflow = previousOverflow; window.removeEventListener("keydown", dismiss); }; }, [open]);

  return <header className="public-header">
    <div className="public-shell public-header__inner">
      <Link to="/" className="public-brand" aria-label="SAWN">
        <img src="/logo.jpeg" alt={t("public.brand.alt")} />
        <span>صَوْن <b>SAWN</b></span>
      </Link>
      <nav className="public-nav" aria-label={t("public.nav.home")}>
        {links.map(([key, to]) => <NavLink key={to} to={to} end={to === "/"}>{t(key)}</NavLink>)}
      </nav>
      <div className="public-actions">
        <LanguageSwitcher />
        <Link className="public-login" to="/login">{t("public.nav.login")}</Link>
        <Link className="public-button public-button--small" to="/contact?reason=demo">{t("public.nav.demo")}</Link>
      </div>
      <button type="button" className="public-menu" aria-label={t("public.nav.menu")} aria-expanded={open} aria-controls="public-mobile-drawer" onClick={() => setOpen(true)}>
        <Menu />
      </button>
    </div>{open && <><div className="public-mobile-overlay" onClick={() => setOpen(false)} aria-hidden="true" /><aside id="public-mobile-drawer" ref={drawerRef} className="public-mobile-nav" role="dialog" aria-modal="true" aria-label={t("public.nav.menu")} tabIndex={-1}><div className="public-mobile-nav__top"><Link to="/" className="public-brand" onClick={() => setOpen(false)}><img src="/logo.jpeg" alt={t("public.brand.alt")} /><span>صَوْن <b>SAWN</b></span></Link><button type="button" className="public-mobile-nav__close" aria-label={t("public.nav.closeMenu")} onClick={() => setOpen(false)}><X /></button></div><div className="public-mobile-nav__divider" /> <nav>{links.map(([key, to, Icon]) => <NavLink key={to} to={to} end={to === "/"} onClick={() => setOpen(false)}><Icon aria-hidden="true" />{t(key)}</NavLink>)}</nav><div className="public-mobile-nav__divider" /><div className="public-mobile-nav__actions"><Link to="/login" onClick={() => setOpen(false)}><LogIn aria-hidden="true" />{t("public.nav.login")}</Link><LanguageSwitcher /><Link className="public-button" to="/contact?reason=demo" onClick={() => setOpen(false)}>{t("public.nav.demo")}</Link></div></aside></>}
  </header>;
}

export function PublicFooter() {
  const { t } = useTranslation();
  return <footer className="public-footer">
    <div className="public-shell public-footer__grid">
      <div className="public-footer__brand"><div className="public-brand public-brand--footer"><img src="/logo.png" alt={t("public.brand.alt")} /><span>صَوْن <b>SAWN</b></span></div><p>{t("public.footer.tagline")}</p></div>
      <nav aria-label={t("public.footer.navigation")} className="public-footer__nav"><h2>{t("public.footer.navigation")}</h2>{links.map(([key, to]) => <Link key={to} to={to}>{t(key)}</Link>)}</nav>
      <div className="public-footer__contact"><h2>{t("public.footer.contactTitle")}</h2><a href="mailto:sawn.claims@gmail.com"><Mail aria-hidden="true" />sawn.claims@gmail.com</a><Link to="/contact">{t("public.footer.contactLink")}</Link></div>
    </div>
    <div className="public-shell public-footer__bottom">{t("public.footer.rights", { year: new Date().getFullYear() })}</div>
  </footer>;
}

export default function PublicLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const rootRef = useRef<HTMLDivElement>(null);
  usePublicMotion(rootRef);
  useEffect(() => {
    document.title = t("public.meta.title");
    document.querySelector('meta[name="description"]')?.setAttribute("content", t("public.meta.description"));
  }, [t]);
  return <div ref={rootRef} className="public-site"><PublicHeader /><main>{children}</main><PublicFooter /></div>;
}
