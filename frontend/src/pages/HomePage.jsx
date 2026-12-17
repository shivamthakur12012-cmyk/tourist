import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ShieldAlert,
  PhoneCall,
  MapPin,
  Star,
  Globe2,
  ArrowRight,
  ArrowUp,
  Sparkles,
  Car,
  Building2,
  Languages,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Headphones,
  Lock,
  Compass,
  Calendar,
  Clock,
  Award,
  Users,
  X,
} from 'lucide-react';
import api from '../api/client';
import { useTripCart } from '../context/TripCartContext';

const PlanYourTripSection = lazy(() => import('../components/PlanYourTripSection'));

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const SEASONAL_TIPS = {
  January: 'Crisp sunny days — ideal for Delhi, Agra & Rajasthan forts.',
  February: 'Mild weather & desert festivals across Jaipur & Udaipur.',
  March: 'Pleasant spring mornings; Holi cultural celebrations.',
  April: 'Great for Himalayan hill stations & morning Taj visits.',
  May: 'Best for Ladakh, Shimla & Kashmir alpine valleys.',
  June: 'Peak Ladakh & Himachal mountain season.',
  July: 'Lush Kerala backwaters & monsoon Himalayan valleys.',
  August: 'Vibrant monsoon greenery across Rajasthan & Ladakh passes.',
  September: 'Post-monsoon clarity — excellent for heritage & wildlife.',
  October: 'Peak Golden Triangle season begins with festive Diwali lights.',
  November: 'Ideal dry winter sun across Delhi, Agra, Jaipur & Varanasi.',
  December: 'Prime international travel season across all Indian circuits.',
};

const DURATIONS = [
  { label: '1 to 3 Days', days: 3 },
  { label: '4 to 6 Days', days: 5 },
  { label: '7 to 10 Days', days: 8 },
  { label: '10 to 14 Days', days: 12 },
  { label: '14 to 18 Days', days: 16 },
  { label: '17 to 20 Days', days: 18 },
  { label: 'Up to 3 Weeks', days: 21 },
  { label: 'Up to 1 Month', days: 28 },
  { label: 'Up to 2 Months', days: 45 },
];

const TRAVEL_MOMENTS = [
  {
    country: 'AUSTRALIA',
    caption: 'Airport welcome in Chennai',
    dest: 'Chennai',
    image:
      'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=800&q=80',
  },
  {
    country: 'GERMANY',
    caption: 'Trekking in Sham Valley, Ladakh',
    dest: 'Leh',
    image:
      'https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=800&q=80',
  },
  {
    country: 'NETHERLANDS',
    caption: 'Hampi UNESCO World Heritage Site Experience',
    dest: 'Mysore',
    image:
      'https://images.unsplash.com/photo-1600100397608-f010f423b971?auto=format&fit=crop&w=800&q=80',
  },
  {
    country: 'UNITED STATES',
    caption: 'Taj Mahal Guided Sunrise Experience',
    dest: 'Agra',
    image:
      'https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=800&q=80',
  },
  {
    country: 'AUSTRALIA',
    caption: 'Morning Gir Lion Safari',
    dest: 'Ahmedabad',
    image:
      'https://images.unsplash.com/photo-1549366021-9f761d450615?auto=format&fit=crop&w=800&q=80',
  },
  {
    country: 'UNITED KINGDOM',
    caption: 'Private Jeep Safari at Pench National Park',
    dest: 'Khajuraho',
    image:
      'https://images.unsplash.com/photo-1561731216-c3a4d99437d5?auto=format&fit=crop&w=800&q=80',
  },
];

const BLOG_STORIES = [
  {
    tag: 'INDIA TRAVEL GUIDE',
    title: 'First-Timer Golden Triangle Guide: Delhi, Agra & Jaipur',
    excerpt:
      'Plan the ideal 5-to-7 day route linking IGI Airport arrival, Taj Mahal sunrise entry, and Jaipur royal palaces.',
    body: 'Start in New Delhi with an airport meet-and-greet and Indian tourist eSIM setup. Dedicate Day 1–2 to Humayun Tomb and Old Delhi, travel via Yamuna Expressway for Taj Mahal sunrise in Agra, and continue through Fatehpur Sikri to Jaipur. IndiaCompanion coordinates your hotel, multilingual guide, and chauffeur under one central Booking ID.',
    image:
      'https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=800&q=80',
    service: 'COMPLETE_TOURIST_PACKAGE',
  },
  {
    tag: 'SAFETY & ARRIVAL',
    title: 'International Arrival Safety, eSIM & 112 Emergency Guide',
    excerpt:
      'Essential arrival checklist for foreign visitors: verified airport transfers, connectivity kits, and instant 112 help.',
    body: 'Avoid unverified terminal touts by booking pre-scheduled airport pickup with live vehicle registration and driver photo inside your Tourist Dashboard. Keep India’s unified 112 emergency dialer accessible offline and use opt-in GPS sharing only when needed.',
    image:
      'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=800&q=80',
    service: 'COMPLETE_TOURIST_PACKAGE',
  },
  {
    tag: 'MULTILINGUAL GUIDES',
    title: 'Choosing a Certified Multilingual Guide in India',
    excerpt:
      'Why Ministry-verified guides in French, German, Spanish, Italian, and Japanese transform monument visits.',
    body: 'Historical context, skip-line monument logistics, and authentic local food walks require a licensed specialist who speaks your language fluently. IndiaCompanion assigns verified guides with confirmed schedules and transparent daily coordination.',
    image:
      'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=800&q=80',
    service: 'PROFESSIONAL_TOURIST_GUIDE',
  },
  {
    tag: 'LUXURY STAYS',
    title: 'Heritage Palace Hotels vs Boutique Havelis Across India',
    excerpt:
      'Compare 5-star palace hospitality in Delhi, Agra, and Jaipur with intimate courtyard havelis.',
    body: 'Whether you prefer iconic heritage palaces with Taj views or boutique courtyard properties, IndiaCompanion verifies partner room availability before confirmation and keeps your booking price snapshot locked.',
    image:
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
    service: 'PREMIUM_LUXURY_EXPERIENCE',
  },
];

const HERO_SLIDES = [
  {
    eyebrow: 'NORTH INDIA · HISTORY AND CULTURE',
    title: 'The Classic Golden Triangle',
    subtitle:
      'Tailor-made journeys for international travelers visiting Delhi, Agra, and Jaipur — coordinated end-to-end under one central Booking ID.',
    image:
      'https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=1800&q=80',
    ctaService: 'COMPLETE_TOURIST_PACKAGE',
  },
  {
    eyebrow: 'INDIA · WILDLIFE AND SAFARI',
    title: 'Experience the Wildlife of India',
    subtitle:
      'Private guided safaris across Ranthambore, Bandhavgarh, and Gir with certified naturalists, verified lodges, and executive transfers.',
    image: '/images/wildlife-safari.jpg',
    ctaService: 'PROFESSIONAL_TOURIST_GUIDE',
  },
  {
    eyebrow: 'PALACE HOSPITALITY & CHAUFFEUR FLEET',
    title: 'Premium Luxury Package',
    subtitle:
      'White-glove VIP arrival pickup, 5-star heritage palaces, personal travel assistant, and priority 24/7 concierge support.',
    image:
      'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1800&q=80',
    ctaService: 'PREMIUM_LUXURY_EXPERIENCE',
  },
];

const REGION_DESTINATIONS = {
  'North India': [
    {
      name: 'Explore Delhi',
      subtitle: 'Capital Heritage & Old Delhi',
      dest: 'Delhi',
      image:
        'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Explore Uttar Pradesh',
      subtitle: 'Taj Mahal, Agra Fort & Varanasi',
      dest: 'Agra',
      image:
        'https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Explore Rajasthan',
      subtitle: 'Jaipur Pink City & Royal Palaces',
      dest: 'Jaipur',
      image:
        'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Explore Himachal Pradesh',
      subtitle: 'Shimla, Dharamshala & Mountain Valleys',
      dest: 'Shimla',
      image:
        'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Explore Ladakh',
      subtitle: 'High-Altitude Monasteries & Lakes',
      dest: 'Leh',
      image:
        'https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Explore Punjab',
      subtitle: 'Amritsar Golden Temple Heritage',
      dest: 'Amritsar',
      image:
        'https://images.unsplash.com/photo-1514222134-b57cbb8ce073?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Explore Uttarakhand',
      subtitle: 'Rishikesh, Haridwar & Himalayan Foothills',
      dest: 'Rishikesh',
      image:
        'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Explore Kashmir',
      subtitle: 'Srinagar Dal Lake & Alpine Meadows',
      dest: 'Srinagar',
      image:
        'https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&w=800&q=80',
    },
  ],
  'South India': [
    {
      name: 'Explore Kerala',
      subtitle: 'Alleppey Backwaters & Tea Hills',
      dest: 'Kochi',
      image:
        'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Explore Tamil Nadu',
      subtitle: 'Mahabalipuram & Temple Architecture',
      dest: 'Chennai',
      image:
        'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Explore Karnataka',
      subtitle: 'Hampi Ruins & Mysore Palace',
      dest: 'Mysore',
      image:
        'https://images.unsplash.com/photo-1600100397608-f010f423b971?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Explore Pondicherry',
      subtitle: 'French Quarter & Coastal Promenade',
      dest: 'Pondicherry',
      image:
        'https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=800&q=80',
    },
  ],
  'Central India': [
    {
      name: 'Explore Madhya Pradesh',
      subtitle: 'Khajuraho Temples & Tiger Reserves',
      dest: 'Khajuraho',
      image:
        'https://images.unsplash.com/photo-1561731216-c3a4d99437d5?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Explore Bandhavgarh',
      subtitle: 'Royal Bengal Tiger Safaris',
      dest: 'Bandhavgarh',
      image:
        'https://images.unsplash.com/photo-1549366021-9f761d450615?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Explore Orchha',
      subtitle: 'Bundela Palaces & Riverfront Cenotaphs',
      dest: 'Orchha',
      image:
        'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Explore Gwalior',
      subtitle: 'Hilltop Fortress & Classical Music',
      dest: 'Gwalior',
      image:
        'https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=800&q=80',
    },
  ],
  'West India': [
    {
      name: 'Explore Mumbai',
      subtitle: 'Gateway of India & Art Deco Heritage',
      dest: 'Mumbai',
      image:
        'https://images.unsplash.com/photo-1529253355930-ddbe423a2ac7?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Explore Udaipur',
      subtitle: 'Lake Pichola & Mewar Palaces',
      dest: 'Udaipur',
      image:
        'https://images.unsplash.com/photo-1589308078059-be1415eab4c3?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Explore Goa',
      subtitle: 'Portuguese Heritage & Coastal Retreats',
      dest: 'Goa',
      image:
        'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Explore Gujarat',
      subtitle: 'Rann of Kutch & Gir Asiatic Lions',
      dest: 'Ahmedabad',
      image:
        'https://images.unsplash.com/photo-1549366021-9f761d450615?auto=format&fit=crop&w=800&q=80',
    },
  ],
  'East India': [
    {
      name: 'Explore Kolkata',
      subtitle: 'Victoria Memorial & Colonial Quarter',
      dest: 'Kolkata',
      image:
        'https://images.unsplash.com/photo-1558431382-27e303142255?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Explore Darjeeling',
      subtitle: 'Himalayan Tea Estates & Toy Train',
      dest: 'Darjeeling',
      image:
        'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Explore Bodh Gaya',
      subtitle: 'Sacred Buddhist Pilgrimage Circuit',
      dest: 'Bodh Gaya',
      image:
        'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Explore Odisha',
      subtitle: 'Konark Sun Temple & Puri Coast',
      dest: 'Bhubaneswar',
      image:
        'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=800&q=80',
    },
  ],
  'Northeast India': [
    {
      name: 'Explore Assam',
      subtitle: 'Kaziranga Wildlife & Brahmaputra',
      dest: 'Guwahati',
      image:
        'https://images.unsplash.com/photo-1561731216-c3a4d99437d5?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Explore Meghalaya',
      subtitle: 'Living Root Bridges & Waterfalls',
      dest: 'Shillong',
      image:
        'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Explore Sikkim',
      subtitle: 'Gangtok Monasteries & Kanchenjunga',
      dest: 'Gangtok',
      image:
        'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Explore Arunachal',
      subtitle: 'Tawang Monastery & Alpine Passes',
      dest: 'Tawang',
      image:
        'https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=800&q=80',
    },
  ],
};

const TRAVEL_THEMES = [
  {
    title: 'Luxury Tours',
    desc: '5-star palaces, luxury chauffeur fleet & private guides',
    image:
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
    service: 'PREMIUM_LUXURY_EXPERIENCE',
    destinations: 'Delhi, Agra, Jaipur',
  },
  {
    title: 'Wildlife & Safari Tours',
    desc: 'National parks, tiger reserves & expert naturalists',
    image:
      'https://images.unsplash.com/photo-1549366021-9f761d450615?auto=format&fit=crop&w=800&q=80',
    service: 'COMPLETE_TOURIST_PACKAGE',
    destinations: 'Jaipur, Ranthambore, Agra',
  },
  {
    title: 'Cultural Heritage Tours',
    desc: 'Historic forts, spice bazaars & living traditions',
    image:
      'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=800&q=80',
    service: 'PROFESSIONAL_TOURIST_GUIDE',
    destinations: 'Delhi, Agra, Jaipur',
  },
  {
    title: 'Pilgrimages & Spiritual Tours',
    desc: 'Sacred river ghats, rituals & inner calm',
    image:
      'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=800&q=80',
    service: 'PROFESSIONAL_TOURIST_GUIDE',
    destinations: 'Varanasi, Rishikesh, Delhi',
  },
  {
    title: 'Golden Triangle Packages',
    desc: 'Delhi, Agra and Jaipur on a seamless private circuit',
    image:
      'https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=800&q=80',
    service: 'COMPLETE_TOURIST_PACKAGE',
    destinations: 'Delhi, Agra, Jaipur',
  },
  {
    title: 'Hiking & Trekking Tours',
    desc: 'Himalayan trails, soft adventure & mountain stays',
    image:
      'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=800&q=80',
    service: 'COMPLETE_TOURIST_PACKAGE',
    destinations: 'Shimla, Rishikesh, Delhi',
  },
  {
    title: 'Beaches & Backwaters',
    desc: 'Coastal escapes, tranquil houseboats & relaxed journeys',
    image:
      'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=800&q=80',
    service: 'COMPLETE_TOURIST_PACKAGE',
    destinations: 'Kochi, Goa, Mumbai',
  },
  {
    title: 'Hill Stations',
    desc: 'Cool mountain retreats, tea valleys & scenic views',
    image:
      'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=800&q=80',
    service: 'COMPLETE_TOURIST_PACKAGE',
    destinations: 'Darjeeling, Shimla, Delhi',
  },
  {
    title: 'Nature & Landscapes',
    desc: 'Highland lakes, valleys & remarkable natural scenery',
    image:
      'https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=800&q=80',
    service: 'COMPLETE_TOURIST_PACKAGE',
    destinations: 'Leh, Srinagar, Delhi',
  },
];

const HANDPICKED_JOURNEYS = [
  {
    days: '5 DAYS',
    title: 'Classic Golden Triangle: Delhi, Agra & Jaipur',
    destinations: 'Delhi, Agra, Jaipur',
    serviceCode: 'COMPLETE_TOURIST_PACKAGE',
    image:
      'https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=800&q=80',
  },
  {
    days: '7 DAYS',
    title: 'Complete Professional Heritage & Culinary Trail',
    destinations: 'Delhi, Agra, Jaipur',
    serviceCode: 'PROFESSIONAL_TOURIST_GUIDE',
    image:
      'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=800&q=80',
  },
  {
    days: '8 DAYS',
    title: 'Royal Rajasthan Palaces & Varanasi Spiritual Tour',
    destinations: 'Delhi, Jaipur, Udaipur, Varanasi',
    serviceCode: 'PROFESSIONAL_TOURIST_GUIDE',
    image:
      'https://images.unsplash.com/photo-1589308078059-be1415eab4c3?auto=format&fit=crop&w=800&q=80',
  },
  {
    days: '6 DAYS',
    title: 'VIP Taj Mahal & Five-Star Palace Luxury Escape',
    destinations: 'Delhi, Agra, Jaipur',
    serviceCode: 'PREMIUM_LUXURY_EXPERIENCE',
    image:
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
  },
];

const FAQS = [
  {
    q: 'Is IndiaCompanion exclusively for international visitors?',
    a: 'Yes. Every itinerary, multilingual guide, airport meet-and-greet, SIM/eSIM kit, and 24/7 emergency coordination workflow is built specifically for foreign tourists visiting India.',
  },
  {
    q: 'How does the central Booking ID work?',
    a: 'Once you configure and pay for your package, IndiaCompanion generates one central Booking ID (e.g. IC-2026-XXXXXX) linking your hotel, verified guide, driver, live vehicle tracking, daily itinerary, invoices, and support.',
  },
  {
    q: 'Are historical booking prices protected if package prices change later?',
    a: 'Yes. Every confirmed booking and invoice permanently stores a price snapshot of your main service and selected add-ons.',
  },
  {
    q: 'How do I reach police or emergency assistance in India?',
    a: 'Every dashboard includes a prominent SOS panel with a direct tel:112 link that dials Indian Police/Emergency services natively without needing login or backend connectivity.',
  },
];

export default function HomePage() {
  const {
    services,
    servicesLoading: loading,
    servicesError,
    reloadCatalog: loadData,
    guides,
    hotels,
  } = useTripCart();
  const [reviews, setReviews] = useState([]);
  const [openFaq, setOpenFaq] = useState(0);

  const [heroIdx, setHeroIdx] = useState(0);
  const [activeRegion, setActiveRegion] = useState('North India');
  const [selectedMonth, setSelectedMonth] = useState('October');
  const [selectedDuration, setSelectedDuration] = useState(DURATIONS[1]);
  const [activeStory, setActiveStory] = useState(null);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [helpDrawerOpen, setHelpDrawerOpen] = useState(false);
  const [showPlanner, setShowPlanner] = useState(false);
  const plannerSentinelRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    api
      .get('/catalog/reviews')
      .then((res) => {
        if (mounted) setReviews(res.data.reviews || []);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (showPlanner) return;
    if (window.location.hash === '#plan-your-trip') {
      setShowPlanner(true);
      return;
    }
    const el = plannerSentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShowPlanner(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShowPlanner(true);
          obs.disconnect();
        }
      },
      { rootMargin: '500px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [showPlanner]);

  // Auto-rotate the 3 hero images every 5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const getServicePrice = (code) => {
    const found = services.find((s) => s.code === code);
    return found ? `USD ${found.basePrice.toLocaleString()}` : 'View Tariff';
  };

  const currentHero = HERO_SLIDES[heroIdx];
  const regionCards = REGION_DESTINATIONS[activeRegion] || [];

  return (
    <div id="top" className="bg-[#FAF8F5]">
      {/* 1. Editorial Hero Card + Quick Configurator */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8">
        <div className="relative rounded-3xl overflow-hidden shadow-xl min-h-[420px] sm:min-h-[460px] flex items-center bg-[#0B1D3A]">
          {HERO_SLIDES.map((slide, idx) => (
            <img
              key={slide.title}
              src={slide.image}
              alt={slide.title}
              loading={idx === 0 ? 'eager' : 'lazy'}
              decoding="async"
              fetchPriority={idx === 0 ? 'high' : 'low'}
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${heroIdx === idx ? 'opacity-100' : 'opacity-0'
                }`}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B1D3A]/85 via-[#0B1D3A]/40 to-transparent" />

          <div className="relative z-10 p-5 sm:p-10 max-w-xl">
            <div className="bg-[#0B1D3A]/90 backdrop-blur-md rounded-2xl p-6 sm:p-8 border border-[#C59B43]/35 text-[#FAF8F5] shadow-2xl">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C59B43] flex items-center gap-1.5">
                <Globe2 className="w-3.5 h-3.5" />
                {currentHero.eyebrow}
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold leading-tight mt-2.5">
                {currentHero.title}
              </h1>
              <p className="mt-3 text-xs sm:text-sm text-slate-200 leading-relaxed">
                {currentHero.subtitle}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  to={`/plan-your-trip?service=${currentHero.ctaService}`}
                  className="px-5 py-2.5 rounded-full bg-[#C59B43] hover:bg-[#d6ad54] text-[#0B1D3A] font-bold text-xs uppercase tracking-wide transition shadow"
                >
                  Plan Your Trip
                </Link>
                <a
                  href="#services"
                  className="px-5 py-2.5 rounded-full border border-white/40 hover:border-[#C59B43] text-white font-semibold text-xs uppercase tracking-wide inline-flex items-center gap-1.5 transition"
                >
                  Three Official Services <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* Slide Dots */}
          <div className="absolute bottom-4 right-6 z-10 flex items-center gap-2">
            {HERO_SLIDES.map((s, idx) => (
              <button
                key={s.title}
                onClick={() => setHeroIdx(idx)}
                aria-label={`Slide ${idx + 1}`}
                className={`h-2 rounded-full transition-all ${heroIdx === idx ? 'w-7 bg-[#C59B43]' : 'w-2 bg-white/60 hover:bg-white'
                  }`}
              />
            ))}
          </div>
        </div>

        {/* 2. 4-Column Trust Badges Strip */}
        <div className="mt-6 bg-white rounded-2xl border border-[#E2D6C3] shadow-sm px-5 py-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: ShieldCheck,
              title: 'Verified Foreign Concierge',
              desc: 'Serving international travelers across Delhi, Agra, Jaipur & India.',
            },
            {
              icon: Headphones,
              title: 'Speak to a Real Specialist',
              desc: 'Plan & travel with certified multilingual guides & 24/7 support.',
            },
            {
              icon: Lock,
              title: 'Secure USD Payments',
              desc: 'Backend-calculated tariffs, GST invoices & price-locked snapshots.',
            },
            {
              icon: Compass,
              title: 'Live Tracking & 112 SOS',
              desc: 'GPS cab telemetry, interactive map & instant 112 emergency dialer.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-[#EFE8DC] text-[#0B1D3A] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-[#C59B43]" />
                </div>
                <div>
                  <p className="font-semibold text-sm text-[#0B1D3A]">{item.title}</p>
                  <p className="text-xs text-slate-600 mt-0.5 leading-snug">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Strictly Three Official Main Services (Compact Cards) */}
      <section id="services" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-3xl border border-[#E2D6C3] p-6 sm:p-8 shadow-sm">

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-[360px] rounded-2xl bg-[#EFE8DC] animate-pulse" />
              ))}
            </div>
          ) : services.length === 0 ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center space-y-3">
              <p className="text-sm font-semibold text-[#0B1D3A]">
                {servicesError || 'Official services are initializing.'}
              </p>
              <button
                type="button"
                onClick={loadData}
                className="px-4 py-2 rounded-xl bg-[#0B1D3A] text-white text-xs font-semibold hover:bg-[#152E56]"
              >
                Retry Loading Services
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {services.slice(0, 3).map((srv, idx) => (
                <div
                  key={srv._id}
                  className={`rounded-2xl overflow-hidden bg-[#FAF8F5] border flex flex-col shadow-sm hover:shadow-lg transition ${idx === 2 ? 'border-[#C59B43] ring-1 ring-[#C59B43]/30' : 'border-[#E2D6C3]'
                    }`}
                >
                  <div className="relative h-40 overflow-hidden">
                    <img
                      src={srv.images?.[0]}
                      alt={srv.name}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-3 left-3 bg-[#0B1D3A]/90 text-[#C59B43] text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                      Official Service {idx + 1}
                    </div>
                    <div className="absolute bottom-2.5 right-2.5 bg-[#FAF8F5]/95 text-[#0B1D3A] px-3 py-1 rounded-xl shadow text-right">
                      <span className="text-[9px] uppercase tracking-wider block text-slate-500">
                        Starting from
                      </span>
                      <span className="font-serif text-base font-bold">
                        ${srv.basePrice}{' '}
                        <span className="text-[11px] font-sans font-normal text-slate-600">
                          / {srv.pricingUnit.replace('per_', '')}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col">
                    <h3 className="font-serif text-xl font-bold text-[#0B1D3A] leading-snug">
                      {srv.name}
                    </h3>
                    <p className="text-xs font-semibold text-[#C59B43] mt-0.5 line-clamp-1">
                      {srv.tagline}
                    </p>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed line-clamp-2">
                      {srv.description}
                    </p>

                    <div className="mt-3 space-y-1 flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Included in Package
                      </p>
                      {(srv.features || []).map((feat) => (
                        <div key={feat} className="flex items-start gap-1.5 text-xs text-[#0B1D3A]">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#C59B43] shrink-0 mt-0.5" />
                          <span className="leading-snug">{feat}</span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#E2D6C3]">
                      <p className="text-[11px] text-slate-500 mb-2 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#C59B43]" />
                        Customizable with optional add-ons
                      </p>
                      <Link
                        to={`/plan-your-trip?service=${srv.code}`}
                        className="w-full py-2.5 px-4 rounded-xl bg-[#0B1D3A] hover:bg-[#152E56] text-[#FAF8F5] font-semibold text-xs flex items-center justify-center gap-2 transition"
                      >
                        {srv.ctaLabel} <ArrowRight className="w-3.5 h-3.5 text-[#C59B43]" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. Travel India by Region (with Region Filter Tabs) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-3xl border border-[#E2D6C3] p-6 sm:p-8 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#C59B43]">
            Explore India
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#0B1D3A] mt-1">
            Travel India by Region
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1.5 max-w-2xl">
            Start from our signature Golden Triangle (Delhi, Agra, Jaipur) or extend your private
            itinerary across Rajasthan, Kerala, Ladakh, and beyond.
          </p>

          {/* Region Pills */}
          <div className="mt-5 p-1.5 rounded-2xl bg-[#FAF8F5] border border-[#E2D6C3] flex flex-wrap gap-1.5">
            {Object.keys(REGION_DESTINATIONS).map((region) => {
              const active = activeRegion === region;
              return (
                <button
                  key={region}
                  type="button"
                  onClick={() => setActiveRegion(region)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${active
                    ? 'bg-[#0B1D3A] text-white shadow'
                    : 'text-[#0B1D3A] hover:bg-[#EFE8DC]'
                    }`}
                >
                  {region}
                </button>
              );
            })}
          </div>

          {/* 4-Column Region Image Grid */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {regionCards.map((card) => (
              <Link
                key={card.name}
                to={`/plan-your-trip?service=COMPLETE_TOURIST_PACKAGE&destinations=${encodeURIComponent(
                  card.dest
                )}`}
                className="relative h-44 rounded-2xl overflow-hidden group shadow-sm"
              >
                <img
                  src={card.image}
                  alt={card.name}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B1D3A]/90 via-[#0B1D3A]/20 to-transparent" />
                <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                  <h3 className="font-serif font-bold text-base leading-tight">{card.name}</h3>
                  <p className="text-[11px] text-slate-200 mt-0.5 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#C59B43]" /> {card.subtitle}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Travel India By Themes (9-Card Grid) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-3xl border border-[#E2D6C3] p-6 sm:p-8 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#C59B43]">
            Choose Your Travel Style
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#0B1D3A] mt-1">
            Travel India By Themes
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1.5 max-w-2xl">
            Select your preferred journey style to pre-configure one of our three official
            services with tailored guides and add-ons.
          </p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {TRAVEL_THEMES.map((theme) => (
              <Link
                key={theme.title}
                to={`/plan-your-trip?service=${theme.service}&destinations=${encodeURIComponent(
                  theme.destinations
                )}`}
                className="rounded-2xl overflow-hidden border border-[#E2D6C3] bg-[#FAF8F5] hover:border-[#C59B43] hover:shadow-md transition group"
              >
                <div className="h-44 overflow-hidden">
                  <img
                    src={theme.image}
                    alt={theme.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                </div>
                <div className="p-4">
                  <h3 className="font-serif font-bold text-base text-[#0B1D3A]">{theme.title}</h3>
                  <p className="text-xs text-slate-600 mt-0.5">{theme.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Handpicked Journeys (Featured Tours) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-3xl border border-[#E2D6C3] p-6 sm:p-8 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#C59B43]">
            Featured Tours
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#0B1D3A] mt-1">
            Handpicked Journeys
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1.5 max-w-2xl">
            Start with one of our most requested international itineraries, then customize hotels,
            multilingual guides, and add-ons before booking.
          </p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {HANDPICKED_JOURNEYS.map((tour) => (
              <div
                key={tour.title}
                className="rounded-2xl overflow-hidden border border-[#E2D6C3] bg-[#FAF8F5] flex flex-col justify-between shadow-sm hover:shadow-md transition"
              >
                <div>
                  <div className="h-44 overflow-hidden">
                    <img
                      src={tour.image}
                      alt={tour.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#C59B43]">
                      {tour.days}
                    </span>
                    <h3 className="font-serif font-bold text-base text-[#0B1D3A] mt-1 leading-snug">
                      {tour.title}
                    </h3>
                  </div>
                </div>
                <div className="px-4 pb-4 pt-2 border-t border-[#E2D6C3]/60">
                  <p className="text-[11px] text-slate-500">Starts From</p>
                  <p className="font-serif text-lg font-bold text-[#0B1D3A] mb-3">
                    {getServicePrice(tour.serviceCode)}
                  </p>
                  <Link
                    to={`/plan-your-trip?service=${tour.serviceCode}&destinations=${encodeURIComponent(
                      tour.destinations
                    )}`}
                    className="block w-full text-center py-2.5 rounded-full bg-[#0B1D3A] hover:bg-[#152E56] text-white text-xs font-semibold transition"
                  >
                    Plan This Tour
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Seasonal Planning (Travel By Month & Duration) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-[#EFE8DC]/75 rounded-3xl border border-[#E2D6C3] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Travel By Month */}
          <div className="bg-white rounded-2xl border border-[#E2D6C3] p-6 shadow-sm flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#C59B43] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" /> Seasonal Planning
              </span>
              <h2 className="font-serif text-2xl font-bold text-[#0B1D3A] mt-1">
                Travel By Month
              </h2>
              <div className="mt-4 grid grid-cols-3 gap-2.5">
                {MONTHS.map((month) => {
                  const active = selectedMonth === month;
                  return (
                    <button
                      key={month}
                      type="button"
                      onClick={() => setSelectedMonth(month)}
                      className={`py-2 px-3 rounded-xl text-xs font-semibold border transition ${active
                        ? 'bg-[#0B1D3A] text-white border-[#0B1D3A] shadow'
                        : 'bg-white text-[#0B1D3A] border-[#E2D6C3] hover:border-[#C59B43]'
                        }`}
                    >
                      {month}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-[#EFE8DC] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-600">{SEASONAL_TIPS[selectedMonth]}</span>
              <Link
                to={`/plan-your-trip?month=${encodeURIComponent(selectedMonth)}&days=${selectedDuration.days}`}
                className="font-bold text-[#0B1D3A] hover:text-[#C59B43] whitespace-nowrap"
              >
                Plan {selectedMonth} →
              </Link>
            </div>
          </div>

          {/* Travel By Duration */}
          <div className="bg-white rounded-2xl border border-[#E2D6C3] p-6 shadow-sm flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#C59B43] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> Plan Your Pace
              </span>
              <h2 className="font-serif text-2xl font-bold text-[#0B1D3A] mt-1">
                Travel By Duration
              </h2>
              <div className="mt-4 grid grid-cols-3 gap-2.5">
                {DURATIONS.map((dur) => {
                  const active = selectedDuration.label === dur.label;
                  return (
                    <button
                      key={dur.label}
                      type="button"
                      onClick={() => setSelectedDuration(dur)}
                      className={`py-2 px-2.5 rounded-xl text-xs font-semibold border transition ${active
                        ? 'bg-[#0B1D3A] text-white border-[#0B1D3A] shadow'
                        : 'bg-white text-[#0B1D3A] border-[#E2D6C3] hover:border-[#C59B43]'
                        }`}
                    >
                      {dur.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-[#EFE8DC] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-600">
                Selected: <strong>{selectedMonth}</strong> • <strong>{selectedDuration.label}</strong>
              </span>
              <Link
                to={`/plan-your-trip?month=${encodeURIComponent(selectedMonth)}&days=${selectedDuration.days}`}
                className="px-4 py-1.5 rounded-full bg-[#0B1D3A] text-white font-semibold hover:bg-[#152E56]"
              >
                Plan {selectedDuration.days}-Day Trip →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 8. What Sets Us Apart */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-3xl border border-[#E2D6C3] p-6 sm:p-8 shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
            <div className="lg:pr-6 lg:border-r lg:border-[#EFE8DC]">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#C59B43]">
                What Sets Us Apart
              </span>
              <h2 className="font-serif text-2xl font-bold text-[#0B1D3A] mt-1 leading-snug">
                Travel India. Planned with Coordination.
              </h2>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                Every arrival, hotel check-in, verified guide, cab trip, and SOS alert is linked
                through one central Booking ID.
              </p>
              <a
                href="#services"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#0B1D3A] hover:text-[#C59B43] mt-4"
              >
                See why travelers choose IndiaCompanion →
              </a>
            </div>

            <div className="lg:border-r lg:border-[#EFE8DC] lg:pr-6">
              <div className="w-10 h-10 rounded-xl bg-[#EFE8DC] text-[#0B1D3A] flex items-center justify-center mb-3">
                <Award className="w-5 h-5 text-[#C59B43]" />
              </div>
              <p className="font-serif text-xl font-bold text-[#0B1D3A]">3 Official Services</p>
              <p className="text-xs font-semibold text-[#C59B43] mt-0.5">Clear Tariff Structure</p>
              <p className="text-xs text-slate-600 mt-1.5">
                Transparent USD pricing, backend-verified taxes, and immutable booking snapshots.
              </p>
            </div>

            <div className="lg:border-r lg:border-[#EFE8DC] lg:pr-6">
              <div className="w-10 h-10 rounded-xl bg-[#EFE8DC] text-[#0B1D3A] flex items-center justify-center mb-3">
                <Users className="w-5 h-5 text-[#C59B43]" />
              </div>
              <p className="font-serif text-xl font-bold text-[#0B1D3A]">6+ Languages</p>
              <p className="text-xs font-semibold text-[#C59B43] mt-0.5">
                Ministry-Verified Guides
              </p>
              <p className="text-xs text-slate-600 mt-1.5">
                English, French, German, Spanish, Italian &amp; Japanese specialists matched to you.
              </p>
            </div>

            <div>
              <div className="w-10 h-10 rounded-xl bg-[#EFE8DC] text-[#0B1D3A] flex items-center justify-center mb-3">
                <Headphones className="w-5 h-5 text-[#C59B43]" />
              </div>
              <p className="font-serif text-xl font-bold text-[#0B1D3A]">24/7 Protection</p>
              <p className="text-xs font-semibold text-[#C59B43] mt-0.5">
                Live GPS &amp; 112 SOS
              </p>
              <p className="text-xs text-slate-600 mt-1.5">
                Real-time driver tracking, support chat, and offline-ready 112 emergency access.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 9. Guest Experiences: What Our Travelers Say */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-3xl border border-[#E2D6C3] p-6 sm:p-8 shadow-sm">
          <div className="text-center max-w-xl mx-auto mb-6">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#C59B43]">
              Guest Experiences
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#0B1D3A] mt-1">
              What Our Travelers Say
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Verified reviews linked directly to completed IndiaCompanion bookings.
            </p>
          </div>

          {reviews.length === 0 ? (
            <div className="bg-[#FAF8F5] rounded-2xl p-6 border border-[#E2D6C3] text-center text-sm text-slate-600">
              Verified traveler reviews appear here as trips complete.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {reviews.slice(0, 3).map((r) => (
                <div
                  key={r._id}
                  className="rounded-2xl border border-[#E2D6C3] bg-[#FAF8F5] p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div>
                        <p className="font-semibold text-sm text-[#0B1D3A]">{r.touristName}</p>
                        <p className="text-xs text-slate-500">
                          {r.touristCountry || 'International Guest'}
                        </p>
                      </div>
                      <span className="text-[10px] uppercase font-bold px-2.5 py-1 rounded-full bg-white border border-[#E2D6C3] text-[#0B1D3A]">
                        {r.targetType}
                      </span>
                    </div>
                    <p className="text-xs text-[#C59B43] font-bold mb-2">{'★'.repeat(r.rating)}</p>
                    {r.title && (
                      <p className="font-semibold text-xs text-[#0B1D3A] mb-1">{r.title}</p>
                    )}
                    <p className="text-xs text-slate-600 leading-relaxed">{r.comment}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#E2D6C3] flex items-center justify-between text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1 font-semibold text-green-700">
                      <ShieldCheck className="w-3.5 h-3.5" /> Verified Booking
                    </span>
                    <span>{new Date(r.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 10. Captured Across India: Travel Moments from Our Guests */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-3xl border border-[#E2D6C3] p-6 sm:p-8 shadow-sm">
          <div className="text-center max-w-xl mx-auto mb-6">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#C59B43]">
              Captured Across India
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#0B1D3A] mt-1">
              Travel Moments from Our Guests
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Real moments shared by travellers exploring India with IndiaCompanion.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {TRAVEL_MOMENTS.map((m) => (
              <Link
                key={m.caption}
                to={`/plan-your-trip?service=COMPLETE_TOURIST_PACKAGE&destinations=${encodeURIComponent(m.dest)}`}
                className="relative h-56 rounded-2xl overflow-hidden group block"
              >
                <img
                  src={m.image}
                  alt={m.caption}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B1D3A]/90 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#C59B43]">
                    {m.country}
                  </span>
                  <p className="font-semibold text-xs sm:text-sm mt-0.5">{m.caption}</p>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => setGalleryOpen(true)}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#0B1D3A] hover:bg-[#152E56] text-white text-xs font-bold uppercase tracking-wider transition shadow"
            >
              View Gallery
            </button>
          </div>
        </div>
      </section>

      {/* 11. Stories & Advice: Travel Blog */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-3xl border border-[#E2D6C3] p-6 sm:p-8 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#C59B43]">
            Stories &amp; Advice
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#0B1D3A] mt-1">
            India Travel Guides &amp; Blog
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Route ideas, arrival safety tips, and practical insights for foreign visitors.
          </p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {BLOG_STORIES.map((story) => (
              <div
                key={story.title}
                className="rounded-2xl border border-[#E2D6C3] bg-[#FAF8F5] overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="h-40 overflow-hidden">
                    <img
                      src={story.image}
                      alt={story.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#C59B43]">
                      {story.tag}
                    </span>
                    <h3 className="font-serif font-bold text-sm text-[#0B1D3A] mt-1 leading-snug">
                      {story.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1.5 line-clamp-3">{story.excerpt}</p>
                  </div>
                </div>
                <div className="px-4 pb-4">
                  <button
                    type="button"
                    onClick={() => setActiveStory(story)}
                    className="text-xs font-bold text-[#0B1D3A] hover:text-[#C59B43] inline-flex items-center gap-1"
                  >
                    Read Story →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 12. Travel India With Locals: Meet Our Travel Team */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-3xl border border-[#E2D6C3] p-6 sm:p-8 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#C59B43]">
              Travel India With Locals
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#0B1D3A] mt-1">
              Meet Our Verified Travel Team
            </h2>
            <div className="mt-5 flex flex-wrap gap-5">
              {guides.slice(0, 3).map((g) => (
                <div key={g._id} className="text-center">
                  <img
                    src={g.profilePhoto}
                    alt={g.name}
                    loading="lazy"
                    decoding="async"
                    className="w-20 h-20 rounded-full object-cover border-2 border-[#C59B43] mx-auto shadow-sm"
                  />
                  <p className="text-xs font-bold text-[#0B1D3A] mt-2">{g.name}</p>
                  <p className="text-[11px] text-slate-500">
                    {(g.languages || []).slice(0, 2).join(', ')}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <p className="text-sm text-slate-600 leading-relaxed">
              Get practical guidance from our India-based certified multilingual guides, operations
              coordinators, and 24/7 emergency responders before and throughout your journey.
            </p>
            <div className="flex flex-wrap gap-4 text-xs font-semibold text-[#0B1D3A]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#C59B43]" /> Ministry-verified guides
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#C59B43]" /> Personalized itinerary
                coordination
              </span>
            </div>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/plan-your-trip"
                className="px-5 py-2.5 rounded-full bg-[#0B1D3A] hover:bg-[#152E56] text-white text-xs font-bold uppercase tracking-wider transition"
              >
                Plan Your Trip →
              </Link>
              <Link
                to="/guides"
                className="px-5 py-2.5 rounded-full border border-[#0B1D3A] text-[#0B1D3A] hover:bg-[#EFE8DC] text-xs font-bold uppercase tracking-wider transition"
              >
                Browse All Guides →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 13. How IndiaCompanion Works (Central Booking ID) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="text-center max-w-2xl mx-auto mb-6">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#C59B43]">
            One Central Booking ID
          </span>
          <h2 className="font-serif text-3xl font-bold text-[#0B1D3A] mt-1.5">
            How Your India Journey Is Coordinated
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              step: '01',
              title: 'Select Official Service',
              desc: 'Pick one of our 3 official packages tailored for international travelers.',
            },
            {
              step: '02',
              title: 'Customize Add-ons & Pay',
              desc: 'Add hotel upgrades, SIM card, monument tickets, or SUV with clear USD tax breakdown.',
            },
            {
              step: '03',
              title: 'Pre-Arrival Assignment',
              desc: 'We assign verified hotel, multilingual guide, and chauffeur under your Booking ID.',
            },
            {
              step: '04',
              title: 'Live Map & 112 Safety',
              desc: 'Track live cab arrival, follow daily itinerary stops, and access instant SOS 112.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="bg-white rounded-2xl p-5 border border-[#E2D6C3] shadow-sm"
            >
              <span className="font-serif text-2xl font-bold text-[#C59B43]">{item.step}</span>
              <h3 className="font-serif text-lg font-bold text-[#0B1D3A] mt-2">{item.title}</h3>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 8. Verified Guides & Partner Hotels */}
      <section className="bg-[#0B1D3A] text-[#FAF8F5] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div>
            <div className="flex items-center justify-between mb-5">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-[#C59B43]">
                  Multilingual Experts
                </span>
                <h2 className="font-serif text-2xl font-bold mt-1">Verified Tourist Guides</h2>
              </div>
              <Link to="/guides" className="text-xs font-semibold text-[#C59B43] hover:underline">
                View All Guides →
              </Link>
            </div>
            <div className="space-y-3">
              {guides.slice(0, 3).map((g) => (
                <div
                  key={g._id}
                  className="bg-[#152E56] rounded-2xl p-4 border border-white/10 flex items-center gap-4"
                >
                  <img
                    src={g.profilePhoto}
                    alt={g.name}
                    loading="lazy"
                    decoding="async"
                    className="w-14 h-14 rounded-xl object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h3 className="font-serif font-bold text-base truncate">{g.name}</h3>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#C59B43]">
                        <Star className="w-3.5 h-3.5 fill-[#C59B43]" /> {g.rating}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 flex items-center gap-1.5 mt-0.5">
                      <Languages className="w-3.5 h-3.5 text-[#C59B43]" />
                      {(g.languages || []).join(', ')}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5 truncate">{g.bio}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-5">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-[#C59B43]">
                  Verified Hospitality &amp; Fleet
                </span>
                <h2 className="font-serif text-2xl font-bold mt-1">
                  Partner Hotels &amp; Transfers
                </h2>
              </div>
              <Link to="/hotels" className="text-xs font-semibold text-[#C59B43] hover:underline">
                Browse Hotels →
              </Link>
            </div>
            <div className="space-y-3">
              {hotels.slice(0, 3).map((h) => (
                <div
                  key={h._id}
                  className="bg-[#152E56] rounded-2xl p-4 border border-white/10 flex items-center gap-4"
                >
                  <img
                    src={h.photos?.[0]}
                    alt={h.name}
                    loading="lazy"
                    decoding="async"
                    className="w-14 h-14 rounded-xl object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h3 className="font-serif font-bold text-base truncate">{h.name}</h3>
                      <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-[#C59B43]/20 text-[#C59B43] font-bold">
                        {h.category.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 flex items-center gap-1.5 mt-0.5">
                      <Building2 className="w-3.5 h-3.5 text-[#C59B43]" /> {h.city} • Verified Partner
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
                      <Car className="w-3.5 h-3.5 text-[#C59B43]" /> Private AC transfer available
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 14B. Plan Your Trip Interactive Section (Lazy-loaded near viewport) */}
      <div ref={plannerSentinelRef}>
        {showPlanner ? (
          <Suspense
            fallback={
              <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="h-72 rounded-3xl bg-[#EFE8DC] animate-pulse" />
              </div>
            }
          >
            <PlanYourTripSection />
          </Suspense>
        ) : (
          <div id="plan-your-trip" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="h-72 rounded-3xl bg-[#EFE8DC]/70 border border-[#E2D6C3] flex items-center justify-center text-sm text-slate-600">
              Loading Trip Planner...
            </div>
          </div>
        )}
      </div>

      {/* 15. Safety & Direct 112 Emergency Banner */}
      <section id="safety" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-red-600 text-white flex items-center justify-center shrink-0">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-red-950">
                Tourist Safety &amp; Instant 112 Emergency Access
              </h3>
              <p className="text-xs sm:text-sm text-red-900 mt-1 max-w-2xl">
                Dial Indian Police &amp; Emergency Services directly via 112 anytime without login
                or backend dependency, or share live GPS coordinates with explicit permission.
              </p>
            </div>
          </div>
          <a
            href="tel:112"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm shadow shrink-0"
          >
            <PhoneCall className="w-4 h-4" /> Direct Call 112
          </a>
        </div>
      </section>

      {/* 16. Helpful Answers: Frequently Asked Questions */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        <div className="bg-white rounded-3xl border border-[#E2D6C3] p-6 sm:p-8 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#C59B43]">
              Helpful Answers
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#0B1D3A] mt-1">
              Frequently Asked Questions About India Tours
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
              Clear answers to common questions about planning a private international journey
              through IndiaCompanion.
            </p>
            <Link
              to="/plan-your-trip"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#0B1D3A] hover:text-[#C59B43] mt-4"
            >
              Still have a question? Plan Your Trip or Contact Concierge →
            </Link>
          </div>

          <div className="lg:col-span-7 space-y-2.5">
            {FAQS.map((f, i) => (
              <div
                key={f.q}
                className="bg-[#FAF8F5] rounded-2xl border border-[#E2D6C3] overflow-hidden"
              >
                <button
                  onClick={() => setOpenFaq(openFaq === i ? -1 : i)}
                  className="w-full px-5 py-3.5 text-left font-semibold text-sm text-[#0B1D3A] flex items-center justify-between"
                >
                  <span>{f.q}</span>
                  {openFaq === i ? (
                    <ChevronUp className="w-4 h-4 text-[#C59B43]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </button>
                {openFaq === i && (
                  <div className="px-5 pb-3.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {f.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Blog Story Reader Modal */}
      {activeStory && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-[#E2D6C3]">
            <div className="h-48 relative">
              <img
                src={activeStory.image}
                alt={activeStory.title}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => setActiveStory(null)}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-[#0B1D3A] text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#C59B43]">
                {activeStory.tag}
              </span>
              <h3 className="font-serif text-xl font-bold text-[#0B1D3A]">{activeStory.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{activeStory.body}</p>
              <div className="pt-3 flex justify-end gap-2">
                <button
                  onClick={() => setActiveStory(null)}
                  className="px-4 py-2 rounded-xl border border-[#E2D6C3] text-xs font-semibold"
                >
                  Close
                </button>
                <Link
                  to={`/plan-your-trip?service=${activeStory.service}`}
                  className="px-4 py-2 rounded-xl bg-[#0B1D3A] text-white text-xs font-semibold"
                >
                  Plan Related Service →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Guest Moments Gallery Modal */}
      {galleryOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[85vh] overflow-y-auto p-6 shadow-2xl border border-[#E2D6C3] space-y-4">
            <div className="flex items-center justify-between border-b border-[#EFE8DC] pb-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#C59B43]">
                  Captured Across India
                </span>
                <h3 className="font-serif text-xl font-bold text-[#0B1D3A]">
                  IndiaCompanion Guest Gallery
                </h3>
              </div>
              <button
                onClick={() => setGalleryOpen(false)}
                className="w-8 h-8 rounded-full bg-[#EFE8DC] text-[#0B1D3A] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {TRAVEL_MOMENTS.map((m) => (
                <div
                  key={m.caption}
                  className="rounded-2xl overflow-hidden border border-[#E2D6C3] bg-[#FAF8F5]"
                >
                  <img src={m.image} alt={m.caption} loading="lazy" decoding="async" className="w-full h-44 object-cover" />
                  <div className="p-3">
                    <span className="text-[10px] font-bold uppercase text-[#C59B43]">
                      {m.country}
                    </span>
                    <p className="text-xs font-semibold text-[#0B1D3A] mt-0.5">{m.caption}</p>
                    <Link
                      to={`/plan-your-trip?service=COMPLETE_TOURIST_PACKAGE&destinations=${encodeURIComponent(
                        m.dest
                      )}`}
                      className="inline-block mt-2 text-[11px] font-bold text-[#0B1D3A] hover:text-[#C59B43]"
                    >
                      Plan {m.dest} Trip →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Floating Need Help? Side Tab & Drawer */}
      <button
        type="button"
        onClick={() => setHelpDrawerOpen(!helpDrawerOpen)}
        className="fixed right-0 top-1/2 -translate-y-1/2 z-40 bg-[#0B1D3A] hover:bg-[#152E56] text-[#FAF8F5] px-2.5 py-4 rounded-l-xl shadow-lg border border-r-0 border-[#C59B43]/50 text-xs font-bold tracking-wide"
        style={{ writingMode: 'vertical-rl' }}
      >
        Need Help?
      </button>

      {helpDrawerOpen && (
        <div className="fixed right-4 bottom-20 z-50 w-72 bg-white rounded-2xl border border-[#C59B43] shadow-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-serif font-bold text-base text-[#0B1D3A]">
              24/7 Tourist Concierge
            </h4>
            <button onClick={() => setHelpDrawerOpen(false)}>
              <X className="w-4 h-4 text-slate-500" />
            </button>
          </div>
          <p className="text-xs text-slate-600">
            Immediate safety &amp; trip planning links for foreign visitors in India:
          </p>
          <div className="space-y-2 text-xs font-semibold">
            <a
              href="tel:112"
              className="flex items-center gap-2 w-full px-3.5 py-2.5 rounded-xl bg-red-600 text-white"
            >
              <PhoneCall className="w-4 h-4" /> Call Indian Police (112)
            </a>
            <a
              href="tel:+911140001122"
              className="flex items-center gap-2 w-full px-3.5 py-2.5 rounded-xl bg-[#EFE8DC] text-[#0B1D3A]"
            >
              <Headphones className="w-4 h-4 text-[#C59B43]" /> 24/7 Concierge Line
            </a>
            <Link
              to="/plan-your-trip"
              className="block text-center w-full px-3.5 py-2.5 rounded-xl bg-[#0B1D3A] text-white"
            >
              Plan Your Trip &amp; Book
            </Link>
          </div>
        </div>
      )}

      {/* Floating Back-to-Top Button */}
      <a
        href="#top"
        aria-label="Back to top"
        className="fixed bottom-5 left-5 z-40 w-10 h-10 rounded-full bg-[#0B1D3A] hover:bg-[#152E56] text-[#C59B43] shadow-lg flex items-center justify-center border border-[#C59B43]/40 transition"
      >
        <ArrowUp className="w-4 h-4" />
      </a>
    </div>
  );
}
