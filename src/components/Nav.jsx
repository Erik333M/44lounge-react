import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useContent, useLanguage } from '../content/ContentContext.jsx';
import { asset } from '../asset.js';
import { LANGUAGES } from '../content/i18n.js';
import { onScroll } from '../lib/motion.js';
import { OpenStatus, telHref } from './ui.jsx';
import { BookButton } from './Booking.jsx';

// Header colors from the admin (Header section). Empty values keep the design's own colors.
const v = (x) => (x && String(x).trim()) || undefined;
export function headerStyle(header = {}) {
  const c = header.colors || {};
  return { '--nav-bg': v(c.background), '--nav-link': v(c.links), '--nav-link-active': v(c.activeLink) };
}
export function headerButtonsStyle(header = {}) {
  const c = header.colors || {};
  return { '--accent': v(c.buttons), '--on-accent': v(c.buttonText) };
}

export function Brand() {
  const { general, header = {} } = useContent();
  const c = header.colors || {};
  const [first, ...rest] = String(general.brand).split(' ');
  const logo = header.logo || {};
  // a picture logo (Header → Logo → Picture) replaces the neon text
  if (logo.image) {
    return (
      <Link
        to="/"
        className="brand brand--image"
        aria-label={`${general.brand} home`}
        style={{ '--logo-h': `${Number(logo.height) || 52}px`, '--logo-h-m': `${Number(logo.mobileHeight) || 40}px` }}
      >
        <img src={asset(logo.image)} alt={general.brand} />
      </Link>
    );
  }
  return (
    <Link to="/" className="brand" aria-label={`${general.brand} home`} style={{ '--logo-text': v(c.logoText), '--logo-glow': v(c.logoGlow) }}>
      <span className="brand__num">{first}</span>
      {rest.join(' ')}
    </Link>
  );
}

// EN / ՀԱՅ / РУ
export function LanguageSwitch({ className = '', tabIndex }) {
  const { lang, setLang, t } = useLanguage();
  return (
    <div className={`lang-switch ${className}`} role="group" aria-label={t('Language')}>
      {LANGUAGES.map((l) => (
        <button
          key={l.code}
          type="button"
          lang={l.code}
          title={l.name}
          aria-pressed={lang === l.code}
          className={lang === l.code ? 'is-active' : undefined}
          tabIndex={tabIndex}
          onClick={() => setLang(l.code)}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}

export default function Nav() {
  const { general, buttons, header = {} } = useContent();
  const show = { status: header.showStatus !== false, languages: header.showLanguages !== false, book: header.showBookButton !== false };
  const { t } = useLanguage();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [intro, setIntro] = useState(pathname === '/');
  const [open, setOpen] = useState(false);

  const links = [
    ['/', general.nav.home],
    ['/menu', general.nav.menu],
    ['/about', general.nav.about],
    ['/visit', general.nav.visit],
  ];

  useEffect(() => {
    let last = window.scrollY;
    const update = () => {
      const y = window.scrollY;
      setScrolled(y > 40);
      setIntro(pathname === '/' && y < 30);
      setHidden(y > 400 && y > last + 4); // hide while scrolling down, show on the way up
      if (y < last - 4 || y < 400) setHidden(false);
      last = y;
    };
    update();
    return onScroll(update);
  }, [pathname]);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    document.documentElement.style.overflow = open ? 'hidden' : '';
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <header
        className={`nav${scrolled && !open ? ' is-scrolled' : ''}${hidden && !open ? ' is-hidden' : ''}${intro && !open ? ' is-intro' : ''}`}
        style={headerStyle(header)}
      >
        <div className="wrap nav__inner">
          <Brand />
          <nav className="nav__links" aria-label={t('Main')}>
            {links.map(([to, label]) => (
              <NavLink key={to} to={to} end={to === '/'}>
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="nav__right" style={headerButtonsStyle(header)}>
            {show.status && <OpenStatus />}
            {show.languages && <LanguageSwitch className="nav__lang" />}
            {show.book && <BookButton className="btn btn--accent btn--small" />}
            <button
              type="button"
              className={`nav__burger${open ? ' is-open' : ''}`}
              aria-label={open ? t('Close menu') : t('Open menu')}
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
            >
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>

      <div className={`menu-overlay${open ? ' is-open' : ''}`} aria-hidden={!open} style={{ ...headerStyle(header), ...headerButtonsStyle(header) }}>
        <nav className="menu-overlay__links" aria-label="Mobile">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} tabIndex={open ? 0 : -1}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="menu-overlay__foot">
          {show.status && <OpenStatus withTime />}
          <p className="muted">{general.address}</p>
          {show.book && <BookButton className="btn btn--accent" tabIndex={open ? 0 : -1} onClickCapture={() => setOpen(false)} />}
          <a className="btn" href={telHref(general.phone)} tabIndex={open ? 0 : -1}>
            {buttons.call} {general.phone}
          </a>
        </div>
      </div>
    </>
  );
}
