import type { HotelContent, HotelSettings } from '../types/hotel';
import { ResilientImage } from '../components/ResilientImage';
import { HotelMap } from '../components/HotelMap';
import {
  HeroImageMotion,
  HeroReveal,
  ImageReveal,
  Reveal,
  StaggerGroup,
  StaggerItem,
} from '../components/MotionPrimitives';

interface AboutPageProps {
  content: HotelContent;
  settings: HotelSettings;
  googleMapsApiKey: string;
  onOpenBooking: () => void;
}

export function AboutPage({
  content,
  settings,
  googleMapsApiKey,
  onOpenBooking,
}: AboutPageProps) {
  return (
    <div>
      {/* Section 1: Page Hero */}
      <section className="relative py-20 sm:py-28 bg-[#1A1A1A] overflow-hidden">
        <HeroImageMotion className="absolute inset-0">
          <ResilientImage
            src="/src/assets/images/reception_lobby_1795039035636.jpg"
            alt="Inside Modern City Hotel lobby in Tamale"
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
              <h1 className="font-serif text-4xl sm:text-5xl text-white">
                ABOUT MODERN CITY HOTEL
              </h1>
            </HeroReveal>
            <HeroReveal delay={0.2} duration={0.7}>
              <p className="text-base text-white/90 leading-relaxed">{content.aboutHeroText}</p>
            </HeroReveal>
          </div>
        </div>
      </section>

      {/* Section 2: Our Story */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <Reveal className="lg:col-span-6 space-y-5 flex flex-col justify-center">
              <div className="space-y-2">
                <p className="text-xs uppercase tracking-[0.22em] text-[#A67C2E] font-semibold">
                  Our Story
                </p>
                <div className="w-10 h-[2px] bg-[#C9A45C]" />
              </div>
              <h2 className="font-serif text-3xl sm:text-[36px] text-[#1A1A1A]">
                Contemporary Hospitality in the Heart of Tamale.
              </h2>
              <p className="text-base text-[#555555] leading-relaxed">{content.aboutStory}</p>
            </Reveal>
            <ImageReveal className="lg:col-span-6 min-h-[320px] border border-[#E8C9A0]">
              <ResilientImage
                src="/src/assets/images/hero_hotel_exterior_clean_1795039250022.jpg"
                alt="Modern City Hotel courtyard and main entrance"
                className="w-full h-full object-cover transition-transform duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03]"
              />
            </ImageReveal>
          </div>
        </div>
      </section>

      {/* Section 3: Our Hospitality Philosophy */}
      <section className="py-16 sm:py-24 bg-[#F5E6C8] border-y border-[#A67C2E]/40">
        <Reveal className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-6">
          <div className="space-y-2 flex flex-col items-center">
            <p className="text-xs uppercase tracking-[0.22em] text-[#A67C2E] font-semibold">
              Our Hospitality Philosophy
            </p>
            <div className="w-10 h-[2px] bg-[#C9A45C]" />
          </div>
          <h2 className="font-serif text-3xl sm:text-[36px] text-[#1A1A1A]">
            {content.aboutPhilosophyHeading}
          </h2>
          <p className="text-base text-[#555555] leading-relaxed">
            {content.aboutPhilosophyBody}
          </p>
          <p className="text-xs uppercase tracking-[0.12em] text-[#1A1A1A] pt-4">
            Comfortable Accommodation · Welcoming Hospitality · Memorable Guest Experiences ·
            Quality Dining · Professional Service
          </p>
        </Reveal>
      </section>

      {/* Section 4: Our Hotel at a Glance */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-[#A67C2E] font-semibold">
                At a Glance
              </p>
              <div className="w-10 h-[2px] bg-[#C9A45C] mt-2" />
              <h2 className="font-serif text-3xl sm:text-[36px] text-[#1A1A1A] mt-3">
                Our Hotel at a Glance
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenBooking}
              className="px-6 py-3 bg-[#C9A45C] text-[#1A1A1A] text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:bg-[#A67C2E] active:scale-[0.985] transition-all duration-300 self-start sm:self-auto"
            >
              BOOK YOUR STAY
            </button>
          </Reveal>

          <StaggerGroup stagger={0.08} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { label: 'Location', value: 'Nobisco Junction, Bolga Road, Tamale' },
              { label: 'Accommodation', value: 'Six distinct room & suite categories' },
              {
                label: 'Conference Facilities',
                value: 'Nine dedicated conference & event halls',
              },
              { label: 'Dining', value: 'The Savannah Restaurant & Executive Bar' },
              { label: 'Leisure', value: 'Outdoor Swimming Pool and Fitness Centre' },
              {
                label: 'Reception',
                value: '24-hour front desk & concierge assistance',
              },
            ].map((item) => (
              <StaggerItem key={item.label}>
                <div className="border border-[#A67C2E]/40 p-6 bg-[#F5E6C8] h-full transition-all duration-[400ms] hover:-translate-y-0.5 hover:border-[#A67C2E]">
                  <p className="text-xs uppercase tracking-[0.14em] text-[#A67C2E] font-semibold">
                    {item.label}
                  </p>
                  <p className="font-serif text-lg text-[#1A1A1A] mt-2">{item.value}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </section>

      {/* Section 5: Our Location */}
      <section className="py-16 sm:py-24 bg-[#E8C9A0] border-t border-[#A67C2E]/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <Reveal className="max-w-2xl space-y-2">
            <p className="text-xs uppercase tracking-[0.22em] text-[#1A2E4A] font-semibold">
              Find Us
            </p>
            <div className="w-10 h-[2px] bg-[#C9A45C]" />
            <h2 className="font-serif text-3xl sm:text-[36px] text-[#1A1A1A] pt-1">Our Location</h2>
            <p className="text-sm text-[#1A1A1A]/85">{settings.address}</p>
          </Reveal>

          <Reveal delay={0.08}>
            <HotelMap
              apiKey={googleMapsApiKey}
              hotelName={settings.hotelName}
              address={settings.address}
              plusCode={settings.plusCode}
            />
          </Reveal>
        </div>
      </section>
    </div>
  );
}
