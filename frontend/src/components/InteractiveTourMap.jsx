import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Navigation, MapPin } from 'lucide-react';

/**
 * Interactive Tour Map using Leaflet.
 * Marker colors strictly follow specification:
 * - Green (#16a34a): Visited
 * - Blue (#2563eb): Upcoming / In Progress
 * - Orange (#ea580c): Current live vehicle / tourist location
 * - Grey (#6b7280): Skipped or Cancelled
 */
export default function InteractiveTourMap({
  itinerary,
  activeTrip,
  hotel,
  touristLocation,
  heightClass = 'h-96',
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);

  const allStops = [];
  (itinerary?.days || []).forEach((day) => {
    (day.stops || []).forEach((stop) => {
      if (stop.coordinates?.lat && stop.coordinates?.lng) {
        allStops.push({ ...stop, dayNumber: day.dayNumber });
      }
    });
  });

  const visitedCount = allStops.filter((s) => s.status === 'visited').length;
  const upcomingCount = allStops.filter((s) => ['upcoming', 'in_progress'].includes(s.status)).length;
  const progressPct = allStops.length > 0 ? Math.round((visitedCount / allStops.length) * 100) : 0;

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      mapInstanceRef.current = L.map(mapContainerRef.current).setView([27.8, 77.5], 6);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(mapInstanceRef.current);
    }

    const map = mapInstanceRef.current;
    // Clear existing non-tile layers
    map.eachLayer((layer) => {
      if (!(layer instanceof L.TileLayer)) {
        map.removeLayer(layer);
      }
    });

    const boundsCoords = [];

    const createDotIcon = (color, label = '') =>
      L.divIcon({
        className: 'custom-ic-marker',
        html: `<div style="background:${color};color:#fff;width:24px;height:24px;border-radius:9999px;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;">${label}</div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

    // Plot Hotel
    if (hotel?.coordinates?.lat && hotel?.coordinates?.lng) {
      const coords = [hotel.coordinates.lat, hotel.coordinates.lng];
      boundsCoords.push(coords);
      L.marker(coords, { icon: createDotIcon('#0B1D3A', 'H') })
        .addTo(map)
        .bindPopup(`<strong>Hotel: ${hotel.name}</strong><br/>${hotel.city}`);
    }

    // Plot Itinerary Stops
    const routeLine = [];
    allStops.forEach((stop, idx) => {
      const coords = [stop.coordinates.lat, stop.coordinates.lng];
      boundsCoords.push(coords);
      routeLine.push(coords);

      let color = '#2563eb'; // Blue: upcoming
      if (stop.status === 'visited') color = '#16a34a'; // Green: visited
      else if (stop.status === 'skipped' || stop.status === 'cancelled') color = '#6b7280'; // Grey

      L.marker(coords, { icon: createDotIcon(color, String(idx + 1)) })
        .addTo(map)
        .bindPopup(
          `<strong>Day ${stop.dayNumber}: ${stop.name}</strong><br/>Status: ${stop.status.toUpperCase()}<br/>Planned: ${stop.plannedTime || ''}`
        );
    });

    if (routeLine.length > 1) {
      L.polyline(routeLine, { color: '#C59B43', weight: 3, dashArray: '6, 6' }).addTo(map);
    }

    // Plot Active Driver Live Location ONLY when driver actively sharing
    if (
      activeTrip?.locationSharingActive &&
      activeTrip?.currentLocation?.lat &&
      activeTrip?.currentLocation?.lng
    ) {
      const driverCoords = [activeTrip.currentLocation.lat, activeTrip.currentLocation.lng];
      boundsCoords.push(driverCoords);
      L.marker(driverCoords, { icon: createDotIcon('#ea580c', '🚗') })
        .addTo(map)
        .bindPopup(
          `<strong>Live Vehicle Location</strong><br/>ETA: ${activeTrip.etaMinutes || '--'} min • ${activeTrip.distanceRemainingKm || '--'} km left`
        );
    }

    // Plot Tourist Location ONLY when permission granted
    if (touristLocation?.lat && touristLocation?.lng) {
      const tCoords = [touristLocation.lat, touristLocation.lng];
      boundsCoords.push(tCoords);
      L.marker(tCoords, { icon: createDotIcon('#ea580c', 'T') })
        .addTo(map)
        .bindPopup('<strong>Your Shared Location</strong>');
    }

    if (boundsCoords.length > 0) {
      map.fitBounds(boundsCoords, { padding: [35, 35], maxZoom: 13 });
    }
  }, [itinerary, activeTrip, hotel, touristLocation]);

  const navTarget =
    activeTrip?.dropLocation?.lat && activeTrip?.dropLocation?.lng
      ? `https://www.google.com/maps/dir/?api=1&destination=${activeTrip.dropLocation.lat},${activeTrip.dropLocation.lng}`
      : allStops[0]
      ? `https://www.google.com/maps/search/?api=1&query=${allStops[0].coordinates.lat},${allStops[0].coordinates.lng}`
      : null;

  return (
    <div className="bg-white rounded-2xl border border-[#E2D6C3] overflow-hidden shadow-sm">
      <div className="p-4 bg-[#EFE8DC]/60 border-b border-[#E2D6C3] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#16a34a]" /> Visited ({visitedCount})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#2563eb]" /> Upcoming ({upcomingCount})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#ea580c]" /> Current Location
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#6b7280]" /> Skipped / Cancelled
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-[#0B1D3A] bg-white px-3 py-1 rounded-full border border-[#E2D6C3]">
            Journey Progress: {progressPct}%
          </span>
          {navTarget && (
            <a
              href={navTarget}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B1D3A] hover:text-[#C59B43]"
            >
              <Navigation className="w-3.5 h-3.5" /> Open Navigation
            </a>
          )}
        </div>
      </div>

      <div ref={mapContainerRef} className={`w-full ${heightClass} z-0`} />

      {activeTrip && !activeTrip.locationSharingActive && (
        <div className="px-4 py-2.5 bg-amber-50 border-t border-amber-200 text-xs text-amber-900 flex items-center gap-2">
          <MapPin className="w-4 h-4 shrink-0" />
          <span>
            Live driver GPS tracking is currently paused until the assigned driver starts the trip
            and enables location sharing.
          </span>
        </div>
      )}
    </div>
  );
}
