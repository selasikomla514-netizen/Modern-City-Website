import {
  BedDouble,
  HeartHandshake,
  Utensils,
  Briefcase,
  Phone,
  MessageCircle,
  ArrowRight,
  Wifi,
  Car,
  Clock,
  Waves,
  Dumbbell,
  Wine,
} from 'lucide-react';
import type {
  RoomCategory,
  RoomCategoryId,
  FacilityItem,
  GalleryItem,
  HotelContent,
  HotelSettings,
} from '../types/hotel';
import type { PagePath } from '../components/Layout';
import { ResilientImage } from '../components/ResilientImage';
import { RoomCard } from '../components/RoomCard';
import {
  HeroImageMotion,
  HeroReveal,
  ImageReveal,
  Reveal,
  StaggerGroup,
  StaggerItem,
} from '../components/MotionPrimitives';
import {
  buildTelHref,
  buildWhatsAppUrl,
  createConferenceEnquiryMessage,
  createDiningEnquiryMessage,
} from '../lib/whatsapp';

interface HomePageProps {
  rooms: RoomCategory[];
  facilities: FacilityItem[];
  gallery: GalleryItem[];
  content: HotelContent;
  settings: HotelSettings;
  onNavigate: (path: PagePath) => void;
  onOpenBooking: (roomId?: RoomCategoryId) => void;
}

const FACILITY_ICONS: Record<string, typeof Waves> = {
  'swimming-pool': Waves,
  'fitness-centre': Dumbbell,
  'savannah-restaurant': Utensils,
  'executive-bar': Wine,
  'conference-facilities': Briefcase,
  'complimentary-wifi': Wifi,
  'free-parking': Car,
  'reception-24h': Clock,
};

export function HomePage({
  rooms,
  facilities,
  gallery,
  content,
  settings,
  onNavigate,
  onOpenBooking,
}: HomePageProps) {
  const galleryPreview = gallery.slice(0, 6);

  const diningWaHref = buildWhatsAppUrl(
    settings.whatsappNumber,
    createDiningEnquiryMessage()
  );
  const conferenceWaHref = buildWhatsAppUrl(
    settings.whatsappNumber,
    createConferenceEnquiryMessage()
  );

  return (
    <div>
      {/* Section 1: Hero */}
      <section className="relative min-h-[78vh] lg:min-h-[84vh] flex items-center bg-[#1A1A1A] overflow-hidden">
        <HeroImageMotion className="absolute inset-0">
          <ResilientImage
            src="/src/assets/images/hero_hotel_exterior_clean_1795039250022.jpg"
            alt="Modern City Hotel exterior and entrance courtyard in Tamale, Ghana"
            loading="eager"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-[#1A1A1A]/65" />
        </HeroImageMotion>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 w-full">
          <div className="max-w-3xl space-y-6">
            <HeroReveal delay={0.04} duration={0.55}>
              <p className="text-xs sm:text-sm uppercase tracking-[0.22em] text-[#C9A45C] font-medium">
                {content.heroIntro}
              </p>
            </HeroReveal>
            <HeroReveal delay={0.12} duration={0.72}>
              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[58px] text-white font-normal leading-[1.08] text-balance">
                {content.heroHeadline}
              </h1>
            </HeroReveal>
            <HeroReveal delay={0.2} duration={0.72}>
              <p className="font-serif text-xl sm:text-2xl text-white/95 text-balance">
                {content.heroSubheadline}
              </p>
            </HeroReveal>
            <HeroReveal delay={0.28} duration={0.72}>
              <p className="text-sm sm:text-base text-white/90 max-w-2xl leading-relaxed">
                {content.heroDescription}
              </p>
            </HeroReveal>
            <HeroReveal delay={0.36} duration={0.65}>
              <div className="flex flex-wrap items-center gap-4 pt-3">
                <button
                  type="button"
                  onClick={() => onOpenBooking()}
                  className="px-7 py-3.5 bg-[#C9A45C] text-[#1A1A1A] text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:bg-[#A67C2E] active:scale-[0.985] transition-all duration-300 whitespace-nowrap"
                >
                  BOOK YOUR STAY
                </button>
                <a
                  href="#welcome-modern-city"
                  className="px-7 py-3.5 bg-[#1A2E4A] border border-[#C9A45C]/60 text-white text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:bg-[#1A1A1A] active:scale-[0.985] transition-all duration-300 whitespace-nowrap"
                >
                  EXPLORE OUR HOTEL
                </a>
              </div>
            </HeroReveal>
          </div>
        </div>
      </section>

      {/* Section 2: Welcome to Modern City Hotel */}
      <section id="welcome-modern-city" className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <Reveal className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="space-y-2">
                <p className="text-xs uppercase tracking-[0.22em] text-[#A67C2E] font-semibold">
                  Welcome to Modern City Hotel
                </p>
                <div className="w-10 h-[2px] bg-[#C9A45C]" />
              </div>
              <h2 className="font-serif text-3xl sm:text-[36px] text-[#1A1A1A] leading-[1.18] text-balance">
                {content.welcomeHeading}
              </h2>
              <p className="text-base text-[#555555] leading-relaxed">{content.welcomeBody}</p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('/about')}
                  className="group inline-flex items-center gap-2 px-6 py-3 bg-[#1A2E4A] text-white text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:bg-[#1A1A1A] active:scale-[0.985] transition-all duration-300"
                >
                  DISCOVER OUR STORY
                  <ArrowRight className="w-4 h-4 text-[#C9A45C] transition-transform duration-300 group-hover:translate-x-1" />
                </button>
              </div>
            </Reveal>

            <ImageReveal className="lg:col-span-6 min-h-[320px] lg:min-h-[420px] border border-[#E8C9A0]">
              <ResilientImage
                src="/src/assets/images/reception_lobby_1795039035636.jpg"
                alt="Warm contemporary reception and lobby lounge at Modern City Hotel, Tamale"
                className="w-full h-full object-cover transition-transform duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03]"
              />
            </ImageReveal>
          </div>
        </div>
      </section>

      {/* Section 3: Rooms & Suites */}
      <section className="py-16 sm:py-24 bg-[#F5E6C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="max-w-2xl mb-12 space-y-3">
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-[0.22em] text-[#A67C2E] font-semibold">
                Rooms & Suites
              </p>
              <div className="w-10 h-[2px] bg-[#C9A45C]" />
            </div>
            <h2 className="font-serif text-3xl sm:text-[36px] text-[#1A1A1A] leading-[1.18] text-balance">
              ACCOMMODATION DESIGNED AROUND YOUR COMFORT.
            </h2>
            <p className="text-base text-[#555555] leading-relaxed">
              From comfortable individual stays to spacious luxury suites, discover accommodation
              designed to make every visit memorable.
            </p>
          </Reveal>

          <StaggerGroup stagger={0.09} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {rooms.map((room) => (
              <StaggerItem key={room.id}>
                <RoomCard
                  room={room}
                  whatsappNumber={settings.whatsappNumber}
                  onBookNow={(roomId) => onOpenBooking(roomId)}
                />
              </StaggerItem>
            ))}
          </StaggerGroup>

          <Reveal delay={0.12} className="mt-12 text-center">
            <button
              type="button"
              onClick={() => onNavigate('/rooms')}
              className="group inline-flex items-center gap-2 px-7 py-3.5 bg-[#1A2E4A] text-white text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:bg-[#1A1A1A] active:scale-[0.985] transition-all duration-300"
            >
              VIEW ROOMS & SUITES
              <ArrowRight className="w-4 h-4 text-[#C9A45C] transition-transform duration-300 group-hover:translate-x-1" />
            </button>
          </Reveal>
        </div>
      </section>

      {/* Section 4: Hotel Highlights */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl space-y-3">
              <div className="space-y-2">
                <p className="text-xs uppercase tracking-[0.22em] text-[#A67C2E] font-semibold">
                  Hotel Highlights
                </p>
                <div className="w-10 h-[2px] bg-[#C9A45C]" />
              </div>
              <h2 className="font-serif text-3xl sm:text-[36px] text-[#1A1A1A] leading-[1.18] text-balance">
                EVERYTHING YOU NEED FOR A MEMORABLE STAY.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/facilities')}
              className="group inline-flex items-center gap-2 px-5 py-2.5 bg-[#1A2E4A] text-white text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:bg-[#1A1A1A] transition-colors duration-300 whitespace-nowrap shrink-0"
            >
              EXPLORE FACILITIES
              <ArrowRight className="w-4 h-4 text-[#C9A45C] transition-transform duration-300 group-hover:translate-x-1" />
            </button>
          </Reveal>

          <StaggerGroup stagger={0.08} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {facilities.slice(0, 8).map((facility) => {
              const Icon = FACILITY_ICONS[facility.id] || Briefcase;
              return (
                <StaggerItem key={facility.id}>
                  <div className="border border-[#E8C9A0] bg-white flex flex-col h-full group transition-all duration-[450ms] hover:-translate-y-1 hover:border-[#A67C2E] hover:shadow-[0_12px_28px_-14px_rgba(26,26,26,0.14)]">
                    <div className="aspect-[4/3] overflow-hidden bg-[#F5E6C8]">
                      <ResilientImage
                        src={facility.imageUrl}
                        alt={facility.name}
                        className="w-full h-full object-cover transition-transform duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
                      />
                    </div>
                    <div className="p-5 space-y-2">
                      <div className="flex items-center gap-2 text-[#1A1A1A]">
                        <Icon className="w-4 h-4 text-[#C9A45C] shrink-0 transition-transform duration-300 group-hover:scale-110" />
                        <h3 className="font-serif text-lg text-[#1A1A1A]">{facility.name}</h3>
                      </div>
                      <p className="text-xs text-[#555555] leading-relaxed">
                        {facility.description}
                      </p>
                    </div>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerGroup>
        </div>
      </section>

      {/* Section 5: The Savannah Restaurant */}
      <section className="py-16 sm:py-24 bg-[#E8C9A0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <ImageReveal className="lg:col-span-6 min-h-[320px] lg:min-h-[420px] border border-[#A67C2E]/60">
              <ResilientImage
                src="/src/assets/images/facility_savannah_restaurant_1795039040602.jpg"
                alt="The Savannah Restaurant dining experience at Modern City Hotel"
                className="w-full h-full object-cover transition-transform duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03]"
              />
            </ImageReveal>

            <Reveal className="lg:col-span-6 flex flex-col justify-center space-y-5">
              <div className="space-y-2">
                <p className="text-xs uppercase tracking-[0.22em] text-[#1A2E4A] font-semibold">
                  {content.restaurantSubheading}
                </p>
                <div className="w-10 h-[2px] bg-[#C9A45C]" />
              </div>
              <h2 className="font-serif text-3xl sm:text-[36px] text-[#1A1A1A] leading-[1.18] text-balance">
                {content.restaurantHeading}
              </h2>
              <p className="text-base text-[#1A1A1A]/85 leading-relaxed">
                {content.restaurantDescription}
              </p>
              <p className="text-xs uppercase tracking-[0.12em] text-[#1A1A1A] pt-2 border-t border-[#A67C2E]/45">
                Ghanaian Cuisine · International Cuisine · Breakfast · Food & Beverage Experiences
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('/facilities')}
                  className="px-6 py-3 bg-[#1A2E4A] text-white text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:bg-[#1A1A1A] active:scale-[0.985] transition-all duration-300"
                >
                  EXPLORE DINING
                </button>
                <a
                  href={diningWaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#25D366] text-white text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:opacity-90 active:scale-[0.985] transition-all duration-300"
                >
                  <MessageCircle className="w-4 h-4 text-white" />
                  MAKE AN ENQUIRY VIA WHATSAPP
                </a>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Section 6: Conferences & Events */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <Reveal className="lg:col-span-6 flex flex-col justify-center space-y-5 order-2 lg:order-1">
              <div className="space-y-2">
                <p className="text-xs uppercase tracking-[0.22em] text-[#A67C2E] font-semibold">
                  Conferences & Events
                </p>
                <div className="w-10 h-[2px] bg-[#C9A45C]" />
              </div>
              <h2 className="font-serif text-3xl sm:text-[36px] text-[#1A1A1A] leading-[1.18] text-balance">
                THE PERFECT SPACE FOR MEETINGS, CELEBRATIONS AND SPECIAL MOMENTS.
              </h2>
              <p className="text-base text-[#555555] leading-relaxed">
                From corporate meetings and professional conferences to weddings and social
                celebrations, Modern City Hotel provides dedicated spaces and hospitality services
                for memorable occasions—featuring nine versatile conference halls across the
                property for corporate and social gatherings.
              </p>
              <p className="text-xs uppercase tracking-[0.12em] text-[#1A1A1A] pt-2 border-t border-[#E8C9A0]">
                Corporate Conferences · Business Meetings · Weddings · Social Gatherings · Special
                Events
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('/conferences')}
                  className="px-6 py-3 bg-[#1A2E4A] text-white text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:bg-[#1A1A1A] active:scale-[0.985] transition-all duration-300"
                >
                  EXPLORE CONFERENCES & EVENTS
                </button>
                <a
                  href={conferenceWaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#25D366] text-white text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:opacity-90 active:scale-[0.985] transition-all duration-300"
                >
                  <MessageCircle className="w-4 h-4 text-white" />
                  ENQUIRE VIA WHATSAPP
                </a>
              </div>
            </Reveal>

            <ImageReveal className="lg:col-span-6 min-h-[320px] lg:min-h-[420px] order-1 lg:order-2 border border-[#E8C9A0]">
              <ResilientImage
                src="/src/assets/images/facility_conference_hall_1795039041759.jpg"
                alt="Modern City Hotel conference hall prepared for corporate meetings and events"
                className="w-full h-full object-cover transition-transform duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03]"
              />
            </ImageReveal>
          </div>
        </div>
      </section>

      {/* Section 7: Why Choose Modern City Hotel? */}
      <section className="py-16 sm:py-20 bg-[#F5E6C8] border-y border-[#A67C2E]/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="max-w-2xl mb-12 space-y-2">
            <p className="text-xs uppercase tracking-[0.22em] text-[#A67C2E] font-semibold">
              Our Promise
            </p>
            <div className="w-10 h-[2px] bg-[#C9A45C]" />
            <h2 className="font-serif text-3xl sm:text-[36px] text-[#1A1A1A] pt-1">
              Why Choose Modern City Hotel?
            </h2>
          </Reveal>

          <StaggerGroup stagger={0.09} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <StaggerItem className="space-y-3 group">
              <BedDouble
                className="w-6 h-6 text-[#A67C2E] transition-transform duration-300 group-hover:-translate-y-0.5"
                strokeWidth={1.6}
              />
              <h3 className="font-serif text-xl text-[#1A1A1A]">Comfortable Accommodation</h3>
              <p className="text-sm text-[#555555] leading-relaxed">
                Discover accommodation options designed for relaxation and convenience.
              </p>
            </StaggerItem>
            <StaggerItem className="space-y-3 group">
              <HeartHandshake
                className="w-6 h-6 text-[#A67C2E] transition-transform duration-300 group-hover:-translate-y-0.5"
                strokeWidth={1.6}
              />
              <h3 className="font-serif text-xl text-[#1A1A1A]">Exceptional Hospitality</h3>
              <p className="text-sm text-[#555555] leading-relaxed">
                Experience welcoming service and Ghanaian hospitality.
              </p>
            </StaggerItem>
            <StaggerItem className="space-y-3 group">
              <Utensils
                className="w-6 h-6 text-[#A67C2E] transition-transform duration-300 group-hover:-translate-y-0.5"
                strokeWidth={1.6}
              />
              <h3 className="font-serif text-xl text-[#1A1A1A]">Dining & Relaxation</h3>
              <p className="text-sm text-[#555555] leading-relaxed">
                Enjoy restaurant dining, leisure facilities and comfortable surroundings.
              </p>
            </StaggerItem>
            <StaggerItem className="space-y-3 group">
              <Briefcase
                className="w-6 h-6 text-[#A67C2E] transition-transform duration-300 group-hover:-translate-y-0.5"
                strokeWidth={1.6}
              />
              <h3 className="font-serif text-xl text-[#1A1A1A]">Business & Events</h3>
              <p className="text-sm text-[#555555] leading-relaxed">
                Access dedicated spaces for meetings, conferences and special occasions.
              </p>
            </StaggerItem>
          </StaggerGroup>
        </div>
      </section>

      {/* Section 8: Gallery Preview */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-[0.22em] text-[#A67C2E] font-semibold">
                Gallery
              </p>
              <div className="w-10 h-[2px] bg-[#C9A45C]" />
              <h2 className="font-serif text-3xl sm:text-[36px] text-[#1A1A1A] pt-1">
                A CLOSER LOOK AT MODERN CITY HOTEL.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/gallery')}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#1A2E4A] text-white text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:bg-[#1A1A1A] active:scale-[0.985] transition-all duration-300 self-start sm:self-auto"
            >
              VIEW OUR GALLERY
            </button>
          </Reveal>

          <StaggerGroup stagger={0.08} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {galleryPreview.map((item) => (
              <StaggerItem key={item.id}>
                <button
                  type="button"
                  onClick={() => onNavigate('/gallery')}
                  className="w-full group text-left border border-[#E8C9A0] bg-white overflow-hidden transition-all duration-[450ms] hover:-translate-y-1 hover:border-[#A67C2E] hover:shadow-[0_12px_28px_-14px_rgba(26,26,26,0.14)]"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#F5E6C8]">
                    <ResilientImage
                      src={item.imageUrl}
                      alt={item.alt}
                      className="w-full h-full object-cover transition-transform duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
                    />
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between text-xs">
                    <span className="font-medium text-[#1A1A1A]">{item.title}</span>
                    <span className="text-[#555555]">{item.category}</span>
                  </div>
                </button>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </section>

      {/* Section 9: Final Booking CTA */}
      <section className="relative py-20 sm:py-28 bg-[#1A1A1A] overflow-hidden">
        <ImageReveal className="absolute inset-0">
          <ResilientImage
            src="/src/assets/images/facility_swimming_pool_1795039039470.jpg"
            alt="Modern City Hotel outdoor pool deck at sunset"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-[#1A1A1A]/75" />
        </ImageReveal>

        <Reveal className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-6">
          <h2 className="font-serif text-3xl sm:text-5xl text-white text-balance">
            YOUR NEXT STAY STARTS HERE.
          </h2>
          <p className="text-base text-white/90 max-w-xl mx-auto leading-relaxed">
            Experience the comfort, hospitality and memorable moments that make Modern City Hotel
            special.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => onOpenBooking()}
              className="px-7 py-3.5 bg-[#C9A45C] text-[#1A1A1A] text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:bg-[#A67C2E] active:scale-[0.985] transition-all duration-300"
            >
              BOOK YOUR STAY
            </button>
            <a
              href={buildTelHref(settings.phonePrimary)}
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#1A2E4A] border border-[#C9A45C]/60 text-white text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:bg-[#1A1A1A] active:scale-[0.985] transition-all duration-300"
            >
              <Phone className="w-4 h-4 text-[#C9A45C]" />
              CALL HOTEL
            </a>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
