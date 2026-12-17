import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Star, Languages, MapPin, ShieldCheck, Building2 } from 'lucide-react';
import api from '../api/client';

export function GuidesDirectoryPage() {
  const [guides, setGuides] = useState([]);
  const [language, setLanguage] = useState('');
  const [city, setCity] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (language) params.set('language', language);
    if (city) params.set('destination', city);
    api
      .get(`/catalog/guides?${params.toString()}`)
      .then(({ data }) => setGuides(data.guides || []))
      .finally(() => setLoading(false));
  }, [language, city]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#C59B43]">
            Service 2: Professional Package
          </span>
          <h1 className="font-serif text-3xl font-bold text-[#0B1D3A] mt-1">
            Verified Multilingual Tourist Guides
          </h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm bg-white"
          >
            <option value="">All Languages</option>
            {['English', 'French', 'German', 'Spanish', 'Italian', 'Japanese'].map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm bg-white"
          >
            <option value="">All Cities</option>
            <option value="Delhi">Delhi</option>
            <option value="Agra">Agra</option>
            <option value="Jaipur">Jaipur</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 rounded-2xl bg-[#EFE8DC] animate-pulse" />
          ))}
        </div>
      ) : guides.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2D6C3] p-8 text-center text-slate-600">
          No verified guides match your current filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {guides.map((g) => (
            <div
              key={g._id}
              className="bg-white rounded-2xl border border-[#E2D6C3] overflow-hidden shadow-sm flex flex-col"
            >
              <div className="p-5 flex items-center gap-4 border-b border-[#EFE8DC]">
                <img
                  src={g.profilePhoto}
                  alt={g.name}
                  loading="lazy"
                  decoding="async"
                  className="w-16 h-16 rounded-xl object-cover"
                />
                <div>
                  <h2 className="font-serif font-bold text-lg text-[#0B1D3A]">{g.name}</h2>
                  <p className="text-xs text-green-700 font-semibold flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> Verified • {g.experienceYears} yrs exp
                  </p>
                  <p className="text-xs text-[#C59B43] font-bold flex items-center gap-1 mt-0.5">
                    <Star className="w-3.5 h-3.5 fill-[#C59B43]" /> {g.rating} ({g.reviewCount}{' '}
                    reviews)
                  </p>
                </div>
              </div>
              <div className="p-5 flex-1 space-y-3 text-xs text-slate-600">
                <p>{g.bio}</p>
                <p className="flex items-center gap-1.5 font-semibold text-[#0B1D3A]">
                  <Languages className="w-4 h-4 text-[#C59B43]" />
                  {(g.languages || []).join(', ')}
                </p>
                <p className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#C59B43]" />
                  {(g.destinations || []).join(', ')}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(g.specializations || []).map((sp) => (
                    <span
                      key={sp}
                      className="px-2 py-0.5 rounded bg-[#EFE8DC] text-[#0B1D3A] capitalize font-medium"
                    >
                      {sp}
                    </span>
                  ))}
                </div>
              </div>
              <div className="p-4 bg-[#FAF8F5] border-t border-[#EFE8DC] flex items-center justify-between">
                <span className="font-serif font-bold text-[#0B1D3A]">
                  ${g.pricing?.dailyRate}/day
                </span>
                <Link
                  to="/plan-your-trip?service=PROFESSIONAL_TOURIST_GUIDE"
                  className="px-4 py-2 rounded-xl bg-[#0B1D3A] text-white text-xs font-semibold hover:bg-[#152E56]"
                >
                  Book in Package
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const AIRPORT_FILTERS = [
  { code: '', label: 'All Airports' },
  { code: 'DEL', label: 'DEL · Delhi IGI' },
  { code: 'BOM', label: 'BOM · Mumbai' },
  { code: 'MAA', label: 'MAA · Chennai' },
  { code: 'BLR', label: 'BLR · Bengaluru' },
  { code: 'HYD', label: 'HYD · Hyderabad' },
  { code: 'COK', label: 'COK · Kochi' },
  { code: 'CCU', label: 'CCU · Kolkata' },
  { code: 'GOI', label: 'GOI · Goa Dabolim' },
  { code: 'GOX', label: 'GOX · Goa Mopa' },
];

const FALLBACK_HOTEL_IMAGE =
  'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80';

export function HotelsDirectoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [hotels, setHotels] = useState([]);
  const [airportCode, setAirportCode] = useState(
    () => searchParams.get('airportCode') || 'DEL'
  );
  const [category, setCategory] = useState('');
  const [city, setCity] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const paramCode = searchParams.get('airportCode');
    if (paramCode !== null && paramCode !== airportCode) {
      setAirportCode(paramCode);
    }
  }, [searchParams, airportCode]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (airportCode) params.set('airportCode', airportCode);
    if (category) params.set('category', category);
    if (city) params.set('city', city);
    api
      .get(`/catalog/hotels?${params.toString()}`)
      .then(({ data }) => {
        const list = (data.hotels || []).slice().sort((a, b) => {
          const rankDiff = (a.airportRank || 99) - (b.airportRank || 99);
          if (rankDiff !== 0) return rankDiff;
          return (b.rating || 0) - (a.rating || 0);
        });
        setHotels(list);
      })
      .finally(() => setLoading(false));
  }, [airportCode, category, city]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#C59B43]">
            Verified Partner Properties • Ranked By Airport Rating
          </span>
          <h1 className="font-serif text-3xl font-bold text-[#0B1D3A] mt-1">
            Curated Hotels &amp; Airport Stays
          </h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm bg-white"
          >
            <option value="">All Categories</option>
            <option value="luxury">Luxury</option>
            <option value="premium">Premium / Upper Mid-range</option>
            <option value="economy">Mid-range / Moderate</option>
            <option value="budget">Budget</option>
            <option value="five_star">Five-Star</option>
          </select>
          <select
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              if (e.target.value) setAirportCode('');
            }}
            className="rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm bg-white"
          >
            <option value="">All Cities</option>
            {['Delhi', 'Mumbai', 'Chennai', 'Bengaluru', 'Hyderabad', 'Kochi', 'Kolkata', 'Goa', 'Agra', 'Jaipur'].map(
              (c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              )
            )}
          </select>
        </div>
      </div>

      {/* Airport Filter Pills */}
      <div className="mb-6 flex flex-wrap gap-2">
        {AIRPORT_FILTERS.map((ap) => {
          const active = airportCode === ap.code;
          return (
            <button
              key={ap.code || 'all'}
              type="button"
              onClick={() => {
                setAirportCode(ap.code);
                setCity('');
                if (ap.code) {
                  setSearchParams({ airportCode: ap.code });
                } else {
                  setSearchParams({});
                }
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                active
                  ? 'bg-[#0B1D3A] text-white border-[#0B1D3A] shadow-sm'
                  : 'bg-white text-[#0B1D3A] border-[#E2D6C3] hover:border-[#C59B43]'
              }`}
            >
              {ap.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-72 rounded-2xl bg-[#EFE8DC] animate-pulse" />
          ))}
        </div>
      ) : hotels.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2D6C3] p-8 text-center text-sm text-slate-600">
          No verified hotels matched your filters. Try clearing category or selecting another airport.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {hotels.map((h) => (
            <div
              key={h._id}
              className="bg-white rounded-2xl border border-[#E2D6C3] overflow-hidden shadow-sm flex flex-col sm:flex-row"
            >
              <div className="relative sm:w-52 h-48 sm:h-auto shrink-0 bg-[#EFE8DC]">
                <img
                  src={h.photos?.[0] || FALLBACK_HOTEL_IMAGE}
                  alt={h.name}
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = FALLBACK_HOTEL_IMAGE;
                  }}
                  className="w-full h-full object-cover"
                />
                {h.airportRank <= 10 && (
                  <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#0B1D3A]/90 text-[#C59B43] text-[11px] font-bold shadow">
                    #{h.airportRank} {h.airportCode}
                  </span>
                )}
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-[#EFE8DC] text-[#0B1D3A]">
                      {h.tierLabel || h.category.replace('_', ' ')}
                    </span>
                    <span className="text-xs font-bold text-[#C59B43]">★ {Number(h.rating).toFixed(1)}</span>
                  </div>
                  <h2 className="font-serif text-lg font-bold text-[#0B1D3A] mt-2">{h.name}</h2>
                  <p className="text-xs text-slate-600 flex items-center gap-1 mt-1">
                    <Building2 className="w-3.5 h-3.5 text-[#C59B43] shrink-0" />
                    {h.locationArea ? `${h.locationArea} • ${h.airportName || h.city}` : h.address}
                  </p>
                  {h.distanceFromAirportKm !== null && h.distanceFromAirportKm !== undefined && (
                    <p className="text-xs font-semibold text-[#0B1D3A] flex items-center gap-1 mt-1">
                      <MapPin className="w-3.5 h-3.5 text-red-600 shrink-0" />
                      {h.distanceFromAirportKm} km from {h.airportCode} Airport
                    </p>
                  )}
                  <div className="mt-3 space-y-1">
                    {(h.roomTypes || []).map((rt) => (
                      <div key={rt._id} className="flex justify-between text-xs text-slate-700">
                        <span>{rt.name}</span>
                        <span className="font-bold">${rt.pricePerNight}/night</span>
                      </div>
                    ))}
                  </div>
                </div>
                <Link
                  to="/plan-your-trip?service=COMPLETE_TOURIST_PACKAGE"
                  className="inline-block text-center py-2 px-4 rounded-xl bg-[#0B1D3A] text-white text-xs font-semibold"
                >
                  Include in Package
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
