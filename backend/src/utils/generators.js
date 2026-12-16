const crypto = require('crypto');

function randomCode(length = 6) {
  return crypto.randomBytes(length).toString('hex').slice(0, length).toUpperCase();
}

function generateBookingCode() {
  const year = new Date().getFullYear();
  return `IC-${year}-${randomCode(6)}`;
}

function generateInvoiceNumber() {
  const year = new Date().getFullYear();
  return `INV-${year}-${randomCode(6)}`;
}

function generateComplaintCode() {
  const year = new Date().getFullYear();
  return `CMP-${year}-${randomCode(6)}`;
}

function generateIncidentCode() {
  const year = new Date().getFullYear();
  return `SOS-${year}-${randomCode(6)}`;
}

module.exports = {
  generateBookingCode,
  generateInvoiceNumber,
  generateComplaintCode,
  generateIncidentCode,
};
