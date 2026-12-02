// Open the booking card (Booking.jsx) from anywhere: links to Calendly call openBooking on click.
import { CALENDLY } from "../revamp/data/content";

export const isBooking = (href) => href === CALENDLY;
export const openBooking = (e) => {
  if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1)) return; // let a new tab happen
  e?.preventDefault();
  window.dispatchEvent(new Event("booking:open"));
};
