DESIGN.md — Foshan Furniture Industry Limited
1. Brand and intent
A luxury furniture showroom website for Foshan Furniture Industry Limited (Kenya). It is an enquiry-led catalogue, not a shop: no cart, no checkout, no customer login. Visitors browse, open a piece, and enquire via WhatsApp or a form.
Feel: editorial, calm, confident, premium. Reference mood: Minotti and Luminaire (editorial imagery, restraint, smooth motion). Layout reference: the Genice Furniture shop grid (clean, scannable). Do not copy any of them.
Avoid: marketplace clutter, mega-menus, promo strips, red "SALE" stickers, cookie-bar-style banners, stacked floating widgets, more than one accent colour.
1a. Company profile (use for About, Home brand statement and footer copy)
Founded in 2012 in Mombasa, Kenya, Foshan Furniture Industry Limited is an integrated furniture company specializing in design, manufacturing, and sales. The company offers end-to-end solutions from product development to finished delivery. Serving the Kenyan market and drawing on the furniture industry resources of Foshan, it continuously strengthens its design and manufacturing capabilities and is committed to delivering consistent quality and professional service to its customers.
Do not add a tagline or slogan. Do not invent awards, client names or statistics that are not in this profile.
2. Logo (applies to EVERY screen)
Use ONLY the circle mark: `foshan_logo_mark_transparent.png` (red circle, white "FOSHAN"). The long "FOSHAN FURNITURE INDUSTRY LIMITED" line under the circle is not used anywhere on the site: no tagline, no caption, no text beside the logo.
The logo sits top-left of the header on every screen, public and admin, and links to Home. It must never break or crowd the navbar.
Transparent PNG only. Never place it on a coloured box, never stretch, recolour, or add effects.
Header logo height: 48-56px desktop, 40px mobile. Keep clear space around it of at least a quarter of its diameter.
The logo is deep red, so it always sits on a light surface (ivory or stone). Never place it on charcoal or on photography.
3. Colour
| Role|Value|
| ---|---|
| Brand red (accent, measured from the logo)|#A4292B|
| Ivory (page background)|#F8F5F0|
| Warm stone (alt sections, footer, cards)|#EAE4DB|
| Charcoal (headings, text, editorial bands without logo)|#1D1B1A|
| Taupe (secondary text, captions)|#6E665E|
| Hairline (borders, dividers)|#D9D1C6|
| WhatsApp green (floating button only)|#25D366|
Brand red is used sparingly: hover states, thin rules, small details, active nav underline, primary admin button. It never floods large areas.
4. Typography
Headings: Cormorant Garamond (or Playfair Display), light to regular, generous size, slight negative tracking.
Body, UI, prices: Inter, regular 400 and medium 500.
Small uppercase labels (category names, filters): Inter 12–13px, letter-spacing 0.12em.
Prices in Inter medium, charcoal. Old price struck through in taupe.
5. Layout and components
Max content width 1320px, generous vertical rhythm (96–128px between sections desktop, 64px mobile).
Header: logo left; centre or right nav: Home, Home Furniture, Office Furniture, Outdoor & More, About, Contact; right: search icon and a quiet "Enquire" text button. Sticky, ivory, hairline bottom border, shrinks slightly on scroll.
Product grid: 3 columns desktop, 2 tablet, 1–2 mobile. Square-to-portrait image (4:5), thin hairline, no heavy shadows. Under the image: small category label, product name (serif), price (with struck-through old price if on offer), and a "Read more" button.
"Read more" button: outlined, charcoal text, 1px charcoal border, square or slightly rounded (4px), fills brand red with white text on hover. There is no "Add to cart" anywhere.
Offer marker: a small refined text label "Offer" in taupe or red, not a red block.
Footer: warm stone background, logo top-left, contact details, categories, hours, social links, small legal row.
Floating WhatsApp button on every public page: bottom-right, circular, 56px, WhatsApp green, subtle shadow, opens a chat with a pre-filled message. It is the only floating element. It must not cover content or buttons on mobile.
5a. Shared navbar and footer (identical on every screen)
Build the navbar and footer once and reproduce them exactly on every screen: same logo position, same menu items and order, same spacing, height, colours, hover and active states, same footer columns and content. Only the active nav item changes per page. Public screens share the public navbar and footer; admin screens share one admin header (logo top-left) and sidebar. Do not redesign, rearrange or restyle them from screen to screen.
6. Motion
Subtle and smooth, never flashy. Fade-and-rise on scroll (400–600ms), slow image zoom on hover (1.03–1.05), gentle header transitions, image gallery cross-fades. Respect reduced-motion. Keep it light for mobile performance.
7. Categories
Three top-level categories (more can be added by the admin):
Home Furniture: sitting room, living room, balcony, and similar (starter sub-categories, editable).
Office Furniture
Outdoor Furniture & More
8. Public screens
Home: full-bleed editorial hero with one headline and one "Explore the collection" link; three category tiles (Home, Office, Outdoor & More); featured pieces (max 6–8); short brand statement; showroom and contact strip.
Collections (shop): page title, category filter row (All, Home, Office, Outdoor & More, plus sub-category filter), sort, product grid as in section 5, pagination or "Load more".
Product detail (opens from "Read more"): large image gallery with thumbnails; name, category, price (and old price if on offer); a primary "Enquire on WhatsApp" button (pre-fills the product name and link) and a secondary "Send an enquiry" form link; short description; full description; specification list (dimensions, material, colour, seating capacity, finish); availability; "You may also like" row of 3–4 pieces.
About: story, craftsmanship, values, imagery.
Contact: showroom address, phone, email, opening hours, map placeholder, enquiry form.
Enquiry confirmation (small thank-you state).
9. Admin panel (private, not linked from the public navbar)
Calmer and more utilitarian, but same palette, type and logo placement (logo top-left, admin sidebar below it).
Login
Dashboard: counts of products, drafts, new enquiries; quick "Add product" action.
Products list: thumbnail, name, category, price, status (Published, Draft), featured toggle, edit and delete actions, search, filter, bulk delete with confirmation.
Add / Edit product: name, category and sub-category, price, optional offer price, "price on request" toggle, short description, full description, specification fields, image uploader (multiple images, drag to reorder, choose cover image), availability, featured toggle, status, save, publish, delete (with confirmation).
Categories: add, rename, reorder, delete.
Enquiries: list of form enquiries with product, name, phone, message, date, status (New, Contacted, Closed).
Settings: WhatsApp number, phone, email, address, opening hours.
10. Responsive rules
Design mobile-first. Header collapses to logo-left and menu icon-right. Filters collapse into a bottom sheet or horizontal scroll chips. Tap targets at least 44px. Gallery swipeable on mobile.

**Admin panel responsive:** admin nav = fixed sidebar lg+ / horizontal scroll strip below lg; tables scroll in-container; no drawer. Future admin screens MUST follow this — do not re-decide per screen.
11. Generation rules for the design agent
Generate one screen at a time, in this order: Home, Collections, Product detail, About, Contact, then the admin screens.
Logo top-left on every screen, floating WhatsApp button on every public screen.
Reuse the same header, footer, buttons and cards so the screens stay consistent.
Any detail not provided (prices, product names, address, phone, email, opening hours, descriptions, counts, names) must be shown as a clearly bracketed placeholder in capitals, such as [PRICE HERE], [PRODUCT NAME HERE], [ADDRESS HERE]. Never invent real values and never use lorem ipsum.
