import React, { useEffect, useRef, useState, useCallback } from 'react';
import { MapPin, Search, X, Loader2 } from 'lucide-react';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

// Tashkent coordinates as default
const DEFAULT_CENTER = { lat: 41.2995, lng: 69.2401 };
const DEFAULT_ZOOM = 12;

interface MapPickerProps {
  value: {
    address: string;
    latitude: number | null;
    longitude: number | null;
  };
  onChange: (location: { address: string; latitude: number | null; longitude: number | null }) => void;
  placeholder?: string;
}

// Extend Window interface for Google Maps
declare global {
  interface Window {
    google: any;
    initGoogleMapsPicker: () => void;
  }
}

export const MapPicker: React.FC<MapPickerProps> = ({ value, onChange, placeholder = 'Search for a location...' }) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<google.maps.Marker | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);

  const [searchQuery, setSearchQuery] = useState(value.address || '');
  const [showMap, setShowMap] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  // Load Google Maps script
  useEffect(() => {
    if (!GOOGLE_MAPS_API_KEY) {
      console.error('Google Maps API key is not set');
      return;
    }

    // Check if already loaded
    if (window.google?.maps) {
      setIsLoaded(true);
      return;
    }

    // Define callback
    window.initGoogleMapsPicker = () => {
      setIsLoaded(true);
    };

    // Check if script is already being loaded
    const existingScript = document.querySelector('script[src*="maps.googleapis.com"]');
    if (existingScript) {
      // Wait for it to load
      const checkLoaded = setInterval(() => {
        if (window.google?.maps) {
          setIsLoaded(true);
          clearInterval(checkLoaded);
        }
      }, 100);
      return;
    }

    // Load script
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places&callback=initGoogleMapsPicker`;
    script.async = true;
    script.defer = true;
    document.head.appendChild(script);

    return () => {
      // Cleanup callback
      delete window.initGoogleMapsPicker;
    };
  }, []);

  // Initialize map when showing
  useEffect(() => {
    if (!showMap || !isLoaded || !mapContainerRef.current) return;

    const center = value.latitude && value.longitude
      ? { lat: value.latitude, lng: value.longitude }
      : DEFAULT_CENTER;

    // Create map
    mapRef.current = new window.google.maps.Map(mapContainerRef.current, {
      center,
      zoom: value.latitude ? 16 : DEFAULT_ZOOM,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
      styles: [
        {
          featureType: 'poi',
          elementType: 'labels',
          stylers: [{ visibility: 'off' }]
        }
      ]
    });

    // Add click listener to map
    mapRef.current.addListener('click', (e: google.maps.MapMouseEvent) => {
      if (e.latLng) {
        placeMarker(e.latLng.lat(), e.latLng.lng());
      }
    });

    // Add marker if we have coordinates
    if (value.latitude && value.longitude) {
      placeMarker(value.latitude, value.longitude, false);
    }

  }, [showMap, isLoaded]);

  // Initialize autocomplete
  useEffect(() => {
    if (!isLoaded || !searchInputRef.current || autocompleteRef.current) return;

    autocompleteRef.current = new window.google.maps.places.Autocomplete(searchInputRef.current, {
      types: ['address', 'establishment'],
      fields: ['formatted_address', 'geometry', 'name']
    });

    autocompleteRef.current.addListener('place_changed', () => {
      const place = autocompleteRef.current?.getPlace();
      if (place?.geometry?.location) {
        const lat = place.geometry.location.lat();
        const lng = place.geometry.location.lng();
        const address = place.formatted_address || place.name || '';

        setSearchQuery(address);
        setShowMap(true);

        onChange({
          address,
          latitude: lat,
          longitude: lng,
        });

        // Center map and place marker
        if (mapRef.current) {
          mapRef.current.setCenter({ lat, lng });
          mapRef.current.setZoom(16);
          placeMarker(lat, lng, false);
        }
      }
    });
  }, [isLoaded, onChange]);

  // Place or move marker
  const placeMarker = useCallback(async (lat: number, lng: number, geocode: boolean = true) => {
    if (!mapRef.current) return;

    // Remove existing marker
    if (markerRef.current) {
      markerRef.current.setMap(null);
    }

    // Create new marker
    markerRef.current = new window.google.maps.Marker({
      position: { lat, lng },
      map: mapRef.current,
      draggable: true,
      animation: window.google.maps.Animation.DROP,
    });

    // Add drag end listener
    markerRef.current.addListener('dragend', () => {
      const pos = markerRef.current?.getPosition();
      if (pos) {
        reverseGeocode(pos.lat(), pos.lng());
      }
    });

    // Center map on marker
    mapRef.current.panTo({ lat, lng });

    // Reverse geocode if needed
    if (geocode) {
      await reverseGeocode(lat, lng);
    }
  }, []);

  // Reverse geocode coordinates to address
  const reverseGeocode = useCallback(async (lat: number, lng: number) => {
    if (!window.google?.maps) return;

    setIsSearching(true);
    try {
      const geocoder = new window.google.maps.Geocoder();
      const response = await geocoder.geocode({ location: { lat, lng } });

      if (response.results?.[0]) {
        const address = response.results[0].formatted_address;
        setSearchQuery(address);
        onChange({
          address,
          latitude: lat,
          longitude: lng,
        });
      } else {
        const coordsStr = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
        setSearchQuery(coordsStr);
        onChange({
          address: coordsStr,
          latitude: lat,
          longitude: lng,
        });
      }
    } catch (error) {
      console.error('Reverse geocoding failed:', error);
      const coordsStr = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
      setSearchQuery(coordsStr);
      onChange({
        address: coordsStr,
        latitude: lat,
        longitude: lng,
      });
    } finally {
      setIsSearching(false);
    }
  }, [onChange]);

  // Handle clear
  const handleClear = useCallback(() => {
    setSearchQuery('');
    if (markerRef.current) {
      markerRef.current.setMap(null);
      markerRef.current = null;
    }
    onChange({ address: '', latitude: null, longitude: null });
  }, [onChange]);

  // Show error if no API key
  if (!GOOGLE_MAPS_API_KEY) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
        Google Maps API key is not configured. Please add VITE_GOOGLE_MAPS_API_KEY to your environment.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Search Input */}
      <div className="relative">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 z-10" />
        <input
          ref={searchInputRef}
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onFocus={() => setShowMap(true)}
          placeholder={placeholder}
          className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 pl-10 pr-10 text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#FF0000]/50 focus:ring-2 focus:ring-[#FF0000]/10 transition-colors"
        />
        {isSearching ? (
          <Loader2 size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 animate-spin" />
        ) : searchQuery ? (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={18} />
          </button>
        ) : null}
      </div>

      {/* Selected Location Display */}
      {value.address && value.latitude && value.longitude && (
        <div className="flex items-center gap-2 px-3 py-2 bg-green-50 border border-green-200 rounded-lg">
          <MapPin size={16} className="text-green-600 flex-shrink-0" />
          <span className="text-sm text-gray-700 truncate">{value.address}</span>
        </div>
      )}

      {/* Map Container */}
      {showMap && (
        <div className="relative">
          <div
            ref={mapContainerRef}
            className="w-full h-[300px] rounded-xl overflow-hidden border border-gray-200"
          >
            {!isLoaded && (
              <div className="w-full h-full flex items-center justify-center bg-gray-100">
                <Loader2 size={32} className="text-gray-400 animate-spin" />
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowMap(false)}
            className="absolute top-2 right-2 p-2 bg-white/90 rounded-full hover:bg-white shadow-md transition-colors z-10"
          >
            <X size={16} className="text-gray-600" />
          </button>
          <p className="text-xs text-gray-500 mt-2 text-center">
            Click on the map or drag the marker to set location
          </p>
        </div>
      )}

      {/* Toggle Map Button */}
      {!showMap && value.latitude && value.longitude && (
        <button
          type="button"
          onClick={() => setShowMap(true)}
          className="w-full py-2 px-4 bg-gray-50 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors text-sm"
        >
          Show on Map
        </button>
      )}
    </div>
  );
};

export default MapPicker;
