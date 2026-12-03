import { MessageCircle } from 'lucide-react';
import type { FacilityItem, HotelSettings } from '../types/hotel';
import { ResilientImage } from '../components/ResilientImage';
import {
  HeroImageMotion,
  HeroReveal,
  Reveal,
  StaggerGroup,
  StaggerItem,
} from '../components/MotionPrimitives';
import { buildWhatsAppUrl, createDiningEnquiryMessage } from '../lib/whatsapp';

interface FacilitiesPageProps {
  facilities: FacilityItem[];
  settings: HotelSettings;
  onOpenBooking: () => void;
}

export function FacilitiesPage({
  facilities,
  settings,
  onOpenBooking,
}: FacilitiesPageProps) {
  return (
    <div>
      {/* Hero */}
      <section className="relative py-20 sm:py-24 bg-[#1A1A1A] overflow-hidden">
        <HeroImageMotion className="absolute inset-0">
          <ResilientImage
            src="/src/assets/images/facility_swimming_pool_1795039039470.jpg"
            alt="Outdoor swimming pool at Modern City Hotel"
            loading="eager"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-[#1A1A1A]/70" />
        </HeroImageMotion>
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-4">
            <HeroReveal delay={0.04} duration={0.55}>
              <p className="text-xs uppercase tracking-[0.22em] text-[#C9A45C] font-semibold">
                Comfort & Services
              </p>
            </HeroReveal>
            <HeroReveal delay={0.12} duration={0.7}>
              <h1 className="font-serif text-4xl sm:text-5xl text-white">HOTEL FACILITIES</h1>
            </HeroReveal>
            <HeroReveal delay={0.2} duration={0.7}>
              <p className="text-base text-white/90 leading-relaxed">
                From poolside relaxation and fitness to dining at The Savannah Restaurant and
                round-the-clock reception, discover facilities shaped around a restful stay.
              </p>
            </HeroReveal>
          </div>
        </div>
      </section>

      {/* Operational Facilities Grid */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <StaggerGroup stagger={0.08} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {facilities.map((facility) => {
              const waMessage =
                facility.id === 'savannah-restaurant'
                  ? createDiningEnquiryMessage()
                  : `Hello Modern City Hotel, I would like to enquire about ${facility.name}.`;

              return (
                <StaggerItem key={facility.id}>
                  <article
                    id={facility.id}
                    className="border border-[#E8C9A0] bg-white flex flex-col h-full group transition-all duration-[450ms] hover:-translate-y-1 hover:border-[#A67C2E] hover:shadow-[0_12px_28px_-14px_rgba(26,26,26,0.14)]"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-[#F5E6C8]">
                      <ResilientImage
                        src={facility.imageUrl}
                        alt={facility.name}
                        className="w-full h-full object-cover transition-transform duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
                      />
                    </div>
                    <div className="p-6 flex flex-col flex-1 justify-between gap-4">
                      <div className="space-y-2">
                        <h2 className="font-serif text-2xl text-[#1A1A1A]">{facility.name}</h2>
                        <p className="text-sm text-[#555555] leading-relaxed">
                          {facility.description}
                        </p>
                      </div>
                      <div className="pt-2">
                        <a
                          href={buildWhatsAppUrl(settings.whatsappNumber, waMessage)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#25D366] text-white text-[11px] font-semibold uppercase tracking-[0.12em] hover:opacity-90 active:scale-[0.985] transition-all duration-300"
                        >
                          <MessageCircle className="w-4 h-4 text-white" />
                          ENQUIRE VIA WHATSAPP
                        </a>
                      </div>
                    </div>
                  </article>
                </StaggerItem>
              );
            })}
          </StaggerGroup>

          <Reveal delay={0.1} className="mt-14 bg-[#F5E6C8] border border-[#A67C2E]/40 p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-serif text-2xl text-[#1A1A1A]">
                Plan Your Visit to Modern City Hotel
              </h2>
              <p className="text-sm text-[#555555]">
                Reserve your guest room online or speak with our team for dining and leisure
                arrangements.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenBooking}
              className="px-6 py-3 bg-[#C9A45C] text-[#1A1A1A] text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:bg-[#A67C2E] active:scale-[0.985] transition-all duration-300 whitespace-nowrap shrink-0"
            >
              BOOK YOUR STAY
            </button>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
