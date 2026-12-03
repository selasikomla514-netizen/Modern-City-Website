import type { RoomCategory, RoomCategoryId, HotelSettings } from '../types/hotel';
import { RoomCard } from '../components/RoomCard';
import { ResilientImage } from '../components/ResilientImage';
import {
  HeroImageMotion,
  HeroReveal,
  Reveal,
  StaggerGroup,
  StaggerItem,
} from '../components/MotionPrimitives';

interface RoomsPageProps {
  rooms: RoomCategory[];
  settings: HotelSettings;
  onOpenBooking: (roomId: RoomCategoryId) => void;
}

export function RoomsPage({ rooms, settings, onOpenBooking }: RoomsPageProps) {
  return (
    <div>
      {/* Page Hero */}
      <section className="relative py-20 sm:py-24 bg-[#1A1A1A] overflow-hidden">
        <HeroImageMotion className="absolute inset-0">
          <ResilientImage
            src="/src/assets/images/room_king_1795039039987.jpg"
            alt="Luxury guest accommodation at Modern City Hotel, Tamale"
            loading="eager"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-[#1A1A1A]/70" />
        </HeroImageMotion>
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-4">
            <HeroReveal delay={0.04} duration={0.55}>
              <p className="text-xs uppercase tracking-[0.22em] text-[#C9A45C] font-semibold">
                Modern City Hotel · Tamale
              </p>
            </HeroReveal>
            <HeroReveal delay={0.12} duration={0.7}>
              <h1 className="font-serif text-4xl sm:text-5xl text-white">ROOMS & SUITES</h1>
            </HeroReveal>
            <HeroReveal delay={0.2} duration={0.7}>
              <p className="text-base text-white/90 leading-relaxed">
                Find the right accommodation for your stay. Explore our selection of comfortable rooms
                and suites, each offering a welcoming place to relax in Tamale.
              </p>
            </HeroReveal>
          </div>
        </div>
      </section>

      {/* Six Categories */}
      <section className="py-16 sm:py-24 bg-[#F5E6C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <StaggerGroup stagger={0.09} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {rooms.map((room) => (
              <StaggerItem key={room.id}>
                <RoomCard
                  room={room}
                  whatsappNumber={settings.whatsappNumber}
                  onBookNow={(id) => onOpenBooking(id)}
                  showWhatsAppButton={true}
                />
              </StaggerItem>
            ))}
          </StaggerGroup>

          <Reveal delay={0.1} className="mt-12 bg-white border border-[#A67C2E]/40 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-serif text-xl text-[#1A1A1A]">
                Direct Reservations Assistance
              </h2>
              <p className="text-sm text-[#555555]">
                Rates shown are starting nightly rates in Ghana Cedis (GH₵). Check-in:{' '}
                {settings.checkInTime} · Check-out: {settings.checkOutTime}.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenBooking(rooms[0]?.id || 'single')}
              className="px-6 py-3 bg-[#C9A45C] text-[#1A1A1A] text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:bg-[#A67C2E] active:scale-[0.985] transition-all duration-300 whitespace-nowrap shrink-0"
            >
              BOOK NOW
            </button>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
