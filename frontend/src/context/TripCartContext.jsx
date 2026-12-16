import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import api from '../api/client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const TripCartContext = createContext(null);

export function TripCartProvider({ children }) {
  const { user } = useAuth();
  const { addToast } = useToast();

  const defaultStart = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const defaultEnd = new Date(Date.now() + 12 * 86400000).toISOString().slice(0, 10);

  const [drawerOpen, setDrawerOpen] = useState(false);

  // Catalog
  const [services, setServices] = useState([]);
  const [selectedCode, setSelectedCode] = useState('COMPLETE_TOURIST_PACKAGE');
  const [addons, setAddons] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [guides, setGuides] = useState([]);
  const [airports, setAirports] = useState([]);
  const [gatewayConfig, setGatewayConfig] = useState(null);

  // Trip fields
  const [selectedRegions, setSelectedRegions] = useState([]);
  const [selectedInterests, setSelectedInterests] = useState(['Culture and Heritage']);
  const [startingCity, setStartingCity] = useState('New Delhi (IGI Airport)');
  const [endCity, setEndCity] = useState('New Delhi (IGI Airport)');
  const [destinationsText, setDestinationsText] = useState('Delhi, Agra, Jaipur');
  const [startingDate, setStartingDate] = useState(defaultStart);
  const [endDate, setEndDate] = useState(defaultEnd);
  const [travelersCount, setTravelersCount] = useState(2);
  const [tripDuration, setTripDuration] = useState('Upto 5 Days');
  const [budgetPerPerson, setBudgetPerPerson] = useState('USD 2,001 to USD 5,000');
  const [accommodationCategory, setAccommodationCategory] = useState('4 Star Premium');
  const [hotelPreference, setHotelPreference] = useState('premium');
  const [preferredHotelId, setPreferredHotelId] = useState('');
  const [preferredGuideId, setPreferredGuideId] = useState('');
  const [languagePreference, setLanguagePreference] = useState('English');
  const [arrivalPort, setArrivalPort] = useState('Indira Gandhi International Airport (Terminal 3)');
  const [arrivalFlight, setArrivalFlight] = useState('');
  const [departurePort, setDeparturePort] = useState('Indira Gandhi International Airport (Terminal 3)');
  const [specialRequirements, setSpecialRequirements] = useState('');

  // Cart & Quote
  const [cart, setCart] = useState({});
  const [discountCode, setDiscountCode] = useState('');
  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [cancellationPolicyAccepted, setCancellationPolicyAccepted] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [paying, setPaying] = useState(false);
  const [createdBooking, setCreatedBooking] = useState(null);

  useEffect(() => {
    Promise.all([
      api.get('/services'),
      api.get('/catalog/hotels'),
      api.get('/catalog/guides'),
      api.get('/catalog/airports'),
      api.get('/payments/gateway-config'),
    ])
      .then(([sRes, hRes, gRes, aRes, pRes]) => {
        setServices(sRes.data.services || []);
        setHotels(hRes.data.hotels || []);
        setGuides(gRes.data.guides || []);
        setAirports(aRes.data.airports || []);
        setGatewayConfig(pRes.data);
      })
      .catch(() => {});
  }, []);

  const currentService = useMemo(
    () => services.find((s) => s.code === selectedCode),
    [services, selectedCode]
  );

  useEffect(() => {
    if (!selectedCode) return;
    api
      .get(`/services/addons/list?serviceCode=${selectedCode}`)
      .then(({ data }) => {
        setAddons(data.addons || []);
        setCart((prev) => {
          const validIds = new Set((data.addons || []).map((a) => a._id));
          const next = {};
          for (const [id, qty] of Object.entries(prev)) {
            if (validIds.has(id)) next[id] = qty;
          }
          return next;
        });
      })
      .catch(() => {});
  }, [selectedCode]);

  useEffect(() => {
    if (!selectedCode || !startingDate || !endDate) return;
    const selectedAddons = Object.entries(cart).map(([addonId, quantity]) => ({
      addonId,
      quantity,
    }));
    let active = true;
    setQuoteLoading(true);
    api
      .post('/bookings/quote', {
        serviceCode: selectedCode,
        travelStartDate: startingDate,
        travelEndDate: endDate,
        travelersCount,
        selectedAddons,
        discountCode,
      })
      .then(({ data }) => {
        if (active) setQuote(data.quote);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setQuoteLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCode, startingDate, endDate, travelersCount, cart, discountCode]);

  const addToCart = useCallback((addon) => {
    setCart((prev) => ({
      ...prev,
      [addon._id]: addon.isOnePerBooking
        ? 1
        : Math.min(addon.maxQuantity || 10, (prev[addon._id] || 0) + 1),
    }));
  }, []);

  const updateCartQty = useCallback((addon, delta) => {
    setCart((prev) => {
      const current = prev[addon._id] || 0;
      const nextQty = current + delta;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[addon._id];
        return copy;
      }
      return {
        ...prev,
        [addon._id]: addon.isOnePerBooking ? 1 : Math.min(addon.maxQuantity || 10, nextQty),
      };
    });
  }, []);

  const removeFromCart = useCallback((addonId) => {
    setCart((prev) => {
      const copy = { ...prev };
      delete copy[addonId];
      return copy;
    });
  }, []);

  const confirmAndPay = async (navigate, simulateFailure = false) => {
    if (!user) {
      addToast('Please sign in or register as a foreign tourist to complete payment.', 'info');
      setDrawerOpen(false);
      navigate('/login?redirect=/plan-your-trip');
      return;
    }
    if (!cancellationPolicyAccepted || !termsAccepted) {
      addToast('Please accept the cancellation policy and terms before proceeding.', 'error');
      return;
    }

    setPaying(true);
    try {
      let bookingObj = createdBooking;
      if (!bookingObj) {
        const destinations = destinationsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

        const combinedNotes = [
          selectedRegions.length ? `Regions: ${selectedRegions.join(', ')}` : '',
          selectedInterests.length ? `Interests: ${selectedInterests.join(', ')}` : '',
          `Route: ${startingCity} -> ${endCity}`,
          `Budget tier: ${budgetPerPerson}`,
          specialRequirements,
        ]
          .filter(Boolean)
          .join(' | ');

        const { data: bRes } = await api.post('/bookings', {
          serviceCode: selectedCode,
          travelStartDate: startingDate,
          travelEndDate: endDate || startingDate,
          travelersCount: Number(travelersCount),
          destinations: destinations.length ? destinations : ['Delhi', 'Agra', 'Jaipur'],
          languagePreference,
          hotelPreference,
          preferredHotelId: preferredHotelId || null,
          preferredGuideId: preferredGuideId || null,
          arrivalDetails: {
            portType: 'airport',
            portName: arrivalPort,
            arrivalDateTime: `${startingDate}T10:30`,
            flightOrTrainNumber: arrivalFlight,
          },
          departureDetails: {
            portName: departurePort,
          },
          specialRequests: combinedNotes,
          selectedAddons: Object.entries(cart).map(([addonId, quantity]) => ({
            addonId,
            quantity,
          })),
          discountCode,
          cancellationPolicyAccepted,
          termsAccepted,
        });
        bookingObj = bRes.booking;
        setCreatedBooking(bookingObj);
      }

      const idempotencyKey = `pay-${bookingObj._id}-${Date.now()}`;
      const { data: initRes } = await api.post('/payments/initiate', {
        bookingId: bookingObj._id,
        paymentType: 'initial_booking',
        idempotencyKey,
      });

      const { data: verifyRes } = await api.post('/payments/verify', {
        paymentId: initRes.payment._id,
        simulateFailure,
      });

      if (verifyRes.success) {
        addToast(
          `Booking ${bookingObj.bookingCode} confirmed & paid! Invoice generated.`,
          'success'
        );
        setDrawerOpen(false);
        setCreatedBooking(null);
        setCart({});
        navigate(`/dashboard?booking=${bookingObj.bookingCode}`);
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Booking or payment failed', 'error');
    } finally {
      setPaying(false);
    }
  };

  return (
    <TripCartContext.Provider
      value={{
        drawerOpen,
        setDrawerOpen,
        services,
        currentService,
        selectedCode,
        setSelectedCode,
        addons,
        hotels,
        guides,
        airports,
        gatewayConfig,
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
        hotelPreference,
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
        departurePort,
        setDeparturePort,
        specialRequirements,
        setSpecialRequirements,
        cart,
        addToCart,
        updateCartQty,
        removeFromCart,
        discountCode,
        setDiscountCode,
        quote,
        quoteLoading,
        cancellationPolicyAccepted,
        setCancellationPolicyAccepted,
        termsAccepted,
        setTermsAccepted,
        paying,
        confirmAndPay,
      }}
    >
      {children}
    </TripCartContext.Provider>
  );
}

export function useTripCart() {
  return useContext(TripCartContext);
}
