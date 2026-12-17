const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const { ROLES, OFFICIAL_SERVICE_CODES } = require('../config/constants');
const User = require('../models/User');
const Tourist = require('../models/Tourist');
const Service = require('../models/Service');
const OptionalAddon = require('../models/OptionalAddon');
const Destination = require('../models/Destination');
const Airport = require('../models/Airport');
const Partner = require('../models/Partner');
const Hotel = require('../models/Hotel');
const { buildAirportHotels } = require('./airportHotelsData');
const Guide = require('../models/Guide');
const Vehicle = require('../models/Vehicle');
const Driver = require('../models/Driver');
const Booking = require('../models/Booking');
const BookingService = require('../models/BookingService');
const BookingAddon = require('../models/BookingAddon');
const ServiceTask = require('../models/ServiceTask');
const Itinerary = require('../models/Itinerary');
const Trip = require('../models/Trip');
const Payment = require('../models/Payment');
const Invoice = require('../models/Invoice');
const Review = require('../models/Review');

async function seedDatabase({ silent = false } = {}) {
  const log = silent ? () => {} : console.log;

  // 1. Seed the EXACTLY 3 Official Main Services
  const officialServices = [
    {
      code: OFFICIAL_SERVICE_CODES.COMPLETE_TOURIST_PACKAGE,
      name: 'Economic Package',
      slug: 'economic-package',
      tagline: 'Essential India travel coordination with pickup, stay assistance & sightseeing',
      description:
        'Budget-friendly India journey with airport pickup & drop-off, hotel booking assistance, AC/Non-AC transport, tour guide, sightseeing, and 24/7 emergency support.',
      ctaLabel: 'Configure Economic Package',
      basePrice: 1290,
      pricingUnit: 'per_booking',
      currency: 'USD',
      displayOrder: 1,
      features: [
        'Airport pickup and drop-off.',
        'Hotel booking assistance.',
        'Comfortable AC & Non-AC transportation.',
        'Tour guide.',
        'Sightseeing of selected tourist destinations.',
        'Emergency assistance & 24/7 customer support.',
      ],
      images: [
        'https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=1200&q=80',
      ],
      availability: {
        isAvailable: true,
        maxDailyBookings: 40,
        supportedCircuits: ['Golden Triangle', 'Delhi-Agra-Jaipur', 'Rajasthan Heritage'],
      },
      checklistTemplate: [
        { key: 'arrival_pickup', label: 'Airport/station pickup completed', order: 1 },
        { key: 'hotel_coordination', label: 'Hotel coordination completed', order: 2 },
        { key: 'guide_assigned', label: 'Guide assigned', order: 3 },
        { key: 'vehicle_assigned', label: 'Private vehicle assigned', order: 4 },
        { key: 'sightseeing_delivered', label: 'Sightseeing itinerary delivered', order: 5 },
        { key: 'final_departure', label: 'Final airport transfer completed', order: 6 },
      ],
      isActive: true,
    },
    {
      code: OFFICIAL_SERVICE_CODES.PROFESSIONAL_TOURIST_GUIDE,
      name: 'Professional Package',
      slug: 'professional-package',
      tagline: 'Language-specific tour guide, hotel services & comfortable AC car circuit',
      description:
        'Professionally guided India tour with airport & railway pickup/drop-off, hotel services, comfortable AC transport, language-specific guide, and 24/7 support.',
      ctaLabel: 'Configure Professional Package',
      basePrice: 1790,
      pricingUnit: 'per_booking',
      currency: 'USD',
      displayOrder: 2,
      features: [
        'Airport & Railway pickup and drop-off.',
        'Hotel services.',
        'Comfortable AC transportation.',
        'Language-specific tour guide.',
        '24/7 customer support during the tour.',
        'Emergency assistance.',
      ],
      images: [
        'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1200&q=80',
      ],
      availability: {
        isAvailable: true,
        maxDailyBookings: 35,
        supportedCircuits: ['Golden Triangle', 'Delhi-Agra-Jaipur', 'Rajasthan Heritage'],
      },
      checklistTemplate: [
        { key: 'arrival_pickup', label: 'Airport/station pickup completed', order: 1 },
        { key: 'hotel_coordination', label: 'Hotel coordination completed', order: 2 },
        { key: 'guide_assigned', label: 'Multilingual guide assigned', order: 3 },
        { key: 'vehicle_assigned', label: 'Executive vehicle assigned', order: 4 },
        { key: 'sightseeing_delivered', label: 'Guided sightseeing itinerary delivered', order: 5 },
        { key: 'final_departure', label: 'Final airport transfer completed', order: 6 },
      ],
      isActive: true,
    },
    {
      code: OFFICIAL_SERVICE_CODES.PREMIUM_LUXURY_EXPERIENCE,
      name: 'Premium Luxury Package',
      slug: 'premium-luxury-package',
      tagline: 'VIP airport concierge, luxury chauffeur vehicle & luxury stays',
      description:
        'Curated VIP journey with luxury hotel accommodation, premium chauffeur-driven vehicle, dedicated professional guide, fine dining assistance, and 24/7 support.',
      ctaLabel: 'Plan Luxury Experience',
      basePrice: 2850,
      pricingUnit: 'per_booking',
      currency: 'USD',
      displayOrder: 3,
      features: [
        'VIP airport pickup and drop-off.',
        'Luxury hotel accommodation.',
        'Premium chauffeur-driven vehicle.',
        'Dedicated professional tour guide.',
        'Fine dining assistance.',
        'Personalized and 24/7 customer support.',
        'Emergency coordination support.',
      ],
      images: [
        'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80',
      ],
      availability: {
        isAvailable: true,
        maxDailyBookings: 15,
        supportedCircuits: ['Golden Triangle', 'Royal Rajasthan', 'Delhi-Agra-Jaipur'],
      },
      checklistTemplate: [
        { key: 'luxury_vehicle_assigned', label: 'Luxury vehicle assigned', order: 1 },
        { key: 'premium_pickup_completed', label: 'Premium airport pickup completed', order: 2 },
        { key: 'dedicated_guide_assigned', label: 'Dedicated guide assigned', order: 3 },
        { key: 'travel_assistant_assigned', label: 'Travel assistant assigned', order: 4 },
        { key: 'itinerary_delivered', label: 'Customized itinerary delivered', order: 5 },
        {
          key: 'fine_dining_reserved',
          label: 'Fine-dining reservations completed',
          order: 6,
          conditionalOnAddonCategory: 'sightseeing',
        },
        {
          key: 'shopping_escort',
          label: 'Shopping assistance delivered',
          order: 7,
          conditionalOnAddonCategory: 'sightseeing',
        },
        { key: 'priority_support_active', label: 'Priority support available', order: 8 },
      ],
      isActive: true,
    },
  ];

  const serviceDocs = {};
  for (const s of officialServices) {
    const doc = await Service.findOneAndUpdate({ code: s.code }, s, {
      upsert: true,
      new: true,
    });
    serviceDocs[s.code] = doc;
  }

  // 2. Seed Optional Add-ons linked strictly to the 3 official services
  const addonsData = [
    {
      name: 'Five-Star Palace Hotel Upgrade',
      slug: 'five-star-palace-hotel-upgrade',
      category: 'accommodation',
      description: 'Upgrade your stay to a verified 5-star heritage palace property with curated suites.',
      image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
      price: 220,
      pricingUnit: 'per_night',
      applicableServices: [
        OFFICIAL_SERVICE_CODES.COMPLETE_TOURIST_PACKAGE,
        OFFICIAL_SERVICE_CODES.PROFESSIONAL_TOURIST_GUIDE,
        OFFICIAL_SERVICE_CODES.PREMIUM_LUXURY_EXPERIENCE,
      ],
      isOnePerBooking: true,
      maxQuantity: 1,
    },
    {
      name: 'Additional Hotel Night',
      slug: 'additional-hotel-night',
      category: 'accommodation',
      description: 'Extend your stay with an extra verified hotel night including daily breakfast.',
      image: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=800&q=80',
      price: 140,
      pricingUnit: 'per_night',
      applicableServices: [
        OFFICIAL_SERVICE_CODES.COMPLETE_TOURIST_PACKAGE,
        OFFICIAL_SERVICE_CODES.PROFESSIONAL_TOURIST_GUIDE,
        OFFICIAL_SERVICE_CODES.PREMIUM_LUXURY_EXPERIENCE,
      ],
      isOnePerBooking: false,
      maxQuantity: 10,
    },
    {
      name: 'Early Check-In & Late Checkout',
      slug: 'early-checkin-late-checkout',
      category: 'accommodation',
      description: 'Guaranteed 9:00 AM early check-in and 6:00 PM late checkout for long-haul flights.',
      image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
      price: 75,
      pricingUnit: 'per_booking',
      applicableServices: [
        OFFICIAL_SERVICE_CODES.COMPLETE_TOURIST_PACKAGE,
        OFFICIAL_SERVICE_CODES.PROFESSIONAL_TOURIST_GUIDE,
        OFFICIAL_SERVICE_CODES.PREMIUM_LUXURY_EXPERIENCE,
      ],
      isOnePerBooking: true,
      maxQuantity: 1,
    },
    {
      name: 'Luxury SUV Fleet Upgrade',
      slug: 'luxury-suv-fleet-upgrade',
      category: 'transportation',
      description: 'Upgrade transport to a spacious chauffeur-driven luxury SUV with Wi-Fi & refreshments.',
      image: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=800&q=80',
      price: 85,
      pricingUnit: 'per_day',
      applicableServices: [
        OFFICIAL_SERVICE_CODES.COMPLETE_TOURIST_PACKAGE,
        OFFICIAL_SERVICE_CODES.PROFESSIONAL_TOURIST_GUIDE,
      ],
      isOnePerBooking: true,
      maxQuantity: 1,
    },
    {
      name: 'Private AC Sedan for Guide Day',
      slug: 'private-ac-sedan-for-guide',
      category: 'transportation',
      description: 'Add a dedicated air-conditioned sedan with verified driver alongside your guide.',
      image: 'https://images.unsplash.com/photo-1550355291-bbee04a92027?auto=format&fit=crop&w=800&q=80',
      price: 65,
      pricingUnit: 'per_vehicle',
      applicableServices: [OFFICIAL_SERVICE_CODES.PROFESSIONAL_TOURIST_GUIDE],
      isOnePerBooking: false,
      maxQuantity: 5,
    },
    {
      name: 'Extra Airport Transfer',
      slug: 'extra-airport-transfer',
      category: 'transportation',
      description: 'Additional private chauffeur transfer between hotel and airport or railway station.',
      image: 'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&w=800&q=80',
      price: 55,
      pricingUnit: 'per_vehicle',
      applicableServices: [
        OFFICIAL_SERVICE_CODES.COMPLETE_TOURIST_PACKAGE,
        OFFICIAL_SERVICE_CODES.PROFESSIONAL_TOURIST_GUIDE,
        OFFICIAL_SERVICE_CODES.PREMIUM_LUXURY_EXPERIENCE,
      ],
      isOnePerBooking: false,
      maxQuantity: 4,
    },
    {
      name: 'Additional Guide Hours',
      slug: 'additional-guide-hours',
      category: 'guide',
      description: 'Extend your certified multilingual guide schedule for evening markets or dining.',
      image: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=800&q=80',
      price: 25,
      pricingUnit: 'per_hour',
      applicableServices: [
        OFFICIAL_SERVICE_CODES.COMPLETE_TOURIST_PACKAGE,
        OFFICIAL_SERVICE_CODES.PROFESSIONAL_TOURIST_GUIDE,
        OFFICIAL_SERVICE_CODES.PREMIUM_LUXURY_EXPERIENCE,
      ],
      isOnePerBooking: false,
      maxQuantity: 8,
    },
    {
      name: 'Monument & Museum Skip-Line Tickets',
      slug: 'monument-museum-tickets',
      category: 'sightseeing',
      description: 'Pre-arranged official foreign-visitor entry tickets for Taj Mahal, Red Fort, Amber Fort & museums.',
      image: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=800&q=80',
      price: 45,
      pricingUnit: 'per_person',
      applicableServices: [
        OFFICIAL_SERVICE_CODES.COMPLETE_TOURIST_PACKAGE,
        OFFICIAL_SERVICE_CODES.PROFESSIONAL_TOURIST_GUIDE,
        OFFICIAL_SERVICE_CODES.PREMIUM_LUXURY_EXPERIENCE,
      ],
      isOnePerBooking: false,
      maxQuantity: 10,
    },
    {
      name: 'Private Photography & Heritage Walk',
      slug: 'private-photography-heritage-walk',
      category: 'sightseeing',
      description: 'Curated sunrise photography session at Taj Mahal or Old Delhi spice & haveli lanes.',
      image: 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=800&q=80',
      price: 120,
      pricingUnit: 'per_booking',
      applicableServices: [
        OFFICIAL_SERVICE_CODES.COMPLETE_TOURIST_PACKAGE,
        OFFICIAL_SERVICE_CODES.PROFESSIONAL_TOURIST_GUIDE,
        OFFICIAL_SERVICE_CODES.PREMIUM_LUXURY_EXPERIENCE,
      ],
      isOnePerBooking: false,
      maxQuantity: 3,
    },
    {
      name: 'Curated Fine-Dining & Culinary Experience',
      slug: 'curated-fine-dining-experience',
      category: 'sightseeing',
      description: 'Reserved table at landmark Indian heritage restaurants with sommelier & escort.',
      image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
      price: 95,
      pricingUnit: 'per_person',
      applicableServices: [
        OFFICIAL_SERVICE_CODES.COMPLETE_TOURIST_PACKAGE,
        OFFICIAL_SERVICE_CODES.PROFESSIONAL_TOURIST_GUIDE,
        OFFICIAL_SERVICE_CODES.PREMIUM_LUXURY_EXPERIENCE,
      ],
      isOnePerBooking: false,
      maxQuantity: 10,
    },
    {
      name: 'Indian Tourist eSIM & Connectivity Kit',
      slug: 'indian-tourist-sim-card-assistance',
      category: 'travel_assistance',
      description: 'Pre-verified Indian tourist SIM/eSIM activation assistance right upon airport arrival.',
      image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80',
      price: 25,
      pricingUnit: 'per_person',
      applicableServices: [
        OFFICIAL_SERVICE_CODES.COMPLETE_TOURIST_PACKAGE,
        OFFICIAL_SERVICE_CODES.PROFESSIONAL_TOURIST_GUIDE,
        OFFICIAL_SERVICE_CODES.PREMIUM_LUXURY_EXPERIENCE,
      ],
      isOnePerBooking: true,
      maxQuantity: 1,
    },
    {
      name: 'VIP Airport Fast-Track & Luggage Porter',
      slug: 'airport-fast-track-luggage-assistance',
      category: 'travel_assistance',
      description: 'Dedicated meet-and-assist porter and priority immigration/baggage coordination where operationally available.',
      image: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=800&q=80',
      price: 85,
      pricingUnit: 'per_person',
      applicableServices: [
        OFFICIAL_SERVICE_CODES.COMPLETE_TOURIST_PACKAGE,
        OFFICIAL_SERVICE_CODES.PROFESSIONAL_TOURIST_GUIDE,
        OFFICIAL_SERVICE_CODES.PREMIUM_LUXURY_EXPERIENCE,
      ],
      isOnePerBooking: true,
      maxQuantity: 1,
    },
  ];

  const addonDocs = [];
  for (const a of addonsData) {
    const doc = await OptionalAddon.findOneAndUpdate({ slug: a.slug }, a, {
      upsert: true,
      new: true,
    });
    addonDocs.push(doc);
  }

  // 3. Seed Destinations (Golden Triangle) & Airports
  const destinationsData = [
    {
      name: 'Red Fort & Old Delhi Heritage Quarter',
      slug: 'red-fort-delhi',
      city: 'Delhi',
      state: 'Delhi NCT',
      circuit: 'Golden Triangle',
      description: 'UNESCO Mughal citadel, Jama Masjid, and guided Chandni Chowk rickshaw heritage trail.',
      highlights: ['Red Fort', 'Jama Masjid', 'Humayun Tomb', 'Qutub Minar'],
      images: ['https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=1000&q=80'],
      coordinates: { lat: 28.6562, lng: 77.241 },
      estimatedVisitHours: 3,
    },
    {
      name: "Humayun's Tomb & Lutyens' New Delhi",
      slug: 'humayuns-tomb-delhi',
      city: 'Delhi',
      state: 'Delhi NCT',
      circuit: 'Golden Triangle',
      description: '16th-century Persian-inspired Mughal garden tomb and India Gate ceremonial avenue.',
      highlights: ["Humayun's Tomb", 'India Gate', 'Lotus Temple'],
      images: ['https://images.unsplash.com/photo-1592639296346-560c37a0f711?auto=format&fit=crop&w=1000&q=80'],
      coordinates: { lat: 28.5933, lng: 77.2507 },
      estimatedVisitHours: 2.5,
    },
    {
      name: 'Taj Mahal Sunrise & Agra Fort',
      slug: 'taj-mahal-agra',
      city: 'Agra',
      state: 'Uttar Pradesh',
      circuit: 'Golden Triangle',
      description: 'Iconic white marble mausoleum at sunrise paired with the imperial red sandstone Agra Fort.',
      highlights: ['Taj Mahal', 'Agra Fort', 'Mehtab Bagh'],
      images: ['https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=1000&q=80'],
      coordinates: { lat: 27.1751, lng: 78.0421 },
      estimatedVisitHours: 3.5,
    },
    {
      name: 'Amber Fort & Pink City Palaces',
      slug: 'amber-fort-jaipur',
      city: 'Jaipur',
      state: 'Rajasthan',
      circuit: 'Golden Triangle',
      description: 'Hilltop Rajput fortress, Hawa Mahal facade, and City Palace astronomical observatory.',
      highlights: ['Amber Fort', 'Hawa Mahal', 'City Palace', 'Jantar Mantar'],
      images: ['https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1000&q=80'],
      coordinates: { lat: 26.9855, lng: 75.8513 },
      estimatedVisitHours: 4,
    },
    {
      name: 'Hawa Mahal & Royal Bazaar Walk',
      slug: 'hawa-mahal-jaipur',
      city: 'Jaipur',
      state: 'Rajasthan',
      circuit: 'Golden Triangle',
      description: 'Palace of Winds and curated artisan gemstone & block-print textile walk.',
      highlights: ['Hawa Mahal', 'Johari Bazaar', 'City Palace'],
      images: ['https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1000&q=80'],
      coordinates: { lat: 26.9239, lng: 75.8267 },
      estimatedVisitHours: 2.5,
    },
  ];
  for (const d of destinationsData) {
    await Destination.findOneAndUpdate({ slug: d.slug }, d, { upsert: true, new: true });
  }


  const airportsData = [
    {
      code: 'DEL',
      name: 'Indira Gandhi International Airport (IGI)',
      city: 'Delhi',
      type: 'airport',
      coordinates: { lat: 28.5562, lng: 77.1000 },
    },
    {
      code: 'BOM',
      name: 'Chhatrapati Shivaji Maharaj International Airport',
      city: 'Mumbai',
      type: 'airport',
      coordinates: { lat: 19.0896, lng: 72.8656 },
    },
    {
      code: 'MAA',
      name: 'Chennai International Airport',
      city: 'Chennai',
      type: 'airport',
      coordinates: { lat: 12.9941, lng: 80.1709 },
    },
    {
      code: 'BLR',
      name: 'Kempegowda International Airport',
      city: 'Bengaluru',
      type: 'airport',
      coordinates: { lat: 13.1986, lng: 77.7066 },
    },
    {
      code: 'HYD',
      name: 'Rajiv Gandhi International Airport',
      city: 'Hyderabad',
      type: 'airport',
      coordinates: { lat: 17.2403, lng: 78.4294 },
    },
    {
      code: 'COK',
      name: 'Cochin International Airport',
      city: 'Kochi',
      type: 'airport',
      coordinates: { lat: 10.1520, lng: 76.4019 },
    },
    {
      code: 'CCU',
      name: 'Netaji Subhas Chandra Bose International Airport',
      city: 'Kolkata',
      type: 'airport',
      coordinates: { lat: 22.6547, lng: 88.4467 },
    },
    {
      code: 'GOI',
      name: 'Goa International Airport (Dabolim)',
      city: 'Goa',
      type: 'airport',
      coordinates: { lat: 15.3808, lng: 73.8314 },
    },
    {
      code: 'GOX',
      name: 'Manohar International Airport (Mopa)',
      city: 'Goa',
      type: 'airport',
      coordinates: { lat: 15.7443, lng: 73.8606 },
    },
  ];

  for (const ap of airportsData) {
    await Airport.findOneAndUpdate({ code: ap.code }, ap, { upsert: true, new: true });
  }

  // 4. Seed Users across all roles
  const defaultPassHash = await bcrypt.hash('Password123!', 10);

  async function upsertUser({ email, fullName, role, callingCode = '+91', phone = '9811000000' }) {
    return User.findOneAndUpdate(
      { email },
      {
        fullName,
        email,
        passwordHash: defaultPassHash,
        role,
        callingCode,
        phone,
        emailVerified: true,
        isActive: true,
      },
      { upsert: true, new: true }
    );
  }

  const superAdmin = await upsertUser({
    email: 'superadmin@indiacompanion.com',
    fullName: 'Vikramaditya Rao (Super Admin)',
    role: ROLES.SUPER_ADMIN,
    phone: '9811000001',
  });
  const adminUser = await upsertUser({
    email: 'admin@indiacompanion.com',
    fullName: 'Ananya Sharma (Operations Admin)',
    role: ROLES.ADMIN,
    phone: '9811000002',
  });
  const opsUser = await upsertUser({
    email: 'ops@indiacompanion.com',
    fullName: 'Rohan Mehta (Operations)',
    role: ROLES.OPERATIONS,
    phone: '9811000003',
  });
  const supportUser = await upsertUser({
    email: 'support@indiacompanion.com',
    fullName: 'Priya Nair (Customer Support)',
    role: ROLES.CUSTOMER_SUPPORT,
    phone: '9811000004',
  });
  const emergencyUser = await upsertUser({
    email: 'emergency@indiacompanion.com',
    fullName: 'Capt. Arjun Singh (Emergency Response)',
    role: ROLES.EMERGENCY_SUPPORT,
    phone: '9811000005',
  });
  const hotelPartnerUser = await upsertUser({
    email: 'partner@tajheritage.example',
    fullName: 'Meera Kapoor (Hotel Partner)',
    role: ROLES.HOTEL_PARTNER,
    phone: '9811000006',
  });

  const guideUser1 = await upsertUser({
    email: 'guide.aarav@indiacompanion.com',
    fullName: 'Aarav Kulkarni',
    role: ROLES.GUIDE,
    phone: '9811000007',
  });
  const guideUser2 = await upsertUser({
    email: 'guide.camille@indiacompanion.com',
    fullName: 'Devika Rathore',
    role: ROLES.GUIDE,
    phone: '9811000008',
  });
  const driverUser1 = await upsertUser({
    email: 'driver.rajesh@indiacompanion.com',
    fullName: 'Rajesh Chauhan',
    role: ROLES.DRIVER,
    phone: '9811223344',
  });
  const touristUser = await upsertUser({
    email: 'elena.rossi@example.com',
    fullName: 'Elena Rossi',
    role: ROLES.TOURIST,
    callingCode: '+39',
    phone: '3478123456',
  });

  const touristProfile = await Tourist.findOneAndUpdate(
    { userId: touristUser._id },
    {
      userId: touristUser._id,
      fullName: 'Elena Rossi',
      countryOfResidence: 'Italy',
      nationality: 'Italian',
      callingCode: '+39',
      phone: '3478123456',
      preferredLanguage: 'Italian',
      defaultTravelersCount: 2,
      preferredDestinations: ['Delhi', 'Agra', 'Jaipur'],
      hotelPreference: 'luxury',
      budgetRange: { min: 2000, max: 6000, currency: 'USD' },
      emergencyContact: {
        name: 'Marco Rossi',
        relationship: 'Spouse',
        callingCode: '+39',
        phone: '3489001122',
        email: 'marco.rossi@example.com',
      },
    },
    { upsert: true, new: true }
  );

  // 5. Seed Partner & Verified Hotels across 5 categories
  const partner = await Partner.findOneAndUpdate(
    { email: 'partner@tajheritage.example' },
    {
      name: 'Royal Heritage Hospitality Group',
      type: 'hotel',
      contactName: 'Meera Kapoor',
      email: 'partner@tajheritage.example',
      phone: '+91 11 4000 5000',
      city: 'Delhi',
      userId: hotelPartnerUser._id,
      status: 'verified',
    },
    { upsert: true, new: true }
  );

  const hotelsData = [
    {
      name: 'The Imperial Heritage New Delhi',
      category: 'five_star',
      city: 'Delhi',
      address: 'Janpath Lane, Connaught Place, New Delhi 110001',
      coordinates: { lat: 28.6256, lng: 77.2185 },
      rating: 4.9,
      photos: ['https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80'],
      facilities: ['Concierge', 'Airport Shuttle', 'Spa', 'Fine Dining', 'Wi-Fi'],
      roomTypes: [
        { name: 'Heritage King Room', pricePerNight: 320, maxOccupancy: 2, availableRooms: 8 },
        { name: 'Royal Viceroy Suite', pricePerNight: 640, maxOccupancy: 3, availableRooms: 3 },
      ],
      partnerId: partner._id,
      partnerStatus: 'verified',
      isVerifiedAvailability: true,
    },
    {
      name: 'Amarvilas Courtyard Agra',
      category: 'luxury',
      city: 'Agra',
      address: 'Taj East Gate Road, Agra 282001',
      coordinates: { lat: 27.1678, lng: 78.0493 },
      rating: 4.8,
      photos: ['https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80'],
      facilities: ['Taj View Terrace', 'Pool', 'Restaurant', 'Wi-Fi'],
      roomTypes: [
        { name: 'Premier Taj View Room', pricePerNight: 260, maxOccupancy: 2, availableRooms: 6 },
      ],
      partnerId: partner._id,
      partnerStatus: 'verified',
      isVerifiedAvailability: true,
    },
    {
      name: 'Rambagh Haveli Jaipur',
      category: 'premium',
      city: 'Jaipur',
      address: 'Bhawani Singh Road, Jaipur 302005',
      coordinates: { lat: 26.8982, lng: 75.8081 },
      rating: 4.7,
      photos: ['https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=900&q=80'],
      facilities: ['Courtyard Dining', 'Cultural Evening', 'Wi-Fi'],
      roomTypes: [{ name: 'Maharani Deluxe', pricePerNight: 165, maxOccupancy: 2, availableRooms: 10 }],
      partnerId: partner._id,
      partnerStatus: 'verified',
      isVerifiedAvailability: true,
    },
    {
      name: 'Haveli Residency Old Delhi',
      category: 'economy',
      city: 'Delhi',
      address: 'Civil Lines, New Delhi 110054',
      coordinates: { lat: 28.6814, lng: 77.2228 },
      rating: 4.3,
      photos: ['https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=900&q=80'],
      facilities: ['Breakfast Included', '24h Desk', 'Wi-Fi'],
      roomTypes: [{ name: 'Standard Queen', pricePerNight: 75, maxOccupancy: 2, availableRooms: 12 }],
      partnerId: partner._id,
      partnerStatus: 'verified',
      isVerifiedAvailability: true,
    },
    ...buildAirportHotels(partner._id),
  ];
  await Hotel.bulkWrite(
    hotelsData.map((h) => ({
      updateOne: {
        filter: { name: h.name },
        update: { $set: h },
        upsert: true,
      },
    }))
  );
  const sampleHotel = await Hotel.findOne({ name: hotelsData[0].name });
  const hotelDocs = sampleHotel ? [sampleHotel] : [];

  // 6. Seed Guides
  const guide1 = await Guide.findOneAndUpdate(
    { userId: guideUser1._id },
    {
      userId: guideUser1._id,
      name: 'Aarav Kulkarni',
      profilePhoto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
      bio: 'Ministry of Tourism certified historian specializing in Mughal architecture and Italian/English guided circuits.',
      languages: ['English', 'Italian', 'French'],
      qualifications: ['Ministry of Tourism License #MOT-DEL-4412', 'M.A. South Asian History'],
      experienceYears: 9,
      specializations: ['historical', 'heritage', 'cultural'],
      destinations: ['Delhi', 'Agra', 'Jaipur'],
      availability: { isAvailable: true },
      pricing: { dailyRate: 95, hourlyRate: 22, currency: 'USD' },
      rating: 4.9,
      reviewCount: 42,
      verificationStatus: 'verified',
      licenseNumber: 'MOT-DEL-4412',
    },
    { upsert: true, new: true }
  );

  await Guide.findOneAndUpdate(
    { userId: guideUser2._id },
    {
      userId: guideUser2._id,
      name: 'Devika Rathore',
      profilePhoto: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80',
      bio: 'Multilingual luxury concierge guide fluent in Spanish, German, Japanese, and English across Rajasthan & Agra.',
      languages: ['English', 'Spanish', 'German', 'Japanese'],
      qualifications: ['Certified Heritage Specialist', 'Luxury Concierge Guild'],
      experienceYears: 7,
      specializations: ['luxury', 'food', 'shopping', 'photography'],
      destinations: ['Jaipur', 'Agra', 'Delhi'],
      availability: { isAvailable: true },
      pricing: { dailyRate: 110, hourlyRate: 25, currency: 'USD' },
      rating: 4.95,
      reviewCount: 38,
      verificationStatus: 'verified',
      licenseNumber: 'MOT-RAJ-7811',
    },
    { upsert: true, new: true }
  );

  // 7. Seed Driver & Vehicle
  const vehicle1 = await Vehicle.findOneAndUpdate(
    { registrationNumber: 'DL-01-IC-8899' },
    {
      name: 'Toyota Innova Crysta Executive',
      category: 'suv',
      registrationNumber: 'DL-01-IC-8899',
      capacity: 5,
      hasAC: true,
      images: ['https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=800&q=80'],
      isAvailable: true,
      insuranceVerified: true,
      documentVerificationStatus: 'verified',
    },
    { upsert: true, new: true }
  );

  await Vehicle.findOneAndUpdate(
    { registrationNumber: 'DL-01-LX-0001' },
    {
      name: 'Mercedes-Benz E-Class Chauffeur',
      category: 'luxury_sedan',
      registrationNumber: 'DL-01-LX-0001',
      capacity: 3,
      hasAC: true,
      images: ['https://images.unsplash.com/photo-1550355291-bbee04a92027?auto=format&fit=crop&w=800&q=80'],
      isAvailable: true,
      insuranceVerified: true,
      documentVerificationStatus: 'verified',
    },
    { upsert: true, new: true }
  );

  const driver1 = await Driver.findOneAndUpdate(
    { userId: driverUser1._id },
    {
      userId: driverUser1._id,
      name: 'Rajesh Chauhan',
      callingCode: '+91',
      phone: '9811223344',
      profilePhoto: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
      languages: ['English', 'Hindi'],
      licenseNumber: 'DL-DRV-2026-9912',
      licenseVerificationStatus: 'verified',
      assignedVehicleId: vehicle1._id,
      isAvailable: true,
      rating: 4.9,
      reviewCount: 64,
    },
    { upsert: true, new: true }
  );

  vehicle1.driverId = driver1._id;
  await vehicle1.save();

  // 8. Seed a Sample Active Booking for Elena Rossi so Tourist/Guide/Driver/Admin dashboards have live data
  const sampleCode = 'IC-2026-GT1001';
  let sampleBooking = await Booking.findOne({ bookingCode: sampleCode });
  if (!sampleBooking) {
    const startDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    const endDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const mainService = serviceDocs[OFFICIAL_SERVICE_CODES.COMPLETE_TOURIST_PACKAGE];

    sampleBooking = await Booking.create({
      bookingCode: sampleCode,
      touristId: touristProfile._id,
      userId: touristUser._id,
      serviceId: mainService._id,
      serviceCode: mainService.code,
      serviceSnapshot: {
        name: mainService.name,
        basePrice: mainService.basePrice,
        pricingUnit: mainService.pricingUnit,
        currency: 'USD',
        includedFeatures: mainService.features,
      },
      travelStartDate: startDate,
      travelEndDate: endDate,
      durationDays: 5,
      travelersCount: 2,
      destinations: ['Delhi', 'Agra', 'Jaipur'],
      languagePreference: 'Italian',
      hotelPreference: 'five_star',
      arrivalDetails: {
        portType: 'airport',
        portName: 'Indira Gandhi International Airport (Terminal 3)',
        arrivalDateTime: startDate,
        flightOrTrainNumber: 'AZ-770',
        pickupInstructions: 'Meet driver at Gate 5 with IndiaCompanion placard.',
      },
      departureDetails: {
        portName: 'Indira Gandhi International Airport (Terminal 3)',
        departureDateTime: endDate,
        flightOrTrainNumber: 'AZ-771',
      },
      hotelId: hotelDocs[0]._id,
      hotelRoomType: 'Heritage King Room',
      hotelConfirmationStatus: 'confirmed',
      guideId: guide1._id,
      driverId: driver1._id,
      vehicleId: vehicle1._id,
      pricing: {
        currency: 'USD',
        mainPackagePrice: 1290,
        addonsTotal: 90,
        subtotal: 1380,
        taxRate: 0.18,
        taxAmount: 248.4,
        discountAmount: 0,
        finalAmount: 1628.4,
        paidAmount: 1628.4,
      },
      paymentStatus: 'paid',
      bookingStatus: 'services_assigned',
      timeline: [
        { event: 'BOOKING_CREATED', description: 'Booking created via IndiaCompanion.' },
        { event: 'PAYMENT_CONFIRMED', description: 'Initial payment confirmed.' },
        { event: 'RESOURCES_ASSIGNED', description: 'Verified hotel, guide, and driver assigned.' },
      ],
    });

    const bs = await BookingService.create({
      bookingId: sampleBooking._id,
      bookingCode: sampleCode,
      serviceId: mainService._id,
      serviceCode: mainService.code,
      serviceNameSnapshot: mainService.name,
      priceSnapshot: 1290,
      includedFeaturesSnapshot: mainService.features,
      paymentStatus: 'paid',
      assignedEmployeeId: guideUser1._id,
      deliveryStatus: 'assigned',
      scheduledAt: startDate,
      checklistItems: mainService.checklistTemplate.map((t) => ({
        key: t.key,
        label: t.label,
        status: ['guide_assigned', 'vehicle_assigned', 'hotel_coordination'].includes(t.key)
          ? 'completed'
          : 'pending',
      })),
      statusHistory: [{ status: 'assigned', notes: 'Guide & driver assigned.' }],
    });

    const simAddon = addonDocs.find((a) => a.slug === 'indian-tourist-sim-card-assistance');
    if (simAddon) {
      await BookingAddon.create({
        bookingId: sampleBooking._id,
        bookingCode: sampleCode,
        serviceId: mainService._id,
        addonId: simAddon._id,
        addonNameSnapshot: simAddon.name,
        categorySnapshot: simAddon.category,
        quantity: 1,
        multiplier: 2,
        unitPrice: simAddon.price,
        pricingUnit: simAddon.pricingUnit,
        taxAmount: 9,
        discountAmount: 0,
        finalAmount: 59,
        paymentStatus: 'paid',
        fulfillmentStatus: 'scheduled',
        assignedTo: opsUser._id,
      });
    }

    await ServiceTask.create({
      bookingId: sampleBooking._id,
      bookingCode: sampleCode,
      bookingServiceId: bs._id,
      taskName: 'Coordinate Terminal 3 Meet & Greet + SIM Handover',
      assignedTo: driverUser1._id,
      dueDate: startDate,
      status: 'assigned',
    });

    await Itinerary.create({
      bookingId: sampleBooking._id,
      bookingCode: sampleCode,
      days: [
        {
          dayNumber: 1,
          date: startDate,
          title: 'Day 1: Arrival & Old Delhi Heritage',
          startTime: '09:00',
          hotelPickup: 'The Imperial Heritage New Delhi',
          returnHotel: 'The Imperial Heritage New Delhi',
          mealStops: ['Karim Heritage Lunch (1:15 PM)'],
          breaks: ['Masala Chai & Refreshment Stop (4:00 PM)'],
          routeSummary: 'IGI Airport -> Hotel -> Red Fort -> Humayun Tomb -> Hotel',
          guideId: guide1._id,
          driverId: driver1._id,
          stops: [
            {
              name: 'Red Fort & Old Delhi Heritage Quarter',
              city: 'Delhi',
              category: 'sightseeing',
              coordinates: { lat: 28.6562, lng: 77.241 },
              plannedTime: '10:30',
              durationMinutes: 150,
              status: 'upcoming',
            },
            {
              name: "Humayun's Tomb & Lutyens' New Delhi",
              city: 'Delhi',
              category: 'sightseeing',
              coordinates: { lat: 28.5933, lng: 77.2507 },
              plannedTime: '14:30',
              durationMinutes: 120,
              status: 'upcoming',
            },
          ],
        },
        {
          dayNumber: 2,
          date: new Date(startDate.getTime() + 24 * 60 * 60 * 1000),
          title: 'Day 2: Agra & Taj Mahal Sunrise',
          startTime: '06:00',
          hotelPickup: 'The Imperial Heritage New Delhi',
          returnHotel: 'Amarvilas Courtyard Agra',
          mealStops: ['Agra Mughal Courtyard Lunch'],
          routeSummary: 'Delhi -> Yamuna Expressway -> Taj Mahal -> Amarvilas Hotel',
          guideId: guide1._id,
          driverId: driver1._id,
          stops: [
            {
              name: 'Taj Mahal Sunrise & Agra Fort',
              city: 'Agra',
              category: 'sightseeing',
              coordinates: { lat: 27.1751, lng: 78.0421 },
              plannedTime: '09:30',
              durationMinutes: 210,
              status: 'upcoming',
            },
          ],
        },
      ],
    });

    await Trip.create({
      bookingId: sampleBooking._id,
      bookingCode: sampleCode,
      driverId: driver1._id,
      vehicleId: vehicle1._id,
      tripType: 'arrival_pickup',
      pickupLocation: {
        name: 'Indira Gandhi International Airport (Terminal 3)',
        address: 'Arrival Gate 5, IGI Airport, New Delhi',
        lat: 28.5562,
        lng: 77.1,
      },
      dropLocation: {
        name: 'The Imperial Heritage New Delhi',
        address: 'Janpath Lane, Connaught Place, New Delhi',
        lat: 28.6256,
        lng: 77.2185,
      },
      scheduledAt: startDate,
      status: 'scheduled',
      distanceRemainingKm: 14.8,
      etaMinutes: 28,
    });

    const pay = await Payment.create({
      bookingId: sampleBooking._id,
      bookingCode: sampleCode,
      userId: touristUser._id,
      paymentType: 'initial_booking',
      gateway: 'sandbox_card',
      amount: 1628.4,
      currency: 'USD',
      taxBreakdown: { subtotal: 1380, taxRate: 0.18, taxAmount: 248.4, discountAmount: 0 },
      idempotencyKey: 'seed-ic-2026-gt1001',
      gatewayOrderId: 'sbx_ord_seed_gt1001',
      gatewayPaymentId: 'sbx_pay_seed_gt1001',
      gatewaySignatureVerified: true,
      status: 'paid',
      paidAt: new Date(),
    });

    await Invoice.create({
      invoiceNumber: 'INV-2026-GT1001',
      bookingId: sampleBooking._id,
      bookingCode: sampleCode,
      userId: touristUser._id,
      paymentId: pay._id,
      invoiceType: 'initial',
      billingDetails: {
        fullName: 'Elena Rossi',
        email: 'elena.rossi@example.com',
        countryOfResidence: 'Italy',
        nationality: 'Italian',
        phone: '+39 3478123456',
      },
      lineItems: [
        {
          label: mainService.name,
          category: 'main_service',
          quantity: 1,
          unitPrice: 1290,
          pricingUnit: 'per_booking',
          totalPrice: 1290,
        },
        {
          label: 'Indian Tourist eSIM & Connectivity Kit',
          category: 'travel_assistance',
          quantity: 2,
          unitPrice: 25,
          pricingUnit: 'per_person',
          totalPrice: 50,
        },
      ],
      currency: 'USD',
      subtotal: 1380,
      taxRate: 0.18,
      taxAmount: 248.4,
      discountAmount: 0,
      totalAmount: 1628.4,
      paidAmount: 1628.4,
      paymentStatus: 'paid',
    });

    const sampleReviews = [
      {
        bookingId: sampleBooking._id,
        bookingCode: sampleCode,
        userId: touristUser._id,
        touristId: touristProfile._id,
        touristName: 'Elena Rossi',
        touristCountry: 'Italy',
        targetType: 'guide',
        targetId: guide1._id,
        rating: 5,
        title: 'Exceptional Italian-speaking heritage guide',
        comment:
          'Aarav guided us through Old Delhi, the Taj Mahal at sunrise, and Amber Fort with deep historical insight and flawless pacing.',
        isVerifiedBooking: true,
        moderationStatus: 'approved',
      },
      {
        bookingId: sampleBooking._id,
        bookingCode: sampleCode,
        userId: touristUser._id,
        touristId: touristProfile._id,
        touristName: 'Elena Rossi',
        touristCountry: 'Italy',
        targetType: 'driver',
        targetId: driver1._id,
        rating: 5,
        title: 'Punctual airport pickup & live cab tracking',
        comment:
          'Having our Terminal 3 pickup, live vehicle tracking, and daily AC transfers coordinated under one Booking ID made India effortless.',
        isVerifiedBooking: true,
        moderationStatus: 'approved',
      },
      {
        bookingId: sampleBooking._id,
        bookingCode: sampleCode,
        userId: touristUser._id,
        touristId: touristProfile._id,
        touristName: 'Elena Rossi',
        touristCountry: 'Italy',
        targetType: 'service',
        targetId: mainService._id,
        rating: 5,
        title: 'Seamless Golden Triangle concierge',
        comment:
          'From SIM card assistance on arrival to 5-star hotel check-in and monument skip-line tickets, every detail ran like clockwork.',
        isVerifiedBooking: true,
        moderationStatus: 'approved',
      },
    ];
    for (const r of sampleReviews) {
      await Review.findOneAndUpdate(
        { bookingId: r.bookingId, userId: r.userId, targetType: r.targetType },
        r,
        { upsert: true, new: true }
      );
    }
  }

  log('IndiaCompanion seed completed successfully.');
  return {
    users: { superAdmin, adminUser, opsUser, supportUser, emergencyUser, guideUser1, driverUser1, touristUser },
    services: serviceDocs,
    addons: addonDocs,
    hotels: hotelDocs,
    guide1,
    driver1,
    vehicle1,
    sampleBooking,
  };
}

if (require.main === module) {
  connectDB()
    .then(() => seedDatabase())
    .then(() => mongoose.disconnect())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}

module.exports = { seedDatabase };
