import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Lock, ShieldCheck, Wallet, KeyRound, Radio } from 'lucide-react';
import { LandingNav } from '@/components/landing/LandingNav';
import { ArchitectureVisual } from '@/components/landing/ArchitectureVisual';
import { isLandingLocale, landingLocales, type LandingLocale } from '@/lib/landing-i18n';

export function generateStaticParams() {
  return landingLocales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLandingLocale(locale)) return {};
  return locale === 'en'
    ? { title: 'Bagdja Console', description: 'Production-ready backend for modern applications.' }
    : { title: 'Bagdja Console', description: 'Backend siap pakai untuk aplikasi modern.' };
}

const copy = {
  en: {
    pill: 'Production-ready backend for applications',
    title1: 'Build your application.',
    title2: 'Bagdja handles money & identity.',
    subtitle: 'Register your application in Console, obtain credentials, and use the same core services that power Bagdja products: login and SSO, wallets, payments, escrow, payouts, events, and logs.',
    primary: 'Create account & register app',
    secondary: 'See how it works',
    foundation: 'Foundation',
    foundationTitle: 'Three production-ready foundations',
    foundationLead: 'Manage everything from Console. Use only what your application needs.',
    identity: 'Identity', identityBody: 'One Bagdja account for users and teams.',
    money: 'Money', moneyBody: 'Unified wallet and transaction ledger.',
    operations: 'Operations', operationsBody: 'Events, notifications, storage, and logs.',
    steps: 'How it works',
    stepsTitle: 'From registration to your first transaction',
    step1: 'Create account & organization',
    step1Body: 'Sign up with email or Google, then create an organization for your team.',
    step2: 'Register your application',
    step2Body: 'Get application credentials and configure payment methods, fees, and payouts.',
    step3: 'Connect and run',
    step3Body: 'Call APIs with application credentials and listen for webhooks or events.',
    security: 'Security',
    securityTitle: 'Serious protection for real money',
    securityBody: 'Security rules are built into core services, protecting every connected application.',
    faq: 'FAQ',
    faqTitle: 'Frequently asked questions',
    ctaTitle: 'Focus on your product. The foundation is ready.',
    ctaBody: 'Create an account, register your first application, and connect the services you need.',
    start: 'Get started',
    login: 'Already have an account? Sign in',
  },
  id: {
    pill: 'Backend siap pakai untuk aplikasimu',
    title1: 'Kamu bangun aplikasinya.',
    title2: 'Bagdja urus uang & identitasnya.',
    subtitle: 'Daftarkan aplikasimu di Console, dapatkan kredensial, lalu pakai layanan inti yang sama dengan yang menjalankan produk-produk Bagdja: login dan SSO, wallet, pembayaran, escrow, pencairan dana, event, dan log.',
    primary: 'Buat akun & daftarkan aplikasi',
    secondary: 'Lihat cara kerjanya',
    foundation: 'Fondasi',
    foundationTitle: 'Tiga lapis yang sudah siap digunakan',
    foundationLead: 'Semua dikelola dari Console. Ambil yang kamu butuhkan.',
    identity: 'Identitas', identityBody: 'Satu akun Bagdja untuk pengguna dan timmu.',
    money: 'Uang', moneyBody: 'Wallet dan ledger transaksi yang terpusat.',
    operations: 'Operasional', operationsBody: 'Event, notifikasi, storage, dan log.',
    steps: 'Cara kerja',
    stepsTitle: 'Dari daftar sampai transaksi pertama',
    step1: 'Buat akun & organisasi',
    step1Body: 'Daftar dengan email atau Google, lalu buat organisasi untuk timmu.',
    step2: 'Daftarkan aplikasimu',
    step2Body: 'Dapatkan kredensial aplikasi dan atur metode bayar, biaya, serta pencairan.',
    step3: 'Sambungkan & jalan',
    step3Body: 'Panggil API dengan kredensial aplikasi dan dengarkan webhook atau event.',
    security: 'Keamanan',
    securityTitle: 'Uang orang lain, diperlakukan dengan serius',
    securityBody: 'Aturan keamanan diterapkan di layanan inti dan melindungi setiap aplikasi.',
    faq: 'FAQ',
    faqTitle: 'Pertanyaan yang sering muncul',
    ctaTitle: 'Fokus ke produkmu. Fondasinya sudah siap.',
    ctaBody: 'Buat akun, daftarkan aplikasi pertamamu, dan sambungkan layanan yang kamu butuhkan.',
    start: 'Mulai sekarang',
    login: 'Sudah punya akun? Masuk',
  },
} as const;

export default async function LocaleLandingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: localeParam } = await params;
  if (!isLandingLocale(localeParam)) notFound();
  const locale = localeParam as LandingLocale;
  const t = copy[locale];
  const pillars = [
    { icon: KeyRound, title: t.identity, body: t.identityBody },
    { icon: Wallet, title: t.money, body: t.moneyBody },
    { icon: Radio, title: t.operations, body: t.operationsBody },
  ];

  return (
    <div className="landing-root relative min-h-screen overflow-x-clip bg-[var(--bg-main)] text-[var(--text-primary)]">
      <LandingNav locale={locale} />
      <main id="top">
        <section className="relative px-4 pb-16 pt-32 text-center sm:px-6 sm:pt-40">
          <div className="mx-auto max-w-3xl">
            <p className="inline-flex items-center rounded-full border border-[var(--border-default)] bg-white/[0.03] px-3 py-1 text-xs text-[var(--text-secondary)]">
              {t.pill}
            </p>
            <h1 className="mt-6 text-4xl font-semibold leading-[1.1] text-white sm:text-6xl">
              {t.title1}<br /><span className="landing-gradient-text">{t.title2}</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">{t.subtitle}</p>
            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row">
              <Link href="/register" className="landing-btn-primary justify-center px-6 py-3">{t.primary}<ArrowRight size={18} /></Link>
              <a href="#cara-kerja" className="landing-btn-ghost justify-center px-6 py-3">{t.secondary}</a>
            </div>
          </div>
          <div className="mt-16"><ArchitectureVisual locale={locale} /></div>
        </section>

        <section id="fondasi" className="scroll-mt-20 px-4 py-20 sm:px-6">
          <div className="mx-auto max-w-6xl text-center">
            <p className="font-mono text-xs uppercase tracking-[0.25em] text-[var(--action-primary)]">{t.foundation}</p>
            <h2 className="mt-3 text-3xl font-semibold text-white sm:text-4xl">{t.foundationTitle}</h2>
            <p className="mt-4 text-[var(--text-secondary)]">{t.foundationLead}</p>
            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {pillars.map((pillar) => (
                <article key={pillar.title} className="landing-card rounded-2xl p-6 text-left">
                  <pillar.icon size={22} className="text-[var(--brand-info)]" />
                  <h3 className="mt-4 text-xl font-semibold text-white">{pillar.title}</h3>
                  <p className="mt-2 text-sm text-[var(--text-secondary)]">{pillar.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="cara-kerja" className="scroll-mt-20 px-4 py-20 sm:px-6">
          <div className="mx-auto max-w-4xl">
            <p className="text-center font-mono text-xs uppercase tracking-[0.25em] text-[var(--action-primary)]">{t.steps}</p>
            <h2 className="mt-3 text-center text-3xl font-semibold text-white sm:text-4xl">{t.stepsTitle}</h2>
            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {[
                [t.step1, t.step1Body],
                [t.step2, t.step2Body],
                [t.step3, t.step3Body],
              ].map(([title, body], index) => (
                <article key={title} className="landing-card rounded-2xl p-5">
                  <span className="landing-step flex h-10 w-10 items-center justify-center rounded-full">{index + 1}</span>
                  <h3 className="mt-4 font-semibold text-white">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">{body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="keamanan" className="scroll-mt-20 px-4 py-20 sm:px-6">
          <div className="mx-auto max-w-4xl text-center">
            <p className="font-mono text-xs uppercase tracking-[0.25em] text-[var(--action-primary)]">{t.security}</p>
            <h2 className="mt-3 text-3xl font-semibold text-white sm:text-4xl">{t.securityTitle}</h2>
            <p className="mt-4 text-[var(--text-secondary)]">{t.securityBody}</p>
            <div className="mt-10 grid gap-4 md:grid-cols-2">
              {[Lock, ShieldCheck].map((Icon, index) => (
                <article key={index} className="landing-card flex items-center gap-4 rounded-2xl p-5 text-left">
                  <Icon size={22} className="text-[var(--brand-success)]" />
                  <p className="text-sm text-[var(--text-secondary)]">{locale === 'en' ? (index === 0 ? 'PIN confirmation for sensitive transactions.' : 'OTP verification for sensitive account changes.') : (index === 0 ? 'Konfirmasi PIN untuk transaksi sensitif.' : 'Verifikasi OTP untuk perubahan akun sensitif.')}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="faq" className="scroll-mt-20 px-4 py-20 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <p className="font-mono text-xs uppercase tracking-[0.25em] text-[var(--action-primary)]">{t.faq}</p>
            <h2 className="mt-3 text-3xl font-semibold text-white sm:text-4xl">{t.faqTitle}</h2>
            <details className="landing-faq landing-card mt-10 rounded-2xl px-5 py-4 text-left">
              <summary className="cursor-pointer font-medium text-white">{locale === 'en' ? 'What is Bagdja Console?' : 'Apa itu Bagdja Console?'}</summary>
              <p className="mt-3 text-sm text-[var(--text-secondary)]">{locale === 'en' ? 'Console is the central place to register applications and manage Bagdja services.' : 'Console adalah tempat terpusat untuk mendaftarkan aplikasi dan mengatur layanan Bagdja.'}</p>
            </details>
          </div>
        </section>

        <section className="px-4 pb-24 pt-8 sm:px-6">
          <div className="landing-cta mx-auto max-w-5xl rounded-3xl px-6 py-14 text-center sm:px-12">
            <h2 className="text-3xl font-semibold text-white sm:text-4xl">{t.ctaTitle}</h2>
            <p className="mx-auto mt-4 max-w-xl text-[var(--text-secondary)]">{t.ctaBody}</p>
            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row">
              <Link href="/register" className="landing-btn-primary justify-center px-6 py-3">{t.start}<ArrowRight size={18} /></Link>
              <Link href="/login" className="landing-btn-ghost justify-center px-6 py-3">{t.login}</Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
