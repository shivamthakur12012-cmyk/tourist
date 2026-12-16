const ROLES = Object.freeze({
  TOURIST: 'tourist',
  ADMIN: 'admin',
  SUPER_ADMIN: 'super_admin',
  GUIDE: 'guide',
  DRIVER: 'driver',
  CUSTOMER_SUPPORT: 'customer_support',
  EMERGENCY_SUPPORT: 'emergency_support',
  HOTEL_PARTNER: 'hotel_partner',
  OPERATIONS: 'operations',
});

const ADMIN_ROLES = [ROLES.ADMIN, ROLES.SUPER_ADMIN];
const STAFF_ROLES = [
  ROLES.ADMIN,
  ROLES.SUPER_ADMIN,
  ROLES.GUIDE,
  ROLES.DRIVER,
  ROLES.CUSTOMER_SUPPORT,
  ROLES.EMERGENCY_SUPPORT,
  ROLES.HOTEL_PARTNER,
  ROLES.OPERATIONS,
];

// Strictly only 3 official main services allowed
const OFFICIAL_SERVICE_CODES = Object.freeze({
  COMPLETE_TOURIST_PACKAGE: 'COMPLETE_TOURIST_PACKAGE',
  PROFESSIONAL_TOURIST_GUIDE: 'PROFESSIONAL_TOURIST_GUIDE',
  PREMIUM_LUXURY_EXPERIENCE: 'PREMIUM_LUXURY_EXPERIENCE',
});

const OFFICIAL_SERVICE_LIST = Object.values(OFFICIAL_SERVICE_CODES);

const ADDON_CATEGORIES = [
  'accommodation',
  'transportation',
  'guide',
  'sightseeing',
  'travel_assistance',
];

const PRICING_UNITS = [
  'per_person',
  'per_day',
  'per_night',
  'per_vehicle',
  'per_booking',
  'per_hour',
];

const HOTEL_CATEGORIES = ['budget', 'economy', 'premium', 'luxury', 'five_star'];

const VEHICLE_CATEGORIES = [
  'standard_sedan',
  'premium_sedan',
  'suv',
  'luxury_sedan',
  'luxury_suv',
  'other',
];

const BOOKING_STATUSES = [
  'draft',
  'pending_payment',
  'confirmed',
  'services_assigned',
  'pickup_scheduled',
  'hotel_transfer',
  'tour_in_progress',
  'final_departure',
  'completed',
  'cancelled',
];

const PAYMENT_STATUSES = [
  'pending',
  'initiated',
  'paid',
  'failed',
  'partially_refunded',
  'refunded',
];

const DELIVERY_STATUSES = [
  'not_scheduled',
  'scheduled',
  'assigned',
  'in_progress',
  'delivered',
  'not_delivered',
  'cancelled',
];

const TRIP_STATUSES = [
  'scheduled',
  'en_route_pickup',
  'arrived_pickup',
  'in_progress',
  'completed',
  'cancelled',
];

const COMPLAINT_CATEGORIES = [
  'driver',
  'guide',
  'hotel',
  'payment',
  'harassment_safety',
  'lost_belongings',
  'transportation',
  'medical',
  'other',
];

const COMPLAINT_PRIORITIES = ['critical', 'high', 'medium', 'low'];

const COMPLAINT_STATUSES = [
  'submitted',
  'received',
  'assigned',
  'in_progress',
  'escalated',
  'resolved',
  'closed',
];

const EMERGENCY_CATEGORIES = [
  'police_needed',
  'medical_ambulance',
  'harassment_safety',
  'lost_passport',
  'accident',
  'stranded',
  'other',
];

const EMERGENCY_STATUSES = [
  'sos_triggered',
  'support_notified',
  'contact_established',
  'assistance_in_progress',
  'escalated',
  'resolved',
];

module.exports = {
  ROLES,
  ADMIN_ROLES,
  STAFF_ROLES,
  OFFICIAL_SERVICE_CODES,
  OFFICIAL_SERVICE_LIST,
  ADDON_CATEGORIES,
  PRICING_UNITS,
  HOTEL_CATEGORIES,
  VEHICLE_CATEGORIES,
  BOOKING_STATUSES,
  PAYMENT_STATUSES,
  DELIVERY_STATUSES,
  TRIP_STATUSES,
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  EMERGENCY_CATEGORIES,
  EMERGENCY_STATUSES,
};
