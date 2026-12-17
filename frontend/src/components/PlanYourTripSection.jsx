import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Compass,
  Star,
  Shield,
  Home,
  ArrowUp,
  Heart,
  Palmtree,
  Users,
  Send,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  ArrowBigRight,
  MapPin,
  Building2,
  ArrowRight,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTripCart } from '../context/TripCartContext';

const REGIONS = [
  {
    name: 'North India',
    image:
      'https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'South India',
    image:
      'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Central India',
    image:
      'https://images.unsplash.com/photo-1549366021-9f761d450615?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Northeast India',
    image:
      'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Eastern India',
    image:
      'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'West India',
    image:
      'https://images.unsplash.com/photo-1589308078059-be1415eab4c3?auto=format&fit=crop&w=800&q=80',
  },
];

const INTERESTS = [
  { label: 'Wildlife Safaris', icon: Compass },
  { label: 'Culture and Heritage', icon: Star },
  { label: 'Buddhist Pilgrimage', icon: Shield },
  { label: 'Luxury Travel', icon: Home },
  { label: 'Hill Stations', icon: ArrowUp },
  { label: 'Wellness', icon: Heart },
  { label: 'Beaches and Islands', icon: Palmtree },
  { label: 'Family Travel', icon: Users },
];

const INDIAN_CITIES = [
  'New Delhi (IGI Airport)',
  'Agra',
  'Jaipur',
  'Udaipur',
  'Varanasi',
  'Mumbai',
  'Kochi (Kerala)',
  'Goa',
  'Leh (Ladakh)',
  'Chennai',
  'Kolkata',
];

const TRIP_DURATIONS = [
  { label: 'Upto 5 Days', days: 5 },
  { label: '6 to 10 Days', days: 8 },
  { label: '11 to 15 Days', days: 12 },
  { label: '16 to 20 Days', days: 18 },
  { label: '21 to 25 Days', days: 22 },
  { label: '26 or More Days', days: 28 },
];

const BUDGET_RANGES = [
  'USD 250 to USD 500',
  'USD 501 to USD 1,000',
  'USD 1,001 to USD 2,000',
  'USD 2,001 to USD 5,000',
  'USD 5,001 to USD 10,000',
  'More than USD 10,000',
];

const FALLBACK_HOTEL_IMG =
  'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80';

function calcDistanceKm(lat1, lng1, lat2, lng2) {
  if ([lat1, lng1, lat2, lng2].some((v) => typeof v !== 'number')) return null;
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Number((2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

const ACCOMMODATIONS = [
  {
    title: 'All Categories',
    pref: 'premium',
    categories: [],
    desc: 'All verified airport hotels ranked #1–#10',
  },
  {
    title: 'Luxury',
    pref: 'luxury',
    categories: ['luxury', 'five_star'],
    desc: 'Flagship luxury airport resorts & 5-star stays',
  },
  {
    title: 'Premium',
    pref: 'premium',
    categories: ['premium'],
    desc: 'Premium & upper mid-range executive hotels',
  },
  {
    title: 'Mid-range & Budget',
    pref: 'economy',
    categories: ['economy', 'budget'],
    desc: 'Comfortable mid-range, moderate & budget stays',
  },
];

const CATEGORY_LABELS = {
  all: 'All Add-ons',
  accommodation: 'Accommodation',
  transportation: 'Transportation',
  guide: 'Guide',
  sightseeing: 'Sightseeing',
  travel_assistance: 'Travel Assistance',
};

const COUNTRY_CODES = [
  '+1 (US/CA)',
  '+44 (UK)',
  '+33 (France)',
  '+49 (Germany)',
  '+39 (Italy)',
  '+34 (Spain)',
  '+81 (Japan)',
  '+61 (Australia)',
  '+65 (Singapore)',
  '+971 (UAE)',
  '+91 (India)',
];

const COUNTRIES = [
  'United States',
  'United Kingdom',
  'France',
  'Germany',
  'Italy',
  'Spain',
  'Japan',
  'Australia',
  'Canada',
  'Singapore',
  'Netherlands',
  'Switzerland',
  'Other International',
];

export default function PlanYourTripSection({ standalone = false }) {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { addToast } = useToast();
  const {
    setDrawerOpen,
    services,
    currentService,
    selectedCode,
    setSelectedCode,
    addons,
    hotels,
    guides,
    airports,
    selectedRegions,
    setSelectedRegions,
    selectedInterests,
    setSelectedInterests,
    startingCity,
    setStartingCity,
    endCity,
    setEndCity,
    destinationsText,
    setDestinationsText,
    startingDate,
    setStartingDate,
    endDate,
    setEndDate,
    travelersCount,
    setTravelersCount,
    tripDuration,
    setTripDuration,
    budgetPerPerson,
    setBudgetPerPerson,
    accommodationCategory,
    setAccommodationCategory,
    setHotelPreference,
    preferredHotelId,
    setPreferredHotelId,
    preferredGuideId,
    setPreferredGuideId,
    languagePreference,
    setLanguagePreference,
    arrivalPort,
    setArrivalPort,
    arrivalFlight,
    setArrivalFlight,
    specialRequirements,
    setSpecialRequirements,
    cart,
    addToCart,
    updateCartQty,
    removeFromCart,
    quote,
    activatePlanner,
  } = useTripCart();

  useEffect(() => {
    activatePlanner();
  }, [activatePlanner]);

  const [addonCategory, setAddonCategory] = useState('all');
  const [contactName, setContactName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [callingCode, setCallingCode] = useState(user?.callingCode || '+1');
  const [phone, setPhone] = useState(user?.phone || '');
  const [countryOfResidence, setCountryOfResidence] = useState('');
  const [submittingEnquiry, setSubmittingEnquiry] = useState(false);
  const [submittedEnquiry, setSubmittedEnquiry] = useState(null);

  // Sync URL query params into shared TripCartContext
  useEffect(() => {
    const srv = searchParams.get('service');
    const dest = searchParams.get('destinations');
    const trav = searchParams.get('travelers');
    const days = Number(searchParams.get('days'));
    const month = searchParams.get('month');

    if (srv) setSelectedCode(srv);
    if (dest) setDestinationsText(dest);
    if (trav) setTravelersCount(Number(trav) || 2);

    if (days || month) {
      const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December',
      ];
      let startObj = new Date(Date.now() + 7 * 86400000);
      if (month && monthNames.includes(month)) {
        const mIdx = monthNames.indexOf(month);
        const now = new Date();
        let year = now.getFullYear();
        if (mIdx < now.getMonth() || (mIdx === now.getMonth() && now.getDate() > 20)) {
          year += 1;
        }
        startObj = new Date(Date.UTC(year, mIdx, 10));
      }
      const durDays = Math.max(1, Math.min(60, days || 5));
      const endObj = new Date(startObj.getTime() + durDays * 86400000);
      setStartingDate(startObj.toISOString().slice(0, 10));
      setEndDate(endObj.toISOString().slice(0, 10));
    }
  }, [
    searchParams,
    setSelectedCode,
    setDestinationsText,
    setTravelersCount,
    setStartingDate,
    setEndDate,
  ]);

  useEffect(() => {
    if (user) {
      setContactName((prev) => prev || user.fullName || '');
      setEmail((prev) => prev || user.email || '');
      setCallingCode((prev) => prev || user.callingCode || '+1');
      setPhone((prev) => prev || user.phone || '');
    }
  }, [user]);

  const toggleItem = (list, setList, value) => {
    setList(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);
  };

  const handleSelectDuration = (dur) => {
    setTripDuration(dur.label);
    const startObj = new Date(startingDate || Date.now() + 7 * 86400000);
    if (!Number.isNaN(startObj.getTime())) {
      const nextEnd = new Date(startObj.getTime() + dur.days * 86400000);
      setEndDate(nextEnd.toISOString().slice(0, 10));
    }
  };

  const handleSubmitEnquiry = async (e) => {
    e.preventDefault();
    if (selectedInterests.length === 0) {
      addToast('Please select at least one travel interest.', 'error');
      return;
    }
    setSubmittingEnquiry(true);
    try {
      const { data } = await api.post('/catalog/trip-enquiries', {
        regions: selectedRegions,
        interests: selectedInterests,
        startingCity,
        endCity,
        startingDate,
        endDate: endDate || null,
        tripDuration,
        budgetPerPerson,
        accommodationCategory,
        preferredServiceCode: selectedCode,
        contactName,
        email,
        callingCode: callingCode.split(' ')[0],
        phone,
        countryOfResidence,
        specialRequirements,
      });
      setSubmittedEnquiry(data.enquiry);
      addToast(data.message, 'success');
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not submit trip enquiry', 'error');
    } finally {
      setSubmittingEnquiry(false);
    }
  };

  const selectedAirport =
    airports.find((ap) => ap.name === arrivalPort) ||
    airports.find((ap) => ap.code === 'DEL') ||
    airports[0] || { code: 'DEL', name: arrivalPort, coordinates: { lat: 28.5562, lng: 77.1 } };

  const selectedAirportCode = selectedAirport.code || 'DEL';

  const activeAccFilter =
    ACCOMMODATIONS.find((a) => a.title === accommodationCategory) || ACCOMMODATIONS[0];

  const airportHotels = hotels
    .filter((h) => h.airportCode === selectedAirportCode)
    .sort((a, b) => (a.airportRank || 99) - (b.airportRank || 99) || (b.rating || 0) - (a.rating || 0));

  const filteredAirportHotels = airportHotels.filter((h) =>
    activeAccFilter.categories.length === 0
      ? true
      : activeAccFilter.categories.includes(h.category)
  );

  const visibleHotels = filteredAirportHotels.slice(0, 4);

  const filteredAddons = addons.filter(
    (a) => addonCategory === 'all' || a.category === addonCategory
  );

  return (
    <section
      id="plan-your-trip"
      className={`${standalone ? 'py-10' : 'py-8'} max-w-6xl mx-auto px-4 sm:px-6 lg:px-8`}
    >
      {/* Header */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#C59B43]">
            Designed Around You
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0B1D3A] mt-1">
            Plan Your Trip
          </h2>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Tell us what you would like to experience. Customize one of our three official services
            and view or complete payment anytime from <strong>Trip Payment</strong> in the top
            navigation bar.
          </p>
        </div>
      </div>

      {/* Full-Width Plan Your Trip Container (No Side Payment Box Here) */}
      <div className="bg-white rounded-3xl border border-[#E2D6C3] p-6 sm:p-10 shadow-sm space-y-10">
        {/* 1. Choose One Official Service */}
        <div>
          <h3 className="font-serif text-xl font-bold text-[#0B1D3A] mb-3">
            1. Choose One Official Service
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {services.map((srv) => {
              const active = srv.code === selectedCode;
              return (
                <button
                  type="button"
                  key={srv._id}
                  onClick={() => setSelectedCode(srv.code)}
                  className={`text-left p-4 rounded-2xl border-2 transition ${active
                    ? 'border-[#0B1D3A] bg-[#EFE8DC]/60 shadow-sm'
                    : 'border-[#E2D6C3] hover:border-[#C59B43]'
                    }`}
                >
                  <div className="flex items-center justify-between">
                    {active && <CheckCircle2 className="w-4 h-4 text-[#0B1D3A]" />}
                  </div>
                  <p className="font-serif font-bold text-base text-[#0B1D3A] mt-1">{srv.name}</p>
                  <p className="text-sm font-bold text-slate-800 mt-2">
                    ${srv.basePrice}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      /{srv.pricingUnit.replace('per_', '')}
                    </span>
                  </p>
                </button>
              );
            })}
          </div>

          {currentService && (
            <div className="mt-4 p-4 rounded-2xl bg-[#FAF8F5] border border-[#E2D6C3]">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                Included in Package (No Extra Charge)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {(currentService.features || []).map((f) => (
                  <div key={f} className="flex items-center gap-2 text-xs text-[#0B1D3A]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-600 shrink-0" />
                    <span>{f}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 2. Where would you like to travel? */}
        <div>
          <div className="mb-3">
            <h3 className="font-serif text-xl font-bold text-[#0B1D3A]">
              2. Where would you like to travel?
            </h3>
            <p className="text-xs text-slate-600">
              Select one or more regions.{' '}
              <strong className="text-[#0B1D3A]">{selectedRegions.length} Selected</strong>
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {REGIONS.map((r) => {
              const selected = selectedRegions.includes(r.name);
              return (
                <button
                  type="button"
                  key={r.name}
                  onClick={() => toggleItem(selectedRegions, setSelectedRegions, r.name)}
                  className={`relative h-36 rounded-2xl overflow-hidden text-left group border-2 transition ${selected ? 'border-[#C59B43] ring-2 ring-[#C59B43]/40' : 'border-transparent'
                    }`}
                >
                  <img
                    src={r.image}
                    alt={r.name}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B1D3A]/90 via-[#0B1D3A]/20 to-transparent" />
                  {selected && (
                    <span className="absolute top-2.5 right-2.5 bg-[#C59B43] text-[#0B1D3A] rounded-full p-1 shadow">
                      <CheckCircle2 className="w-4 h-4" />
                    </span>
                  )}
                  <span className="absolute bottom-3 left-3.5 font-serif text-base font-bold text-white">
                    {r.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. What interests you? */}
        <div>
          <div className="mb-3">
            <h3 className="font-serif text-xl font-bold text-[#0B1D3A]">3. What interests you?</h3>
            <p className="text-xs text-slate-600">
              Select one or more interests.{' '}
              <strong className="text-[#0B1D3A]">{selectedInterests.length} Selected</strong>
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {INTERESTS.map((item) => {
              const Icon = item.icon;
              const selected = selectedInterests.includes(item.label);
              return (
                <button
                  type="button"
                  key={item.label}
                  onClick={() => toggleItem(selectedInterests, setSelectedInterests, item.label)}
                  className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition ${selected
                    ? 'border-[#0B1D3A] bg-[#EFE8DC]/70 shadow-sm'
                    : 'border-[#E2D6C3] bg-[#FAF8F5] hover:border-[#C59B43]'
                    }`}
                >
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${selected ? 'bg-[#0B1D3A] text-[#C59B43]' : 'bg-white text-[#0B1D3A]'
                      }`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="text-xs font-semibold text-[#0B1D3A] flex-1">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Route, Dates & Arrival Details */}
        <div className="space-y-4">
          <h3 className="font-serif text-xl font-bold text-[#0B1D3A]">
            4. Your Route, Dates &amp; Arrival Details
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Starting City *
              </label>
              <select
                value={startingCity}
                onChange={(e) => setStartingCity(e.target.value)}
                className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2.5 text-sm bg-[#FAF8F5]"
              >
                {INDIAN_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                End City *
              </label>
              <select
                value={endCity}
                onChange={(e) => setEndCity(e.target.value)}
                className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2.5 text-sm bg-[#FAF8F5]"
              >
                {INDIAN_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Travelers *
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={travelersCount}
                onChange={(e) => setTravelersCount(Number(e.target.value))}
                className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2.5 text-sm bg-[#FAF8F5]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Starting Date *
              </label>
              <input
                type="date"
                value={startingDate}
                onChange={(e) => setStartingDate(e.target.value)}
                className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2.5 text-sm bg-[#FAF8F5]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">End Date *</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2.5 text-sm bg-[#FAF8F5]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Guide Language
              </label>
              <select
                value={languagePreference}
                onChange={(e) => setLanguagePreference(e.target.value)}
                className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2.5 text-sm bg-[#FAF8F5]"
              >
                {['English', 'French', 'German', 'Spanish', 'Italian', 'Japanese'].map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Destinations Circuit
              </label>
              <input
                type="text"
                value={destinationsText}
                onChange={(e) => setDestinationsText(e.target.value)}
                className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2.5 text-sm bg-[#FAF8F5]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Arrival Airport / Station
              </label>
              <select
                value={arrivalPort}
                onChange={(e) => {
                  setArrivalPort(e.target.value);
                  setPreferredHotelId('');
                }}
                className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2.5 text-sm bg-[#FAF8F5]"
              >
                {airports.map((ap) => (
                  <option key={ap._id} value={ap.name}>
                    {ap.name} ({ap.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Arrival Flight / Train #
              </label>
              <input
                type="text"
                value={arrivalFlight}
                onChange={(e) => setArrivalFlight(e.target.value)}
                placeholder="e.g. BA-143"
                className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2.5 text-sm bg-[#FAF8F5]"
              />
            </div>
          </div>
        </div>

        {/* 5. Trip Duration & Budget Per Person */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="font-serif text-lg font-bold text-[#0B1D3A] mb-2.5">Trip Duration</h3>
            <div className="grid grid-cols-2 gap-2.5">
              {TRIP_DURATIONS.map((d) => {
                const active = tripDuration === d.label;
                return (
                  <button
                    type="button"
                    key={d.label}
                    onClick={() => handleSelectDuration(d)}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold text-left transition ${active
                      ? 'bg-[#0B1D3A] text-white border-[#0B1D3A]'
                      : 'bg-[#FAF8F5] text-[#0B1D3A] border-[#E2D6C3] hover:border-[#C59B43]'
                      }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="font-serif text-lg font-bold text-[#0B1D3A] mb-2.5">
              Budget Per Person
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {BUDGET_RANGES.map((b) => {
                const active = budgetPerPerson === b;
                return (
                  <button
                    type="button"
                    key={b}
                    onClick={() => setBudgetPerPerson(b)}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold text-left transition ${active
                      ? 'bg-[#0B1D3A] text-white border-[#0B1D3A]'
                      : 'bg-[#FAF8F5] text-[#0B1D3A] border-[#E2D6C3] hover:border-[#C59B43]'
                      }`}
                  >
                    {b}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 6. Accommodation Category & Arrival Airport Hotels */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-serif text-xl font-bold text-[#0B1D3A]">
                5. Accommodation near Arrival Airport ({selectedAirportCode})
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Showing verified stays near <strong>{selectedAirport.name}</strong> ordered by rating.
              </p>
            </div>
            <Link
              to={`/hotels?airportCode=${encodeURIComponent(selectedAirportCode)}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#0B1D3A] text-[#0B1D3A] hover:bg-[#0B1D3A] hover:text-white text-xs font-semibold transition"
            >
              See More Hotel Options ({airportHotels.length}) <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {ACCOMMODATIONS.map((acc) => {
              const active = accommodationCategory === acc.title;
              return (
                <button
                  type="button"
                  key={acc.title}
                  onClick={() => {
                    setAccommodationCategory(acc.title);
                    setHotelPreference(acc.pref);
                  }}
                  className={`p-4 rounded-2xl border text-left transition ${active
                    ? 'bg-[#0B1D3A] text-white border-[#0B1D3A]'
                    : 'bg-[#FAF8F5] text-[#0B1D3A] border-[#E2D6C3] hover:border-[#C59B43]'
                    }`}
                >
                  <p className="font-semibold text-xs">{acc.title}</p>
                  <p className={`text-[11px] mt-1 ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                    {acc.desc}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Hotel Cards for Selected Arrival Airport Only */}
          {visibleHotels.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {visibleHotels.map((h) => {
                const selected = preferredHotelId === h._id;
                const distKm =
                  h.distanceFromAirportKm ??
                  calcDistanceKm(
                    selectedAirport.coordinates?.lat,
                    selectedAirport.coordinates?.lng,
                    h.coordinates?.lat,
                    h.coordinates?.lng
                  );
                const nightlyRate = h.roomTypes?.[0]?.pricePerNight;

                return (
                  <button
                    type="button"
                    key={h._id}
                    onClick={() => setPreferredHotelId(selected ? '' : h._id)}
                    className={`rounded-2xl border text-left overflow-hidden flex flex-col sm:flex-row transition ${
                      selected
                        ? 'border-[#0B1D3A] ring-2 ring-[#C59B43] bg-[#EFE8DC]/50 shadow-sm'
                        : 'border-[#E2D6C3] bg-[#FAF8F5] hover:border-[#C59B43]'
                    }`}
                  >
                    <div className="relative sm:w-36 h-36 sm:h-auto shrink-0 bg-[#EFE8DC]">
                      <img
                        src={h.photos?.[0] || FALLBACK_HOTEL_IMG}
                        alt={h.name}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = FALLBACK_HOTEL_IMG;
                        }}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#0B1D3A]/90 text-[#C59B43] text-[10px] font-bold">
                        #{h.airportRank} {h.airportCode}
                      </span>
                    </div>
                    <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-white border border-[#E2D6C3] text-[#0B1D3A]">
                            {h.tierLabel || h.category}
                          </span>
                          <span className="text-xs font-bold text-[#C59B43]">
                            ★ {Number(h.rating).toFixed(1)}
                          </span>
                        </div>
                        <p className="font-serif font-bold text-sm text-[#0B1D3A] mt-1.5 leading-snug">
                          {h.name}
                        </p>
                        <p className="text-[11px] text-slate-600 flex items-center gap-1 mt-1">
                          <Building2 className="w-3 h-3 text-[#C59B43] shrink-0" />
                          {h.locationArea || h.city}
                        </p>
                        {distKm !== null && (
                          <p className="text-[11px] font-semibold text-[#0B1D3A] flex items-center gap-1 mt-1">
                            <MapPin className="w-3 h-3 text-red-600 shrink-0" />
                            {distKm} km from {selectedAirportCode} Airport
                          </p>
                        )}
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-[#E2D6C3]/70 text-xs">
                        <span className="font-bold text-[#0B1D3A]">
                          {nightlyRate ? `$${nightlyRate}/night` : 'Verified Stay'}
                        </span>
                        <span
                          className={`font-semibold ${
                            selected ? 'text-emerald-700' : 'text-[#C59B43]'
                          }`}
                        >
                          {selected ? '✓ Selected' : 'Select Hotel'}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E2D6C3] text-xs text-slate-600">
              No hotels matched this tier at {selectedAirportCode}. Switch to{' '}
              <strong>All Categories</strong> or click <strong>See More Hotel Options</strong>.
            </div>
          )}

          {filteredAirportHotels.length > visibleHotels.length && (
            <div className="flex justify-end">
              <Link
                to={`/hotels?airportCode=${encodeURIComponent(selectedAirportCode)}`}
                className="text-xs font-bold text-[#0B1D3A] hover:text-[#C59B43] inline-flex items-center gap-1"
              >
                Show all {filteredAirportHotels.length} rated hotels near {selectedAirportCode} on Hotels Page →
              </Link>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Selected Hotel near {selectedAirportCode}
              </label>
              <select
                value={preferredHotelId}
                onChange={(e) => setPreferredHotelId(e.target.value)}
                className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2.5 text-sm bg-[#FAF8F5]"
              >
                <option value="">Concierge Best Match ({selectedAirportCode})</option>
                {airportHotels.map((h) => (
                  <option key={h._id} value={h._id}>
                    #{h.airportRank} {h.name} ({h.distanceFromAirportKm ?? '—'} km)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Verified Multilingual Guide (Optional)
              </label>
              <select
                value={preferredGuideId}
                onChange={(e) => setPreferredGuideId(e.target.value)}
                className="w-full rounded-xl border border-[#E2D6C3] px-3 py-2.5 text-sm bg-[#FAF8F5]"
              >
                <option value="">Assign Best Available</option>
                {guides.map((g) => (
                  <option key={g._id} value={g._id}>
                    {g.name} ({(g.languages || []).join('/')})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* 7. Optional Add-on Services */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-serif text-xl font-bold text-[#0B1D3A]">
                6. Optional Paid Add-ons
              </h3>
              <p className="text-xs text-slate-600">
                Selected add-ons update your Trip Payment cart in the navigation bar immediately.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setAddonCategory(key)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition ${addonCategory === key
                    ? 'bg-[#0B1D3A] text-[#FAF8F5]'
                    : 'bg-[#EFE8DC] text-[#0B1D3A]'
                    }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredAddons.map((addon) => {
              const qty = cart[addon._id] || 0;
              const selected = qty > 0;
              return (
                <div
                  key={addon._id}
                  className={`rounded-2xl border overflow-hidden flex flex-col transition ${selected ? 'border-[#C59B43] bg-[#FAF8F5]' : 'border-[#E2D6C3] bg-white'
                    }`}
                >
                  <div className="h-32 relative overflow-hidden">
                    <img
                      src={addon.image}
                      alt={addon.name}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                    <span
                      className={`absolute top-2 right-2 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${selected
                        ? 'bg-[#0B1D3A] text-[#C59B43]'
                        : 'bg-white/90 text-slate-700'
                        }`}
                    >
                      {selected ? 'Optional – Additional Charge' : 'Not Selected'}
                    </span>
                  </div>
                  <div className="p-4 flex-1 flex flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-serif font-bold text-sm text-[#0B1D3A]">{addon.name}</h4>
                      <span className="text-xs font-bold text-[#0B1D3A] shrink-0">
                        ${addon.price}/{addon.pricingUnit.replace('per_', '')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 flex-1">{addon.description}</p>

                    <div className="mt-3 pt-2.5 border-t border-[#EFE8DC] flex items-center justify-between">
                      {selected ? (
                        <div className="flex items-center justify-between w-full gap-2">
                          {!addon.isOnePerBooking ? (
                            <div className="inline-flex items-center border border-[#E2D6C3] rounded-lg bg-white">
                              <button
                                type="button"
                                onClick={() => updateCartQty(addon, -1)}
                                className="p-1 hover:bg-[#EFE8DC]"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="px-2.5 text-xs font-bold">{qty}</span>
                              <button
                                type="button"
                                onClick={() => updateCartQty(addon, 1)}
                                className="p-1 hover:bg-[#EFE8DC]"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] font-semibold text-green-700">
                              1 per booking
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => removeFromCart(addon._id)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600"
                          >
                            <Trash2 className="w-3 h-3" /> Remove
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addToCart(addon)}
                          className="w-full py-2 rounded-lg bg-[#EFE8DC] hover:bg-[#0B1D3A] hover:text-white text-[#0B1D3A] text-xs font-bold transition"
                        >
                          + Add to Cart
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 8. Contact Details & Submit Enquiry or Open Payment Drawer */}
        <form onSubmit={handleSubmitEnquiry} className="pt-6 border-t border-[#EFE8DC] space-y-4">
          <h3 className="font-serif text-xl font-bold text-[#0B1D3A]">
            7. Your Contact Details
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Name *</label>
              <input
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Full Name"
                className="w-full rounded-xl border border-[#E2D6C3] px-3.5 py-2.5 text-sm bg-[#FAF8F5]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Email Id *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#E2D6C3] px-3.5 py-2.5 text-sm bg-[#FAF8F5]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Country Code *
              </label>
              <select
                value={callingCode}
                onChange={(e) => setCallingCode(e.target.value)}
                className="w-full rounded-xl border border-[#E2D6C3] px-3.5 py-2.5 text-sm bg-[#FAF8F5]"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c} value={c.split(' ')[0]}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Phone Number *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Mobile or WhatsApp number"
                className="w-full rounded-xl border border-[#E2D6C3] px-3.5 py-2.5 text-sm bg-[#FAF8F5]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Country of Residence *
              </label>
              <select
                required
                value={countryOfResidence}
                onChange={(e) => setCountryOfResidence(e.target.value)}
                className="w-full rounded-xl border border-[#E2D6C3] px-3.5 py-2.5 text-sm bg-[#FAF8F5]"
              >
                <option value="">Select your country of residence</option>
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Special Interests or Requirements
              </label>
              <textarea
                rows={3}
                value={specialRequirements}
                onChange={(e) => setSpecialRequirements(e.target.value)}
                placeholder="Dietary needs, mobility requirements, celebrations, or custom stops..."
                className="w-full rounded-xl border border-[#E2D6C3] px-3.5 py-2.5 text-sm bg-[#FAF8F5]"
              />
            </div>
          </div>

          {submittedEnquiry && (
            <div className="p-3.5 rounded-xl bg-green-50 border border-green-300 text-xs text-green-900">
              <strong>Enquiry {submittedEnquiry.enquiryCode} received!</strong> Our India travel
              planning team will contact you at {submittedEnquiry.email}.
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="submit"
              disabled={submittingEnquiry}
              className="w-full sm:w-auto px-8 py-3 rounded-xl bg-[#0B1D3A] hover:bg-[#152E56] text-white font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 shadow transition"
            >
              <Send className="w-4 h-4 text-[#C59B43]" />
              {submittingEnquiry ? 'Sending Enquiry...' : 'Send My Enquiry'}
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#C59B43] hover:bg-[#d6ad54] text-[#0B1D3A] font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 shadow transition"
            >
              <ShoppingBag className="w-4 h-4" />
              Review &amp; Pay {quote ? `($${quote.finalAmount.toFixed(2)})` : ''}
            </button>
          </div>
          <p className="text-center text-xs text-slate-500">
            Your enquiry is handled directly by our travel planning team, or complete payment
            anytime via <strong>Trip Payment</strong> in the top navigation bar.
          </p>
        </form>
      </div>
    </section>
  );
}
