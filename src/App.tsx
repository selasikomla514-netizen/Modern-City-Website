import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import type { RoomCategoryId } from './types/hotel';
import { PUBLIC_HOTEL_DATA } from './data/hotelData';
import { Layout, type PagePath } from './components/Layout';
import { BookingModal } from './components/BookingModal';
import { EASE_EDITORIAL } from './components/MotionPrimitives';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { RoomsPage } from './pages/RoomsPage';
import { FacilitiesPage } from './pages/FacilitiesPage';
import { ConferencesPage } from './pages/ConferencesPage';
import { GalleryPage } from './pages/GalleryPage';
import { ContactPage } from './pages/ContactPage';
import { AdminPage } from './pages/AdminPage';

const VALID_PATHS: PagePath[] = [
  '/',
  '/about',
  '/rooms',
  '/facilities',
  '/conferences',
  '/gallery',
  '/contact',
  '/admin',
];

const PAGE_TITLES: Record<PagePath, string> = {
  '/': 'Modern City Hotel – Where Life Is Beautiful | Tamale, Ghana',
  '/about': 'About Us | Modern City Hotel – Tamale, Northern Region, Ghana',
  '/rooms': 'Rooms & Suites | Modern City Hotel – Accommodation in Tamale',
  '/facilities': 'Facilities & Savannah Restaurant | Modern City Hotel, Tamale',
  '/conferences': 'Conferences & Event Venues in Tamale | Modern City Hotel',
  '/gallery': 'Photo Gallery | Modern City Hotel, Tamale',
  '/contact': 'Contact & Directions (Bolga Road, Nobisco Junction) | Modern City Hotel',
  '/admin': 'Management Portal | Modern City Hotel',
};

function resolveCurrentPath(): PagePath {
  const path = window.location.pathname as PagePath;
  return VALID_PATHS.includes(path) ? path : '/';
}

export default function App() {
  const [currentPath, setCurrentPath] = useState<PagePath>(resolveCurrentPath);
  const hotelData = PUBLIC_HOTEL_DATA;
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingRoomId, setBookingRoomId] = useState<RoomCategoryId | null>(null);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(resolveCurrentPath());
    };
    const onQuotaExceeded = () => {
      setMapsQuotaExceeded(true);
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
    };
  }, []);

  useEffect(() => {
    document.title = PAGE_TITLES[currentPath] || PAGE_TITLES['/'];
  }, [currentPath]);

  const navigate = useCallback((path: PagePath) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setCurrentPath(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openBooking = useCallback((roomId?: RoomCategoryId) => {
    setBookingRoomId(roomId || null);
    setBookingOpen(true);
  }, []);

  const mapsApiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

  if (currentPath === '/admin') {
    return (
      <MotionConfig reducedMotion="user">
        <AdminPage
          onExitAdmin={() => navigate('/')}
          onHotelDataUpdated={() => {}}
        />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      {mapsQuotaExceeded && (
        <div className="bg-[#1A2E4A] border-b border-[#C9A45C] text-white px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-[#C9A45C] hover:text-[#F5E6C8]"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Layout
        currentPath={currentPath}
        settings={hotelData.settings}
        onNavigate={navigate}
        onOpenBooking={() => openBooking()}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPath}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.3, ease: EASE_EDITORIAL }}
          >
            {currentPath === '/' && (
              <HomePage
                rooms={hotelData.rooms}
                facilities={hotelData.facilities}
                gallery={hotelData.gallery}
                content={hotelData.content}
                settings={hotelData.settings}
                onNavigate={navigate}
                onOpenBooking={openBooking}
              />
            )}
            {currentPath === '/about' && (
              <AboutPage
                content={hotelData.content}
                settings={hotelData.settings}
                googleMapsApiKey={mapsApiKey}
                onOpenBooking={() => openBooking()}
              />
            )}
            {currentPath === '/rooms' && (
              <RoomsPage
                rooms={hotelData.rooms}
                settings={hotelData.settings}
                onOpenBooking={openBooking}
              />
            )}
            {currentPath === '/facilities' && (
              <FacilitiesPage
                facilities={hotelData.facilities}
                settings={hotelData.settings}
                onOpenBooking={() => openBooking()}
              />
            )}
            {currentPath === '/conferences' && (
              <ConferencesPage
                halls={hotelData.conferenceHalls}
                content={hotelData.content}
                settings={hotelData.settings}
              />
            )}
            {currentPath === '/gallery' && <GalleryPage gallery={hotelData.gallery} />}
            {currentPath === '/contact' && (
              <ContactPage settings={hotelData.settings} googleMapsApiKey={mapsApiKey} />
            )}
          </motion.div>
        </AnimatePresence>
      </Layout>

      <BookingModal
        isOpen={bookingOpen}
        initialRoomId={bookingRoomId}
        rooms={hotelData.rooms}
        settings={hotelData.settings}
        onClose={() => setBookingOpen(false)}
      />
    </MotionConfig>
  );
}
