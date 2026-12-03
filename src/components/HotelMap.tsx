import { useEffect, useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useAdvancedMarkerRef,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { MapPin, Navigation } from 'lucide-react';

interface HotelMapProps {
  apiKey: string;
  hotelName: string;
  address: string;
  plusCode: string;
}

interface LatLngLiteral {
  lat: number;
  lng: number;
}

interface ResolvedLocation {
  lat: number;
  lng: number;
  formattedAddress: string;
}

const DEFAULT_HOTEL_POSITION: LatLngLiteral = { lat: 9.4008, lng: -0.8393 };

function HotelMarkerAndResolver({
  hotelName,
  address,
  plusCode,
  onLocationResolved,
}: {
  hotelName: string;
  address: string;
  plusCode: string;
  onLocationResolved: (loc: ResolvedLocation) => void;
}) {
  const placesLib = useMapsLibrary('places');
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(true);
  const [position, setPosition] = useState<LatLngLiteral>(DEFAULT_HOTEL_POSITION);

  useEffect(() => {
    let active = true;

    async function resolveViaPlaces() {
      if (!placesLib?.Place) return;
      try {
        const { places } = await placesLib.Place.searchByText({
          textQuery: `${hotelName}, ${plusCode}, Tamale, Ghana`,
          fields: ['location', 'formattedAddress', 'displayName'],
          maxResultCount: 1,
        });
        if (active && places?.[0]?.location) {
          const loc = {
            lat: places[0].location.lat(),
            lng: places[0].location.lng(),
            formattedAddress: places[0].formattedAddress || address,
          };
          setPosition({ lat: loc.lat, lng: loc.lng });
          onLocationResolved(loc);
        }
      } catch {
        // Places API may not be enabled on key; retain default Tamale marker
      }
    }

    void resolveViaPlaces();
    return () => {
      active = false;
    };
  }, [placesLib, hotelName, address, plusCode, onLocationResolved]);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={position}
        title={hotelName}
        onClick={() => setInfoOpen((prev) => !prev)}
      >
        <Pin background="#1A2E4A" borderColor="#C9A45C" glyphColor="#C9A45C" scale={1.15} />
      </AdvancedMarker>
      {infoOpen && marker && (
        <InfoWindow anchor={marker} onCloseClick={() => setInfoOpen(false)} maxWidth={260}>
          <div className="p-1 text-[#1A1A1A]">
            <p className="font-serif font-semibold text-sm">{hotelName}</p>
            <p className="text-xs text-[#555555] mt-1">{address}</p>
            <p className="text-xs text-[#555555] mt-0.5">Plus Code: {plusCode}</p>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export function HotelMap({ apiKey, hotelName, address, plusCode }: HotelMapProps) {
  const [resolved, setResolved] = useState<ResolvedLocation | null>(null);
  const [mapCenter, setMapCenter] = useState<LatLngLiteral>(DEFAULT_HOTEL_POSITION);

  const directionsHref = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${hotelName}, ${plusCode}, ${address}`
  )}`;

  const mapsOpenHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${plusCode}, Tamale, Ghana`
  )}`;

  return (
    <div className="border border-[#A67C2E]/40 bg-white overflow-hidden">
      <div className="h-[380px] md:h-[440px] w-full relative bg-[#F5E6C8]">
        {apiKey ? (
          <APIProvider apiKey={apiKey} language="en" region="GH" libraries={['marker', 'places']}>
            <GoogleMap
              mapId="DEMO_MAP_ID"
              defaultCenter={mapCenter}
              center={mapCenter}
              defaultZoom={15}
              gestureHandling="cooperative"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
            >
              <HotelMarkerAndResolver
                hotelName={hotelName}
                address={address}
                plusCode={plusCode}
                onLocationResolved={(loc) => {
                  setResolved(loc);
                  setMapCenter({ lat: loc.lat, lng: loc.lng });
                }}
              />
            </GoogleMap>
          </APIProvider>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-[#1A2E4A] text-[#C9A45C] flex items-center justify-center mb-4">
              <MapPin className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-xl text-[#1A1A1A] mb-2">{hotelName}</h3>
            <p className="text-sm text-[#555555] max-w-md mb-1">{address}</p>
            <p className="text-xs font-mono text-[#555555] mb-5">Plus Code: {plusCode}</p>
            <a
              href={mapsOpenHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1A2E4A] text-white text-xs font-medium tracking-wide uppercase hover:bg-[#1A1A1A] transition-colors"
            >
              <Navigation className="w-3.5 h-3.5 text-[#C9A45C]" />
              Open in Google Maps
            </a>
          </div>
        )}
      </div>

      <div className="px-6 py-4 bg-[#F5E6C8] border-t border-[#A67C2E]/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#1A1A1A]">{address}</p>
          <p className="text-xs text-[#555555] mt-0.5">
            Plus Code: <span className="font-mono">{plusCode}</span>
            {resolved?.formattedAddress ? ` · ${resolved.formattedAddress}` : ''}
          </p>
        </div>
        <a
          href={directionsHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#C9A45C] text-[#1A1A1A] text-xs font-semibold tracking-wider uppercase hover:bg-[#A67C2E] transition-colors whitespace-nowrap shrink-0"
        >
          <Navigation className="w-3.5 h-3.5" />
          GET DIRECTIONS
        </a>
      </div>
    </div>
  );
}
