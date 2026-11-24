/**
 * Grace Touch Massage - iCalendar (.ics) Event Generator
 */

import ics from 'ics';
import { DateTime } from 'luxon';
import config from '../../config/default.js';

export function generateCalendarEvent(booking) {
  // Parse date and time in EAT
  const dt = DateTime.fromFormat(`${booking.service_date} ${booking.service_time}`, 'yyyy-MM-dd HH:mm', {
    zone: config.business.timezone
  });

  const year = dt.year;
  const month = dt.month;
  const day = dt.day;
  const hour = dt.hour;
  const minute = dt.minute;

  const event = {
    start: [year, month, day, hour, minute],
    duration: { minutes: booking.duration_minutes },
    title: `Grace Touch Massage: ${booking.package_title}`,
    description: `Your in-home mobile massage session with Grace Touch Massage.\n\nBooking Reference: ${booking.reference}\nPackage: ${booking.package_title}\nDuration: ${booking.duration_minutes} minutes\nRemaining Balance: ${booking.remaining_balance} ETB (Due after service)\n\nOur certified therapist will arrive with a professional massage table, clean sanitized linens, and organic oils.`,
    location: `${booking.address_formatted}, ${booking.subcity}, Addis Ababa`,
    status: booking.status === 'CONFIRMED' ? 'CONFIRMED' : 'TENTATIVE',
    organizer: {
      name: config.business.name,
      email: config.business.email
    },
    alarms: [
      { action: 'display', description: 'Reminder: Grace Touch Massage tomorrow', trigger: { hours: 24, before: true } },
      { action: 'display', description: 'Reminder: Therapist arriving in 2 hours', trigger: { hours: 2, before: true } }
    ]
  };

  return new Promise((resolve, reject) => {
    ics.createEvent(event, (error, value) => {
      if (error) reject(error);
      else resolve(value);
    });
  });
}
