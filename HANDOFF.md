# Handoff note — Nepthread Sportswear website concept

## What has been created

1. **Website prototype** (`website/index.html`): a responsive homepage concept for an e-commerce flagship store. The creative concept is **"The Team Thread"**, using the line *Built for the team. Designed to perform.* It has an ink, bone and marigold colour system, heavy italic display type, Himalayan contour and Dhaka-inspired print patterns, and dimensional SVG jerseys. Sections: announcement bar and navigation, cinematic hero, shop by sport, concept collection, kit builder, sublimation printing, team and bulk orders, how it works, contact, and footer.
2. **Client presentation**: 12 slides in English, as an editable PowerPoint (`presentation/Nepthread-Website-Concept.pptx`) and a PDF (`presentation/Nepthread-Website-Concept.pdf`). All website imagery in the deck is real screenshots of this prototype.
3. **Screenshots** of the prototype at desktop (1440px), tablet (820px) and mobile (390px) in `screenshots/`.

## What actually works in the prototype (front-end only)

- **Sport filter** on the concept collection. The shop-by-sport tiles and footer links also apply the filter.
- **Search** (header icon, or press `/`) across the demo catalogue and page sections, with keyboard navigation.
- **Enquiry list** in place of a cart: add designs, adjust approximate quantities, remove items. It is saved in the browser (localStorage) and can be sent as a pre-filled WhatsApp message or email.
- **Kit builder**: four accessible tabs (sport, colours and print, names and numbers, review). It has a live SVG preview with front/back flip and pointer tilt, and "Customize" on any product card loads that design. The review step sends the selections by WhatsApp or email.
- **Bulk order form** with required-field validation. On submit it opens WhatsApp or the email app with the details pre-filled.
- **Contact links**: WhatsApp (`https://wa.me/9779702671264`), phone (`tel:+9779702671264`), email (`mailto:nepthreadsportswear@gmail.com`), Instagram, TikTok, Pinterest and X.
- **Mobile menu**, dialogs (Esc to close, focus handled by native `<dialog>`), skip link, visible focus states, and `prefers-reduced-motion` support.
- **Verified in headless Chromium**: no console errors, no network requests outside the local files, and no horizontal overflow at 320, 390, 768, 820, 1024, 1440 and 1920px.

## Concepts and future integrations (not functional)

- **Online checkout and payments.** The enquiry list is not a cart, and no payment is taken.
- **Product catalogue, prices and stock.** The eight products are illustrative concept examples with "Price on enquiry". No prices are invented.
- **Customer accounts.** The account icon opens a "future integration" message.
- **Backend for enquiries.** Nothing is stored or sent by the website itself. WhatsApp and email do the delivery.
- **Production-ready design tool.** The kit builder preview is an illustration, not a print proof. It does not accept logo uploads.
- **Order tracking, CMS, analytics, size guides and policy pages** do not exist and are not shown as completed.

## Brand materials and business details still needed

- Official logo files and any brand guidelines. The "N" monogram and wordmark are placeholders created for this concept.
- Real product and team photography, with permission, to replace or sit alongside the concept jersey visuals.
- Confirmed product range: fabrics, sizes, fits and customisation options for each sport.
- Pricing approach, minimum order quantities and how quotes are shared.
- Delivery, payment, returns or exchanges, and privacy policy wording.
- Any verified testimonials, team or client logos (with consent), or company background you want shown. None were invented.
- Technical decisions: e-commerce platform, domain, hosting, payment gateway, enquiry routing and who maintains content.
- Confirmation of the exact address or map pin for Kalanki Chowk if you want a map. The prototype avoids online maps so it can work offline.

## Notes on the presentation files

- The PPTX uses native, editable text boxes and shapes in **Arial**, so it renders the same on Windows and macOS. The PDF uses the bundled **Noto Sans**, which is slightly wider. Every text box was checked for overflow in the PDF render, so the Arial version has a little more room.
- The PPTX was generated without PowerPoint and validated as a well-formed OpenXML package. I could not open it in PowerPoint or Keynote in the build environment, so please do a quick visual check there before presenting.
- All jersey visuals in both files are original illustrative concepts, labelled as such, not photographs of Nepthread products.
