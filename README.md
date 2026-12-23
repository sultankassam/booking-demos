# Booking demos

Four working demo systems, each with a customer side and an owner side. Plain HTML, CSS and JavaScript; no build step.

| Folder | Business (made up) | Customer side | Owner side |
|---|---|---|---|
| `stays/` | Taa Apartments | 3D building with lit windows for free flats, dates, deposit, QR pass, change or cancel | Arrivals, calendar, bookings, prices |
| `driving/` | Songa Driving School | Hold to drive, enrol, pay in parts, book lessons, road sign quiz | Lesson sheet, students, fees, prices |
| `school/` | Mti Mdogo Kindergarten | Visits, applications, pay fees bit by bit | Fees, new children, visits, fee list |
| `dental/` | Meno Dental | Tap a tooth in 3D, book, pay the fee, pay the bill | The day, billing, patients |

`live.html?b=stays` shows both sides at once.

**What is pretend:** M-Pesa. `pay()` in `core/core.js` shows a stand-in message and never asks for a PIN. Bookings are saved in the visitor's own browser (`store()` in the same file), so two phones don't share data, except through the QR pass, which carries the booking with it.

**To make one real:** replace `store()` with a server and database, and `pay()` with Safaricom's Daraja STK push called from that server, using the client's own Till or Paybill. Add a login to the owner side.

Run it: `python -m http.server 8000`. Pictures: see `IMAGES.md`.

Libraries: three.js and qrcode-generator (MIT). Fonts: Schibsted Grotesk, Overpass, Grandstander, Rethink Sans (SIL Open Font License). Photos: Pexels.
