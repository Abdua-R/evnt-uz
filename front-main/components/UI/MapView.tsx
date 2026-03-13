import React, { useEffect, useRef, useState } from 'react';
import { MapPin, ExternalLink, Navigation, ChevronDown } from 'lucide-react';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

interface MapViewProps {
  address: string;
  latitude: number | null | undefined;
  longitude: number | null | undefined;
}

export const MapView: React.FC<MapViewProps> = ({
  address,
  latitude,
  longitude,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  // Load Google Maps script
  useEffect(() => {
    if (window.google?.maps) {
      setIsMapLoaded(true);
      return;
    }

    if (!GOOGLE_MAPS_API_KEY || GOOGLE_MAPS_API_KEY === 'YOUR_GOOGLE_MAPS_API_KEY') {
      return;
    }

    // Check if script already exists
    const existingScript = document.querySelector(`script[src*="maps.googleapis.com"]`);
    if (existingScript) {
      const checkLoaded = setInterval(() => {
        if (window.google?.maps) {
          setIsMapLoaded(true);
          clearInterval(checkLoaded);
        }
      }, 100);
      return;
    }

    window.initGoogleMapsView = () => {
      setIsMapLoaded(true);
    };

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places&callback=initGoogleMapsView`;
    script.async = true;
    script.defer = true;
    document.head.appendChild(script);
  }, []);

  // Initialize map when loaded - always show map
  useEffect(() => {
    if (!isMapLoaded || !mapContainerRef.current || !latitude || !longitude) return;

    const center = { lat: Number(latitude), lng: Number(longitude) };

    mapRef.current = new window.google.maps.Map(mapContainerRef.current, {
      center,
      zoom: 15,
      styles: [
        { elementType: 'geometry', stylers: [{ color: '#1a1a2e' }] },
        { elementType: 'labels.text.stroke', stylers: [{ color: '#1a1a2e' }] },
        { elementType: 'labels.text.fill', stylers: [{ color: '#8b8b8b' }] },
        { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2d2d44' }] },
        { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#8a8a8a' }] },
        { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0e0e1a' }] },
        { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#1f1f35' }] },
        { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#6d6d6d' }] },
      ],
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
      zoomControl: true,
    });

    // Add marker
    new window.google.maps.Marker({
      position: center,
      map: mapRef.current,
      animation: window.google.maps.Animation.DROP,
    });
  }, [isMapLoaded, latitude, longitude]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (showDropdown && !(e.target as Element).closest('.open-with-dropdown')) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [showDropdown]);

  const openInGoogleMaps = () => {
    if (latitude && longitude) {
      window.open(`https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`, '_blank');
    } else if (address) {
      window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`, '_blank');
    }
    setShowDropdown(false);
  };

  const openInYandexMaps = () => {
    if (latitude && longitude) {
      window.open(`https://yandex.com/maps/?pt=${longitude},${latitude}&z=15&l=map`, '_blank');
    } else if (address) {
      window.open(`https://yandex.com/maps/?text=${encodeURIComponent(address)}`, '_blank');
    }
    setShowDropdown(false);
  };

  const openIn2GIS = () => {
    if (latitude && longitude) {
      window.open(`https://2gis.uz/tashkent/geo/${longitude}%2C${latitude}?m=${longitude}%2C${latitude}%2F16`, '_blank');
    } else if (address) {
      window.open(`https://2gis.uz/tashkent/search/${encodeURIComponent(address)}`, '_blank');
    }
    setShowDropdown(false);
  };

  const openDirections = () => {
    if (latitude && longitude) {
      window.open(`https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`, '_blank');
    } else if (address) {
      window.open(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`, '_blank');
    }
    setShowDropdown(false);
  };

  // Open With dropdown component
  const OpenWithDropdown = () => (
    <div className="relative open-with-dropdown">
      <button
        onClick={(e) => {
          e.stopPropagation();
          setShowDropdown(!showDropdown);
        }}
        className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white shadow-md hover:bg-gray-50 text-gray-700 text-xs font-semibold transition-all border border-gray-200"
      >
        Open with
        <ChevronDown size={12} className={`transition-transform ${showDropdown ? 'rotate-180' : ''}`} />
      </button>

      {showDropdown && (
        <div className="absolute top-full right-0 mt-1 w-44 bg-white border border-gray-200 rounded-xl shadow-xl py-1 z-50">
          <button
            onClick={openInGoogleMaps}
            className="w-full px-3 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 transition-colors"
          >
            <img src="https://www.google.com/images/branding/product/ico/maps15_bnuw3a_32dp.ico" alt="Google" className="w-4 h-4" />
            Google Maps
          </button>
          <button
            onClick={openInYandexMaps}
            className="w-full px-3 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 transition-colors"
          >
            <img src="https://yastatic.net/s3/home-static/_/37/37a02b5dc7a51abac55d8a5b6c865f0e.png" alt="Yandex" className="w-4 h-4" />
            Yandex Maps
          </button>
          <button
            onClick={openIn2GIS}
            className="w-full px-3 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 transition-colors"
          >
            <img src="https://2gis.uz/favicon.ico" alt="2GIS" className="w-4 h-4" />
            2GIS
          </button>
          <div className="border-t border-gray-200 my-1" />
          <button
            onClick={openDirections}
            className="w-full px-3 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 transition-colors"
          >
            <Navigation size={14} className="text-gray-500" />
            Get Directions
          </button>
        </div>
      )}
    </div>
  );

  // If no coordinates, show address with Open With button
  if (!latitude || !longitude) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-white/70 text-sm">{address}</p>
          <OpenWithDropdown />
        </div>
        {/* Static map placeholder */}
        <div className="aspect-square rounded-xl overflow-hidden border border-white/10 bg-white/5 flex items-center justify-center">
          <div className="text-center p-4">
            <MapPin size={32} className="text-white/20 mx-auto mb-2" />
            <p className="text-white/40 text-sm">Map preview unavailable</p>
            <p className="text-white/30 text-xs mt-1">Click "Open with" to view location</p>
          </div>
        </div>
      </div>
    );
  }

  // Show map always (if API key configured or use static fallback)
  if (!GOOGLE_MAPS_API_KEY || GOOGLE_MAPS_API_KEY === 'YOUR_GOOGLE_MAPS_API_KEY') {
    return (
      <div className="relative w-full h-full">
        {/* Open With dropdown - top right */}
        <div className="absolute top-3 right-3 z-10">
          <OpenWithDropdown />
        </div>
        {/* Embedded map iframe as fallback - fills container */}
        <iframe
          src={`https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d1500!2d${longitude}!3d${latitude}!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!5e0!3m2!1sen!2s!4v1`}
          width="100%"
          height="100%"
          style={{ border: 0 }}
          allowFullScreen
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      {/* Open With dropdown - top right */}
      <div className="absolute top-3 right-3 z-10">
        <OpenWithDropdown />
      </div>
      {/* Map container - fills parent */}
      <div
        ref={mapContainerRef}
        className="w-full h-full"
      />
    </div>
  );
};

export default MapView;
