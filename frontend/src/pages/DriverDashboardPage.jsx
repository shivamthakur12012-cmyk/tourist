import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Navigation, Play, CheckCircle2, Radio, MapPin } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function DriverDashboardPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [trips, setTrips] = useState([]);
  const [sharingTripId, setSharingTripId] = useState(null);
  const [gpsError, setGpsError] = useState('');
  const watchIdRef = useRef(null);

  const loadTrips = useCallback(async () => {
    try {
      const { data } = await api.get('/trips');
      setTrips(data.trips || []);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to load assigned trips', 'error');
    }
  }, [addToast]);

  useEffect(() => {
    loadTrips();
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [loadTrips]);

  const startTrip = async (trip) => {
    try {
      await api.patch(`/trips/${trip._id}/start`, { locationSharingActive: false });
      addToast(`Trip ${trip.bookingCode} started.`, 'success');
      loadTrips();
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not start trip', 'error');
    }
  };

  const toggleLiveGPS = (trip) => {
    if (sharingTripId === trip._id) {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setSharingTripId(null);
      addToast('GPS broadcast paused.', 'info');
      return;
    }

    if (!navigator.geolocation) {
      setGpsError('Browser geolocation is unavailable on this device.');
      return;
    }

    setGpsError('');
    setSharingTripId(trip._id);
    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        try {
          await api.patch(`/trips/${trip._id}/location`, {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            heading: pos.coords.heading || 0,
            speedKmh: pos.coords.speed ? Math.round(pos.coords.speed * 3.6) : 25,
            accuracyMeters: Math.round(pos.coords.accuracy || 10),
          });
          loadTrips();
        } catch (err) {
          setGpsError(err.response?.data?.message || 'GPS upload failed; retrying...');
        }
      },
      (err) => {
        setGpsError(`GPS signal issue: ${err.message}`);
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );
    addToast('Live GPS sharing enabled for active trip.', 'success');
  };

  const updateTripStatus = async (trip, status) => {
    try {
      await api.patch(`/trips/${trip._id}/status`, { status });
      if (status === 'completed' && sharingTripId === trip._id) {
        if (watchIdRef.current !== null && navigator.geolocation) {
          navigator.geolocation.clearWatch(watchIdRef.current);
          watchIdRef.current = null;
        }
        setSharingTripId(null);
      }
      addToast(`Trip status updated to ${status.replace('_', ' ')}.`, 'success');
      loadTrips();
    } catch (err) {
      addToast(err.response?.data?.message || 'Update failed', 'error');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="bg-[#0B1D3A] text-white rounded-2xl p-6 flex flex-wrap justify-between items-center gap-4">
        <div>
          <span className="text-xs uppercase tracking-widest text-[#C59B43] font-bold">
            Chauffeur &amp; Live Trip Portal
          </span>
          <h1 className="font-serif text-2xl font-bold mt-1">{user?.fullName}</h1>
        </div>
        {gpsError && (
          <span className="text-xs bg-red-600/80 px-3 py-1.5 rounded-lg">{gpsError}</span>
        )}
      </div>

      {trips.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2D6C3] p-8 text-center text-slate-600">
          No trips currently assigned.
        </div>
      ) : (
        <div className="space-y-4">
          {trips.map((trip) => (
            <div
              key={trip._id}
              className="bg-white rounded-2xl border border-[#E2D6C3] p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap justify-between items-start gap-3">
                <div>
                  <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-[#EFE8DC]">
                    {trip.bookingCode}
                  </span>
                  <h2 className="font-serif text-xl font-bold text-[#0B1D3A] mt-2 capitalize">
                    {trip.tripType.replace('_', ' ')}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Scheduled: {new Date(trip.scheduledAt).toLocaleString()}
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-900 text-xs font-bold uppercase">
                  {trip.status.replace('_', ' ')}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm bg-[#FAF8F5] p-4 rounded-xl border border-[#E2D6C3]">
                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase">Pickup</p>
                  <p className="font-semibold">{trip.pickupLocation?.name}</p>
                  <p className="text-xs text-slate-600">{trip.pickupLocation?.address}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase">Drop / Destination</p>
                  <p className="font-semibold">{trip.dropLocation?.name}</p>
                  <p className="text-xs text-slate-600">{trip.dropLocation?.address}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {trip.status === 'scheduled' && (
                  <button
                    onClick={() => startTrip(trip)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B1D3A] text-white text-xs font-semibold"
                  >
                    <Play className="w-4 h-4 text-[#C59B43]" /> Start Trip
                  </button>
                )}

                {!['completed', 'cancelled'].includes(trip.status) && (
                  <>
                    <button
                      onClick={() => toggleLiveGPS(trip)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold ${
                        sharingTripId === trip._id
                          ? 'bg-orange-600 text-white'
                          : 'bg-[#EFE8DC] text-[#0B1D3A]'
                      }`}
                    >
                      <Radio className="w-4 h-4" />
                      {sharingTripId === trip._id ? 'Broadcasting GPS (Tap to Pause)' : 'Share Live GPS'}
                    </button>

                    <button
                      onClick={() => updateTripStatus(trip, 'arrived_pickup')}
                      className="px-3.5 py-2 rounded-xl border border-[#E2D6C3] text-xs font-semibold"
                    >
                      <MapPin className="w-3.5 h-3.5 inline mr-1" /> Arrived at Pickup
                    </button>

                    <button
                      onClick={() => updateTripStatus(trip, 'completed')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-green-700 text-white text-xs font-semibold"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Complete Trip
                    </button>
                  </>
                )}

                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${trip.dropLocation?.lat},${trip.dropLocation?.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#0B1D3A] text-[#0B1D3A] text-xs font-semibold ml-auto"
                >
                  <Navigation className="w-4 h-4" /> Open Google Maps Route
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
