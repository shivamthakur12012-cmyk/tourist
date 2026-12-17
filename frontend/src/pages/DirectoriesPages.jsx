import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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

export function HotelsDirectoryPage() {
  const [hotels, setHotels] = useState([]);
  const [category, setCategory] = useState('');
  const [city, setCity] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (city) params.set('city', city);
    api
      .get(`/catalog/hotels?${params.toString()}`)
      .then(({ data }) => setHotels(data.hotels || []))
      .finally(() => setLoading(false));
  }, [category, city]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#C59B43]">
            Verified Partner Properties
          </span>
          <h1 className="font-serif text-3xl font-bold text-[#0B1D3A] mt-1">
            Curated Hotels &amp; Heritage Stays
          </h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-[#E2D6C3] px-3 py-2 text-sm bg-white"
          >
            <option value="">All Categories</option>
            <option value="budget">Budget</option>
            <option value="economy">Economy</option>
            <option value="premium">Premium</option>
            <option value="luxury">Luxury</option>
            <option value="five_star">Five-Star</option>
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2].map((i) => (
            <div key={i} className="h-72 rounded-2xl bg-[#EFE8DC] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {hotels.map((h) => (
            <div
              key={h._id}
              className="bg-white rounded-2xl border border-[#E2D6C3] overflow-hidden shadow-sm flex flex-col sm:flex-row"
            >
              <img
                src={h.photos?.[0]}
                alt={h.name}
                loading="lazy"
                decoding="async"
                className="sm:w-52 h-48 sm:h-auto object-cover"
              />
              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-[#EFE8DC] text-[#0B1D3A]">
                      {h.category.replace('_', ' ')}
                    </span>
                    <span className="text-xs font-bold text-[#C59B43]">★ {h.rating}</span>
                  </div>
                  <h2 className="font-serif text-lg font-bold text-[#0B1D3A] mt-2">{h.name}</h2>
                  <p className="text-xs text-slate-600 flex items-center gap-1 mt-1">
                    <Building2 className="w-3.5 h-3.5 text-[#C59B43]" /> {h.address}
                  </p>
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
