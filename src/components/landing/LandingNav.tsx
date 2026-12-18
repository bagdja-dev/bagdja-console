'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { landingLocaleLabels, landingLocales, type LandingLocale } from '@/lib/landing-i18n';

const noopSubscribe = () => () => {};

function hasSession(): boolean {
  try {
    return Boolean(sessionStorage.getItem('bagdja_access_token'));
  } catch {
    return false;
  }
}

export function LandingNav({ locale = 'id' }: { locale?: LandingLocale }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  // Session token lives in sessionStorage; server render assumes logged out.
  const loggedIn = useSyncExternalStore(noopSubscribe, hasSession, () => false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const close = () => setOpen(false);
  const copy = locale === 'en'
    ? {
        foundation: 'Foundation', how: 'How it works', security: 'Security', faq: 'FAQ',
        navigation: 'Main navigation', dashboard: 'Open Dashboard', login: 'Sign in', register: 'Create account',
        openMenu: 'Open menu', closeMenu: 'Close menu',
      }
    : {
        foundation: 'Fondasi', how: 'Cara kerja', security: 'Keamanan', faq: 'FAQ',
        navigation: 'Navigasi utama', dashboard: 'Buka Dashboard', login: 'Masuk', register: 'Buat akun',
        openMenu: 'Buka menu', closeMenu: 'Tutup menu',
      };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300 ${
        scrolled || open
          ? 'border-[var(--border-default)] bg-[#020617]/85 backdrop-blur-xl'
          : 'border-transparent bg-transparent'
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6" aria-label={copy.navigation}>
        <Link href="/" className="flex items-center gap-2.5" onClick={close}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="" className="h-7 w-auto" width={54} height={28} />
          <span className="text-sm font-semibold tracking-wide text-white">
            Bagdja <span className="text-[var(--action-primary)]">Console</span>
          </span>
        </Link>

        <div className="hidden items-center gap-8 md:flex">
          {[
            { href: '#fondasi', label: copy.foundation },
            { href: '#cara-kerja', label: copy.how },
            { href: '#keamanan', label: copy.security },
            { href: '#faq', label: copy.faq },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm text-[var(--text-secondary)] transition-colors hover:text-white"
            >
              {item.label}
            </a>
          ))}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <select
            aria-label="Language"
            value={locale}
            onChange={(event) => {
              document.cookie = `bagdja_console_locale=${event.target.value}; path=/; max-age=31536000; SameSite=Lax`;
              window.location.assign(`/${event.target.value}`);
            }}
            className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-main)] px-2 py-2 text-sm text-[var(--text-primary)]"
          >
            {landingLocales.map((code) => (
              <option key={code} value={code}>{landingLocaleLabels[code]}</option>
            ))}
          </select>
          {loggedIn ? (
            <Link href="/dashboard" className="landing-btn-primary">
              {copy.dashboard}
            </Link>
          ) : (
            <>
              <Link href="/login" className="text-sm text-[var(--text-secondary)] transition-colors hover:text-white">
                {copy.login}
              </Link>
              <Link href="/register" className="landing-btn-primary">
                {copy.register}
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-white md:hidden"
          aria-expanded={open}
          aria-controls="landing-mobile-menu"
          aria-label={open ? copy.closeMenu : copy.openMenu}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>

      {open && (
        <div id="landing-mobile-menu" className="border-t border-[var(--border-default)] px-4 pb-6 pt-2 md:hidden">
          <ul className="flex flex-col">
            {[
              { href: '#fondasi', label: copy.foundation },
              { href: '#cara-kerja', label: copy.how },
              { href: '#keamanan', label: copy.security },
              { href: '#faq', label: copy.faq },
            ].map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  onClick={close}
                  className="block py-3 text-base text-[var(--text-secondary)] hover:text-white"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
          <select
            aria-label="Language"
            value={locale}
            onChange={(event) => {
              document.cookie = `bagdja_console_locale=${event.target.value}; path=/; max-age=31536000; SameSite=Lax`;
              window.location.assign(`/${event.target.value}`);
            }}
            className="mt-3 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-main)] px-3 py-2 text-sm text-[var(--text-primary)]"
          >
            {landingLocales.map((code) => (
              <option key={code} value={code}>{landingLocaleLabels[code]}</option>
            ))}
          </select>
          <div className="mt-4 flex flex-col gap-3">
            {loggedIn ? (
              <Link href="/dashboard" className="landing-btn-primary justify-center" onClick={close}>
                {copy.dashboard}
              </Link>
            ) : (
              <>
                <Link href="/register" className="landing-btn-primary justify-center" onClick={close}>
                  {copy.register}
                </Link>
                <Link href="/login" className="landing-btn-ghost justify-center" onClick={close}>
                  {copy.login}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
