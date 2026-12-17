process.env.NODE_ENV = 'test';
process.env.DISABLE_MEMORY_FALLBACK = 'true';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { createApp } = require('../src/app');
const { seedDatabase } = require('../src/seeds/seedData');

let mongod;
let app;
let seed;

async function login(email, password = 'Password123!') {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  assert.equal(res.status, 200);
  return res.body.token;
}

describe('IndiaCompanion Platform Integration Tests', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    seed = await seedDatabase({ silent: true });
    app = createApp();
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('serves strictly 3 official main services and blocks creating a 4th', async () => {
    const res = await request(app).get('/api/services');
    assert.equal(res.status, 200);
    assert.equal(res.body.services.length, 3);
    const codes = res.body.services.map((s) => s.code);
    assert.deepEqual(codes, [
      'COMPLETE_TOURIST_PACKAGE',
      'PROFESSIONAL_TOURIST_GUIDE',
      'PREMIUM_LUXURY_EXPERIENCE',
    ]);

    const adminToken = await login(seed.users.adminUser.email);
    const createRes = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Unauthorized 4th Service' });
    assert.equal(createRes.status, 403);
  });

  it('enforces RBAC permissions across tourist, admin, and super_admin', async () => {
    const touristToken = await login('elena.rossi@example.com');
    const adminToken = await login(seed.users.adminUser.email);

    // Tourist blocked from admin overview
    const forbiddenRes = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${touristToken}`);
    assert.equal(forbiddenRes.status, 403);

    // Admin cannot create another admin (only Super Admin can)
    const adminCreateAdmin = await request(app)
      .post('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        fullName: 'Rogue Admin',
        email: 'rogue@indiacompanion.com',
        password: 'Password123!',
        role: 'admin',
      });
    assert.equal(adminCreateAdmin.status, 403);

    // Admin can access overview
    const okOverview = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(okOverview.status, 200);
    assert.ok(okOverview.body.kpis.totalBookings >= 1);
  });

  it('registers a new international tourist, calculates authoritative backend quote, prevents duplicate one-per-booking addons, books & pays idempotently without auto-marking service delivered', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      fullName: 'Liam OConnor',
      email: 'liam.oconnor@example.com',
      password: 'StrongPassword123!',
      countryOfResidence: 'Ireland',
      nationality: 'Irish',
      callingCode: '+353',
      phone: '871234567',
      preferredLanguage: 'English',
      emergencyContact: {
        name: 'Siobhan OConnor',
        relationship: 'Sister',
        callingCode: '+353',
        phone: '879999999',
      },
    });
    assert.equal(regRes.status, 201);
    const token = regRes.body.token;

    const addonsRes = await request(app).get(
      '/api/services/addons/list?serviceCode=COMPLETE_TOURIST_PACKAGE'
    );
    assert.equal(addonsRes.status, 200);
    const simAddon = addonsRes.body.addons.find((a) => a.isOnePerBooking);
    const ticketsAddon = addonsRes.body.addons.find(
      (a) => a.slug === 'monument-museum-tickets'
    );

    const startDate = new Date(Date.now() + 5 * 86400000).toISOString();
    const endDate = new Date(Date.now() + 9 * 86400000).toISOString();

    // Duplicate one-per-booking addon must be rejected
    const dupRes = await request(app)
      .post('/api/bookings/quote')
      .send({
        serviceCode: 'COMPLETE_TOURIST_PACKAGE',
        travelStartDate: startDate,
        travelEndDate: endDate,
        travelersCount: 2,
        selectedAddons: [
          { addonId: simAddon._id, quantity: 1 },
          { addonId: simAddon._id, quantity: 1 },
        ],
      });
    assert.equal(dupRes.status, 400);

    // Authoritative quote
    const quoteRes = await request(app)
      .post('/api/bookings/quote')
      .send({
        serviceCode: 'COMPLETE_TOURIST_PACKAGE',
        travelStartDate: startDate,
        travelEndDate: endDate,
        travelersCount: 2,
        selectedAddons: [
          { addonId: simAddon._id, quantity: 1 },
          { addonId: ticketsAddon._id, quantity: 1 },
        ],
        discountCode: 'WELCOME10',
      });
    assert.equal(quoteRes.status, 200);
    assert.ok(quoteRes.body.quote.finalAmount > 0);
    assert.ok(quoteRes.body.quote.discountAmount > 0);

    // Create Booking
    const bookingRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${token}`)
      .send({
        serviceCode: 'COMPLETE_TOURIST_PACKAGE',
        travelStartDate: startDate,
        travelEndDate: endDate,
        travelersCount: 2,
        destinations: ['Delhi', 'Agra', 'Jaipur'],
        languagePreference: 'English',
        hotelPreference: 'premium',
        selectedAddons: [
          { addonId: simAddon._id, quantity: 1 },
          { addonId: ticketsAddon._id, quantity: 1 },
        ],
        discountCode: 'WELCOME10',
        cancellationPolicyAccepted: true,
        termsAccepted: true,
      });
    assert.equal(bookingRes.status, 201);
    const booking = bookingRes.body.booking;
    assert.match(booking.bookingCode, /^IC-\d{4}-[A-Z0-9]{6}$/);
    assert.equal(booking.paymentStatus, 'pending');

    // Initiate & verify payment
    const idempKey = `test-idemp-${Date.now()}`;
    const initPay = await request(app)
      .post('/api/payments/initiate')
      .set('Authorization', `Bearer ${token}`)
      .send({ bookingId: booking._id, paymentType: 'initial_booking', idempotencyKey: idempKey });
    assert.equal(initPay.status, 201);
    assert.equal(initPay.body.payment.amount, booking.pricing.finalAmount);

    // Replay with same idempotencyKey returns existing payment
    const replayPay = await request(app)
      .post('/api/payments/initiate')
      .set('Authorization', `Bearer ${token}`)
      .send({ bookingId: booking._id, paymentType: 'initial_booking', idempotencyKey: idempKey });
    assert.equal(replayPay.status, 200);
    assert.equal(replayPay.body.idempotentReplay, true);

    const verifyPay = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${token}`)
      .send({ paymentId: initPay.body.payment._id });
    assert.equal(verifyPay.status, 200);
    assert.equal(verifyPay.body.payment.status, 'paid');

    // Verify central Booking ID hub: payment is paid, deliveryStatus remains not_scheduled!
    const hubRes = await request(app)
      .get(`/api/bookings/${booking.bookingCode}`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(hubRes.status, 200);
    assert.equal(hubRes.body.booking.paymentStatus, 'paid');
    assert.equal(hubRes.body.booking.bookingStatus, 'confirmed');
    assert.equal(hubRes.body.bookingService.paymentStatus, 'paid');
    assert.equal(hubRes.body.bookingService.deliveryStatus, 'not_scheduled');

    // Other tourist cannot view Liam's booking
    const elenaToken = await login('elena.rossi@example.com');
    const crossAccess = await request(app)
      .get(`/api/bookings/${booking.bookingCode}`)
      .set('Authorization', `Bearer ${elenaToken}`);
    assert.equal(crossAccess.status, 403);
  });

  it('enforces service delivery accountability, trip GPS tracking, guide visit confirmation, complaints & SOS escalation', async () => {
    const adminToken = await login(seed.users.adminUser.email);
    const guideToken = await login('guide.aarav@indiacompanion.com');
    const driverToken = await login('driver.rajesh@indiacompanion.com');
    const touristToken = await login('elena.rossi@example.com');
    const emergencyToken = await login('emergency@indiacompanion.com');

    // Driver starts seeded trip & shares GPS
    const tripsRes = await request(app)
      .get('/api/trips')
      .set('Authorization', `Bearer ${driverToken}`);
    assert.equal(tripsRes.status, 200);
    assert.ok(tripsRes.body.trips.length >= 1);
    const trip = tripsRes.body.trips[0];

    const startRes = await request(app)
      .patch(`/api/trips/${trip._id}/start`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ locationSharingActive: true });
    assert.equal(startRes.status, 200);
    assert.equal(startRes.body.trip.status, 'in_progress');

    // Send GPS near Red Fort (28.6562, 77.241) -> geofence signal emitted, but stop stays 'upcoming' until Guide confirms!
    const gpsRes = await request(app)
      .patch(`/api/trips/${trip._id}/location`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ lat: 28.6562, lng: 77.241, speedKmh: 28 });
    assert.equal(gpsRes.status, 200);
    assert.ok(gpsRes.body.nearbyStopSignal);

    const itinRes = await request(app)
      .get(`/api/trips/itinerary/${seed.sampleBooking._id}`)
      .set('Authorization', `Bearer ${guideToken}`);
    const firstStop = itinRes.body.itinerary.days[0].stops[0];
    assert.equal(firstStop.status, 'upcoming'); // Not auto-marked visited!

    // Guide manually confirms visit
    const confirmVisit = await request(app)
      .patch(`/api/trips/itinerary/${seed.sampleBooking._id}/stops/${firstStop._id}/confirm`)
      .set('Authorization', `Bearer ${guideToken}`)
      .send({ status: 'visited', notes: 'Guided tour completed.' });
    assert.equal(confirmVisit.status, 200);
    assert.equal(confirmVisit.body.stop.status, 'visited');

    // Complete trip stops tracking
    const endTrip = await request(app)
      .patch(`/api/trips/${trip._id}/status`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ status: 'completed' });
    assert.equal(endTrip.status, 200);
    assert.equal(endTrip.body.trip.locationSharingActive, false);

    // Critical safety complaint auto-escalates to EmergencyIncident
    const cmpRes = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${touristToken}`)
      .send({
        bookingId: seed.sampleBooking._id,
        category: 'harassment_safety',
        subject: 'Urgent safety concern near market',
        description: 'Requesting immediate safety check-in from support.',
        priority: 'critical',
        sharedLocation: { lat: 28.65, lng: 77.23, sharedWithPermission: true },
      });
    assert.equal(cmpRes.status, 201);
    assert.equal(cmpRes.body.complaint.escalatedToEmergency, true);
    assert.ok(cmpRes.body.emergencyIncident);

    // Emergency Support views & updates incident
    const sosList = await request(app)
      .get('/api/emergency')
      .set('Authorization', `Bearer ${emergencyToken}`);
    assert.equal(sosList.status, 200);
    assert.ok(sosList.body.incidents.length >= 1);

    const incId = cmpRes.body.emergencyIncident._id;
    const updSos = await request(app)
      .patch(`/api/emergency/${incId}/status`)
      .set('Authorization', `Bearer ${emergencyToken}`)
      .send({ status: 'contact_established', action: 'CALLED_TOURIST', notes: 'Tourist confirmed safe.' });
    assert.equal(updSos.status, 200);
    assert.equal(updSos.body.incident.status, 'contact_established');

    // Admin Service Delivery analytics
    const sdRes = await request(app)
      .get('/api/service-delivery/analytics')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(sdRes.status, 200);
    assert.ok(sdRes.body.stats.totalServices >= 1);
  });

  it('preserves historical booking prices when admin updates tariffs, supports post-booking addon upgrades, enforces employee accountability, and prevents duplicate reviews', async () => {
    const adminToken = await login(seed.users.adminUser.email);
    const touristToken = await login('elena.rossi@example.com');
    const guideToken = await login('guide.aarav@indiacompanion.com');
    const driverToken = await login('driver.rajesh@indiacompanion.com');

    // 1. Historical booking snapshot remains 1290 even after admin increases service tariff
    const servicesRes = await request(app).get('/api/services');
    const pkgService = servicesRes.body.services.find(
      (s) => s.code === 'COMPLETE_TOURIST_PACKAGE'
    );
    const originalPrice = pkgService.basePrice;

    const updPrice = await request(app)
      .put(`/api/services/${pkgService._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ basePrice: 1999 });
    assert.equal(updPrice.status, 200);

    const hubAfter = await request(app)
      .get(`/api/bookings/${seed.sampleBooking.bookingCode}`)
      .set('Authorization', `Bearer ${touristToken}`);
    assert.equal(hubAfter.status, 200);
    assert.equal(hubAfter.body.booking.serviceSnapshot.basePrice, originalPrice);
    assert.equal(hubAfter.body.bookingService.priceSnapshot, originalPrice);

    // Restore original price
    await request(app)
      .put(`/api/services/${pkgService._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ basePrice: originalPrice });

    // 2. Post-booking add-on request -> approve -> pay -> preserves original initial invoice
    const addonsRes = await request(app).get(
      '/api/services/addons/list?serviceCode=COMPLETE_TOURIST_PACKAGE'
    );
    const extraNight = addonsRes.body.addons.find((a) => a.slug === 'additional-hotel-night');
    const reqAddon = await request(app)
      .post(`/api/bookings/${seed.sampleBooking._id}/addons/request`)
      .set('Authorization', `Bearer ${touristToken}`)
      .send({ addonId: extraNight._id, quantity: 1 });
    assert.equal(reqAddon.status, 201);

    const baId = reqAddon.body.bookingAddon._id;
    const initUp = await request(app)
      .post('/api/payments/initiate')
      .set('Authorization', `Bearer ${touristToken}`)
      .send({
        bookingId: seed.sampleBooking._id,
        paymentType: 'addon_upgrade',
        addonIds: [baId],
        idempotencyKey: `addon-up-${Date.now()}`,
      });
    assert.equal(initUp.status, 201);

    const verUp = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${touristToken}`)
      .send({ paymentId: initUp.body.payment._id });
    assert.equal(verUp.status, 200);

    const invRes = await request(app)
      .get(`/api/payments/invoices?bookingId=${seed.sampleBooking._id}`)
      .set('Authorization', `Bearer ${touristToken}`);
    assert.equal(invRes.status, 200);
    assert.ok(invRes.body.invoices.some((i) => i.invoiceType === 'initial'));
    assert.ok(invRes.body.invoices.some((i) => i.invoiceType === 'addon_supplemental'));

    // 3. Employee accountability: driver cannot update BookingService assigned to guide
    const driverForbidden = await request(app)
      .patch(`/api/service-delivery/${hubAfter.body.bookingService._id}/status`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ deliveryStatus: 'delivered' });
    assert.equal(driverForbidden.status, 403);

    // Assigned guide CAN update BookingService
    const guideAllowed = await request(app)
      .patch(`/api/service-delivery/${hubAfter.body.bookingService._id}/status`)
      .set('Authorization', `Bearer ${guideToken}`)
      .send({ deliveryStatus: 'in_progress', notes: 'Sightseeing started on schedule.' });
    assert.equal(guideAllowed.status, 200);
    assert.equal(guideAllowed.body.record.deliveryStatus, 'in_progress');

    // 4. Verified Review + Duplicate Review Prevention
    const rev1 = await request(app)
      .post('/api/catalog/reviews')
      .set('Authorization', `Bearer ${touristToken}`)
      .send({
        bookingId: seed.sampleBooking._id,
        targetType: 'overall',
        rating: 5,
        title: 'Wonderful Golden Triangle coordination',
        comment: 'Seamless airport transfer and knowledgeable Italian-speaking guide.',
      });
    assert.equal(rev1.status, 201);

    const revDup = await request(app)
      .post('/api/catalog/reviews')
      .set('Authorization', `Bearer ${touristToken}`)
      .send({
        bookingId: seed.sampleBooking._id,
        targetType: 'overall',
        rating: 4,
        comment: 'Attempting duplicate review.',
      });
    assert.equal(revDup.status, 409);
  });

  it('supports mobile number OTP sign-in, rejects invalid OTPs, and returns JWT session', async () => {
    // Unknown number returns 404
    const unknownRes = await request(app)
      .post('/api/auth/otp/request')
      .send({ callingCode: '+91', phone: '9000000000' });
    assert.equal(unknownRes.status, 404);

    // Valid registered tourist mobile number (+39 3478123456)
    const reqRes = await request(app)
      .post('/api/auth/otp/request')
      .send({ callingCode: '+39', phone: '3478123456' });
    assert.equal(reqRes.status, 200);
    assert.equal(reqRes.body.deliveryMode, 'dev_preview');
    assert.match(reqRes.body.devOtp, /^\d{6}$/);

    // Wrong OTP fails with 401
    const badVerify = await request(app)
      .post('/api/auth/otp/verify')
      .send({ callingCode: '+39', phone: '3478123456', otp: '000000' });
    assert.equal(badVerify.status, 401);

    // Correct OTP succeeds & returns JWT + roleProfile
    const goodVerify = await request(app)
      .post('/api/auth/otp/verify')
      .send({ callingCode: '+39', phone: '3478123456', otp: reqRes.body.devOtp });
    assert.equal(goodVerify.status, 200);
    assert.ok(goodVerify.body.token);
    assert.equal(goodVerify.body.user.email, 'elena.rossi@example.com');
    assert.equal(goodVerify.body.user.phoneVerified, true);
  });

  it('creates and lists custom Plan Your Trip enquiries with admin visibility', async () => {
    const enqRes = await request(app)
      .post('/api/catalog/trip-enquiries')
      .send({
        regions: ['North India', 'Central India'],
        interests: ['Culture and Heritage', 'Luxury Travel'],
        startingCity: 'New Delhi (IGI Airport)',
        endCity: 'Jaipur',
        startingDate: new Date(Date.now() + 14 * 86400000).toISOString(),
        tripDuration: '6 to 10 Days',
        budgetPerPerson: 'USD 2,001 to USD 5,000',
        accommodationCategory: '5 Star Luxury',
        preferredServiceCode: 'PREMIUM_LUXURY_EXPERIENCE',
        contactName: 'Claire Dubois',
        email: 'claire.dubois@example.com',
        callingCode: '+33',
        phone: '612345678',
        countryOfResidence: 'France',
        specialRequirements: 'French-speaking guide requested.',
      });
    assert.equal(enqRes.status, 201);
    assert.match(enqRes.body.enquiry.enquiryCode, /^ENQ-\d{4}-[A-Z0-9]{6}$/);
    assert.equal(enqRes.body.sheetsSync.synced, false);
    assert.equal(enqRes.body.sheetsSync.status, 'not_configured');
    assert.equal(enqRes.body.enquiry.sheetsSyncStatus, 'not_configured');

    const adminToken = await login(seed.users.adminUser.email);
    const listRes = await request(app)
      .get('/api/catalog/trip-enquiries')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.sheetsConfigured, false);
    const createdEnquiry = listRes.body.enquiries.find(
      (e) => e.email === 'claire.dubois@example.com'
    );
    assert.ok(createdEnquiry);

    const statusRes = await request(app)
      .patch(`/api/catalog/trip-enquiries/${createdEnquiry._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'contacted' });
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.body.enquiry.status, 'contacted');

    const syncRes = await request(app)
      .post(`/api/catalog/trip-enquiries/${createdEnquiry._id}/sync-sheet`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(syncRes.status, 200);
    assert.equal(syncRes.body.sheetsSync.status, 'not_configured');
  });

  it('serves all 9 airports with 10 rated hotels each sequenced #1 to #10 by rating', async () => {
    const airports = ['DEL', 'BOM', 'MAA', 'BLR', 'HYD', 'COK', 'CCU', 'GOI', 'GOX'];
    const apRes = await request(app).get('/api/catalog/airports');
    assert.equal(apRes.status, 200);
    assert.deepEqual(
      apRes.body.airports.map((a) => a.code),
      airports
    );

    for (const code of airports) {
      const res = await request(app).get(`/api/catalog/hotels?airportCode=${code}`);
      assert.equal(res.status, 200);
      assert.equal(res.body.hotels.length, 10, `${code} should have 10 ranked hotels`);
      assert.equal(res.body.hotels[0].airportRank, 1);
      assert.equal(res.body.hotels[9].airportRank, 10);
      assert.ok(res.body.hotels[0].rating >= res.body.hotels[9].rating);
      assert.ok(typeof res.body.hotels[0].distanceFromAirportKm === 'number' && res.body.hotels[0].distanceFromAirportKm > 0);
      assert.ok(res.body.hotels[0].photos?.[0]?.startsWith('https://images.openai.com/'));
      const uniquePhotos = new Set(res.body.hotels.map((h) => h.photos?.[0]));
      assert.equal(uniquePhotos.size, 10, `${code} hotels must have 10 distinct photos`);
    }
  });
});
