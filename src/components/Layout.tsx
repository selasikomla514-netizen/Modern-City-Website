import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X, Phone, MessageCircle } from 'lucide-react';
import type { HotelSettings } from '../types/hotel';
import { buildTelHref, buildWhatsAppUrl } from '../lib/whatsapp';
import { EASE_EDITORIAL, StaggerGroup, StaggerItem } from './MotionPrimitives';

export type PagePath =
  | '/'
  | '/about'
  | '/rooms'
  | '/facilities'
  | '/conferences'
  | '/gallery'
  | '/contact'
  | '/admin';

interface LayoutProps {
  currentPath: PagePath;
  settings: HotelSettings;
  onNavigate: (path: PagePath) => void;
  onOpenBooking: () => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ label: string; path: PagePath }> = [
  { label: 'Home', path: '/' },
  { label: 'About', path: '/about' },
  { label: 'Rooms & Suites', path: '/rooms' },
  { label: 'Facilities', path: '/facilities' },
  { label: 'Conferences & Events', path: '/conferences' },
  { label: 'Gallery', path: '/gallery' },
  { label: 'Contact', path: '/contact' },
];

const OFFICIAL_LOGO_SRC = '/assets/aistudio/logo_03b7936f.png';

export function Layout({
  currentPath,
  settings,
  onNavigate,
  onOpenBooking,
  children,
}: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNav = (path: PagePath) => {
    setMobileMenuOpen(false);
    onNavigate(path);
  };

  const floatingWaHref = buildWhatsAppUrl(
    settings.whatsappNumber,
    'Hello Modern City Hotel, I would like to make an enquiry.'
  );

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#555555]">
      {/* Sticky Header: Official Logo Left — Nav Links — Primary CTA */}
      <header
        className={`sticky top-0 z-40 bg-white border-b border-[#E8C9A0] transition-all duration-300 ${
          scrolled ? 'shadow-[0_6px_22px_-16px_rgba(26,26,26,0.22)]' : 'shadow-none'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[78px] flex items-center justify-between gap-4 sm:gap-6">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleNav('/');
            }}
            aria-label="Modern City Hotel Home"
            className="flex items-center shrink-0 py-1"
          >
            <img
              src={OFFICIAL_LOGO_SRC}
              alt="Modern City Hotel"
              className="h-12 sm:h-[62px] w-auto object-contain shrink-0"
            />
          </a>

          <nav
            aria-label="Main navigation"
            className="hidden lg:flex items-center gap-5 xl:gap-7 text-[12.5px] font-medium tracking-[0.02em] text-[#1A1A1A]"
          >
            {NAV_ITEMS.map((item) => {
              const active = currentPath === item.path;
              return (
                <a
                  key={item.path}
                  href={item.path}
                  data-active={active ? 'true' : 'false'}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav(item.path);
                  }}
                  className={`nav-link-underline whitespace-nowrap shrink-0 py-1.5 transition-colors duration-300 ${
                    active
                      ? 'text-[#1A1A1A] font-semibold'
                      : 'text-[#1A1A1A] hover:text-[#A67C2E]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenBooking}
              className="px-4 sm:px-5 py-2.5 bg-[#C9A45C] text-[#1A1A1A] text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:bg-[#A67C2E] active:scale-[0.985] transition-all duration-300 whitespace-nowrap shrink-0"
            >
              BOOK NOW
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden p-2 text-[#1A1A1A] border border-[#A67C2E]/50 hover:border-[#A67C2E] transition-colors duration-300"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Animated Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              key="mobile-drawer"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: EASE_EDITORIAL }}
              aria-label="Mobile navigation"
              className="lg:hidden bg-white border-t border-[#E8C9A0] px-4 py-4 space-y-1 shadow-lg"
            >
              {NAV_ITEMS.map((item, idx) => {
                const active = currentPath === item.path;
                return (
                  <motion.a
                    key={item.path}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.25, delay: idx * 0.03, ease: EASE_EDITORIAL }}
                    href={item.path}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNav(item.path);
                    }}
                    className={`block px-3 py-2.5 text-sm font-medium transition-colors duration-250 ${
                      active
                        ? 'bg-[#F5E6C8] text-[#1A1A1A] font-semibold'
                        : 'text-[#1A1A1A] hover:bg-[#F5E6C8]/60 hover:text-[#A67C2E]'
                    }`}
                  >
                    {item.label}
                  </motion.a>
                );
              })}
              <div className="pt-3 mt-3 border-t border-[#E8C9A0] flex items-center gap-3">
                <a
                  href={buildTelHref(settings.phonePrimary)}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 bg-[#1A2E4A] text-white text-xs font-medium hover:bg-[#1A1A1A] transition-colors duration-250"
                >
                  <Phone className="w-3.5 h-3.5 text-[#C9A45C]" />
                  Call Hotel
                </a>
                <a
                  href={floatingWaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 bg-[#25D366] text-white text-xs font-medium hover:opacity-90 transition-opacity duration-250"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-white" />
                  WhatsApp
                </a>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">{children}</main>

      {/* Branded Dark Footer with Official Logo Top-Centre */}
      <footer className="bg-[#1A1A1A] text-white border-t border-[#C9A45C]/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
          {/* Top-Centre Official Logo & Hotel Identity */}
          <div className="flex flex-col items-center text-center pb-10 mb-10 border-b border-[#C9A45C]/35 space-y-3">
            <img
              src={OFFICIAL_LOGO_SRC}
              alt="Modern City Hotel Official Logo"
              className="h-24 sm:h-28 w-auto object-contain"
            />
            <div className="space-y-1.5 pt-1">
              <h2 className="font-serif text-2xl text-white tracking-wide">
                {settings.hotelName}
              </h2>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#C9A45C]">
                {settings.tagline}
              </p>
              <p className="text-sm text-white/85">
                Bolga Road, Nobisco Junction, Tamale, Ghana
              </p>
              <p className="text-sm text-white/85 tabular-nums">
                <a
                  href={buildTelHref(settings.phonePrimary)}
                  className="hover:text-[#C9A45C] transition-colors duration-300"
                >
                  {settings.phonePrimary}
                </a>{' '}
                ·{' '}
                <a
                  href={buildTelHref(settings.phoneSecondary)}
                  className="hover:text-[#C9A45C] transition-colors duration-300"
                >
                  {settings.phoneSecondary}
                </a>{' '}
                ·{' '}
                <a
                  href={floatingWaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#25D366] transition-colors duration-300"
                >
                  WhatsApp
                </a>
              </p>
              <p className="text-sm text-white/85">
                <a
                  href={`mailto:${settings.infoEmail}`}
                  className="hover:text-[#C9A45C] transition-colors duration-300"
                >
                  {settings.infoEmail}
                </a>{' '}
                ·{' '}
                <a
                  href={`mailto:${settings.reservationsEmail}`}
                  className="hover:text-[#C9A45C] transition-colors duration-300"
                >
                  {settings.reservationsEmail}
                </a>
              </p>
            </div>
          </div>

          <StaggerGroup stagger={0.08} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
            {/* Section 1: About */}
            <StaggerItem className="space-y-3">
              <h3 className="font-serif text-base uppercase tracking-wider text-[#C9A45C]">
                Modern City Hotel
              </h3>
              <p className="text-sm text-white/80 leading-relaxed">
                Contemporary African hospitality in Tamale offering comfortable guest rooms, The
                Savannah Restaurant, poolside relaxation, and dedicated conference spaces.
              </p>
              {(settings.facebookUrl || settings.instagramUrl) && (
                <div className="pt-2 flex items-center gap-4 text-xs tracking-wider uppercase">
                  {settings.facebookUrl && (
                    <a
                      href={settings.facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-white hover:text-[#C9A45C] transition-colors duration-300"
                    >
                      Facebook
                    </a>
                  )}
                  {settings.instagramUrl && (
                    <a
                      href={settings.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-white hover:text-[#C9A45C] transition-colors duration-300"
                    >
                      Instagram
                    </a>
                  )}
                </div>
              )}
            </StaggerItem>

            {/* Section 2: Quick Links */}
            <StaggerItem>
              <h3 className="font-serif text-base uppercase tracking-wider text-[#C9A45C] mb-4">
                Quick Links
              </h3>
              <ul className="space-y-2 text-sm">
                {NAV_ITEMS.map((item) => (
                  <li key={item.path}>
                    <a
                      href={item.path}
                      onClick={(e) => {
                        e.preventDefault();
                        handleNav(item.path);
                      }}
                      className="inline-block text-white hover:text-[#C9A45C] hover:translate-x-0.5 transition-all duration-300"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </StaggerItem>

            {/* Section 3: Contact */}
            <StaggerItem>
              <h3 className="font-serif text-base uppercase tracking-wider text-[#C9A45C] mb-4">
                Contact
              </h3>
              <ul className="space-y-2 text-sm text-white">
                <li>
                  <a
                    href={buildTelHref(settings.phonePrimary)}
                    className="hover:text-[#C9A45C] transition-colors duration-300 tabular-nums"
                  >
                    {settings.phonePrimary}
                  </a>
                </li>
                <li>
                  <a
                    href={buildTelHref(settings.phoneSecondary)}
                    className="hover:text-[#C9A45C] transition-colors duration-300 tabular-nums"
                  >
                    {settings.phoneSecondary}
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${settings.infoEmail}`}
                    className="hover:text-[#C9A45C] transition-colors duration-300"
                  >
                    {settings.infoEmail}
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${settings.reservationsEmail}`}
                    className="hover:text-[#C9A45C] transition-colors duration-300"
                  >
                    {settings.reservationsEmail}
                  </a>
                </li>
                <li className="pt-1 text-white/80">{settings.address}</li>
                <li className="text-xs text-white/65">{settings.postalAddress}</li>
              </ul>
            </StaggerItem>

            {/* Section 4: Reservations */}
            <StaggerItem className="space-y-3">
              <h3 className="font-serif text-base uppercase tracking-wider text-[#C9A45C] mb-4">
                Reservations
              </h3>
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={onOpenBooking}
                  className="w-full py-2.5 px-4 bg-[#C9A45C] text-[#1A1A1A] text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:bg-[#A67C2E] active:scale-[0.985] transition-all duration-300 text-center"
                >
                  BOOK NOW
                </button>
                <a
                  href={buildTelHref(settings.phonePrimary)}
                  className="w-full py-2.5 px-4 bg-[#1A2E4A] text-white border border-[#A67C2E]/50 text-[11.5px] font-medium uppercase tracking-[0.14em] hover:border-[#C9A45C] hover:text-[#C9A45C] active:scale-[0.985] transition-all duration-300 text-center"
                >
                  CALL HOTEL
                </a>
                <a
                  href={floatingWaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 bg-[#25D366] text-white text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:opacity-90 active:scale-[0.985] transition-all duration-300 text-center"
                >
                  WHATSAPP ENQUIRY
                </a>
              </div>
            </StaggerItem>
          </StaggerGroup>

          <div className="mt-12 pt-6 border-t border-[#C9A45C]/30 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/75">
            <p>
              © {new Date().getFullYear()} {settings.hotelName}, Tamale, Ghana. All rights reserved.
            </p>
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/admin');
              }}
              className="text-white/75 hover:text-[#C9A45C] transition-colors duration-300"
            >
              Management Portal
            </a>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Button */}
      <a
        href={floatingWaHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Enquire via WhatsApp"
        className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#25D366] text-white shadow-md hover:opacity-95 hover:-translate-y-1 active:scale-95 transition-all duration-300"
      >
        <MessageCircle className="w-4 h-4 text-white" />
        <span className="hidden sm:inline text-xs font-semibold tracking-wide">WhatsApp</span>
      </a>
    </div>
  );
}
