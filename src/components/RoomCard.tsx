import { MessageCircle } from 'lucide-react';
import type { RoomCategory, RoomCategoryId } from '../types/hotel';
import { ResilientImage } from './ResilientImage';
import { buildWhatsAppUrl, createRoomEnquiryMessage } from '../lib/whatsapp';

interface RoomCardProps {
  room: RoomCategory;
  whatsappNumber: string;
  onBookNow: (roomId: RoomCategoryId) => void;
  showWhatsAppButton?: boolean;
}

export function RoomCard({
  room,
  whatsappNumber,
  onBookNow,
  showWhatsAppButton = true,
}: RoomCardProps) {
  const waHref = buildWhatsAppUrl(
    whatsappNumber,
    createRoomEnquiryMessage({ roomName: room.name })
  );

  return (
    <article className="bg-white border border-[#A67C2E]/40 flex flex-col h-full group transition-all duration-[450ms] hover:-translate-y-1 hover:border-[#A67C2E] hover:shadow-[0_12px_28px_-16px_rgba(26,26,26,0.16)]">
      <div className="aspect-[4/3] overflow-hidden bg-[#F5E6C8]">
        <ResilientImage
          src={room.imageUrl}
          alt={`${room.name} at Modern City Hotel, Tamale`}
          className="w-full h-full object-cover transition-transform duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
        />
      </div>

      <div className="p-6 flex flex-col flex-1 justify-between gap-5">
        <div className="space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-serif text-[21px] text-[#1A1A1A] leading-snug">{room.name}</h3>
            <p className="text-sm font-bold text-[#C9A45C] tabular-nums whitespace-nowrap shrink-0">
              GH₵{room.startingPrice.toLocaleString()}{' '}
              <span className="text-[11px] font-normal tracking-wider text-[#555555]">/ NIGHT</span>
            </p>
          </div>

          <p className="text-sm text-[#555555] leading-relaxed">{room.description}</p>

          {room.amenities.length > 0 && (
            <p className="text-xs text-[#555555] pt-2 border-t border-[#E8C9A0]">
              {room.amenities.slice(0, 3).join(' · ')}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => onBookNow(room.id)}
            className="flex-1 min-w-[120px] px-4 py-2.5 bg-[#C9A45C] text-[#1A1A1A] text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:bg-[#A67C2E] active:scale-[0.985] transition-all duration-300 whitespace-nowrap"
          >
            BOOK NOW
          </button>
          {showWhatsAppButton && (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#25D366] text-white text-[11.5px] font-semibold uppercase tracking-[0.12em] hover:opacity-90 active:scale-[0.985] transition-all duration-300 whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5 text-white" />
              WHATSAPP
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
