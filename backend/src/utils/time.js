const config = require('../config');

/**
 * IST offset from UTC in minutes
 */
const IST_OFFSET_MS = config.istOffsetMinutes * 60 * 1000;

/**
 * Get current time in IST
 */
function nowIST() {
  const now = new Date();
  return new Date(now.getTime() + IST_OFFSET_MS);
}

/**
 * Parse a Date/string to IST Date
 */
function toIST(date) {
  const d = new Date(date);
  return new Date(d.getTime() + IST_OFFSET_MS);
}

/**
 * Convert a Date to UTC Date
 */
function toUTC(date) {
  const d = new Date(date);
  return new Date(d.getTime() - IST_OFFSET_MS);
}

/**
 * Get the Monday 00:00:00 IST of the week containing the given date
 */
function getWeekStartIST(date) {
  const d = new Date(date);
  // Apply IST offset to get IST time
  const istTime = new Date(d.getTime() + IST_OFFSET_MS);
  const dayOfWeek = istTime.getUTCDay(); // 0=Sun, 1=Mon, ...
  const daysSinceMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  
  istTime.setUTCDate(istTime.getUTCDate() - daysSinceMonday);
  istTime.setUTCHours(0, 0, 0, 0);
  
  // Convert back to UTC for storage
  return new Date(istTime.getTime() - IST_OFFSET_MS);
}

/**
 * Get the Sunday 23:59:59 IST of the week containing the given date
 */
function getWeekEndIST(date) {
  const start = getWeekStartIST(date);
  const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000 - 1);
  return end;
}

/**
 * Get the auction close time for a given placement week start
 * Placement week starts on Monday. Bidding window closes on Sunday 20:00 IST of the previous week.
 * So for placement week starting on Monday W, the close is Sunday 20:00 IST of week W-1.
 */
function getAuctionCloseTime(placementWeekStart) {
  const closeIST = new Date(placementWeekStart.getTime() + IST_OFFSET_MS);
  // Subtract 1 day (going from Monday back to Sunday)
  closeIST.setUTCDate(closeIST.getUTCDate() - 1);
  closeIST.setUTCHours(config.business.auctionCloseHour, config.business.auctionCloseMinute, 0, 0);
  return new Date(closeIST.getTime() - IST_OFFSET_MS);
}

/**
 * Get the auction open time for a given placement week start
 * Opens on Monday 00:00 IST of week W-1 (i.e., the Monday before the close)
 */
function getAuctionOpenTime(placementWeekStart) {
  const openIST = new Date(placementWeekStart.getTime() + IST_OFFSET_MS);
  // Subtract 7 days to go to the previous Monday
  openIST.setUTCDate(openIST.getUTCDate() - 7);
  openIST.setUTCHours(0, 0, 0, 0);
  return new Date(openIST.getTime() - IST_OFFSET_MS);
}

/**
 * Get the placement start time (Monday 00:00 IST of the placement week)
 */
function getPlacementStartTime(placementWeekStart) {
  return new Date(placementWeekStart);
}

/**
 * Get the placement end time (Sunday 23:59:59 IST)
 */
function getPlacementEndTime(placementWeekStart) {
  return getWeekEndIST(placementWeekStart);
}

/**
 * Format amount in Indian rupee format
 * e.g., ₹1,23,456
 */
function formatINR(paise) {
  const rupees = paise / 100;
  const parts = rupees.toFixed(2).split('.');
  let integerPart = parts[0];
  const lastThree = integerPart.substring(integerPart.length - 3);
  const otherNumbers = integerPart.substring(0, integerPart.length - 3);
  if (otherNumbers !== '') {
    integerPart = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + lastThree;
  }
  return `₹${integerPart}.${parts[1]}`;
}

/**
 * Generate a weekly label like "Jan 15-21, 2026"
 */
function getWeekLabel(date) {
  const start = getWeekStartIST(date);
  const end = getWeekEndIST(date);
  const startDate = new Date(start.getTime() + IST_OFFSET_MS);
  const endDate = new Date(end.getTime() + IST_OFFSET_MS);
  
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const startMonth = months[startDate.getUTCMonth()];
  const endMonth = months[endDate.getUTCMonth()];
  
  if (startMonth === endMonth) {
    return `${startMonth} ${startDate.getUTCDate()}-${endDate.getUTCDate()}, ${startDate.getUTCFullYear()}`;
  }
  return `${startMonth} ${startDate.getUTCDate()}-${endMonth} ${endDate.getUTCDate()}, ${startDate.getUTCFullYear()}`;
}

/**
 * Validate that a bid amount is in whole rupees (multiple of 100 paise)
 */
function isValidBidAmount(paise) {
  return paise % 100 === 0;
}

/**
 * Get the current auction week start (the Monday of the week we're currently in)
 */
function getCurrentPlacementWeekStart() {
  return getWeekStartIST(new Date());
}

module.exports = {
  IST_OFFSET_MS,
  nowIST,
  toIST,
  toUTC,
  getWeekStartIST,
  getWeekEndIST,
  getAuctionCloseTime,
  getAuctionOpenTime,
  getPlacementStartTime,
  getPlacementEndTime,
  formatINR,
  getWeekLabel,
  isValidBidAmount,
  getCurrentPlacementWeekStart,
};