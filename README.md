# China Furniture Center

A luxury, editorial, enquiry-led furniture catalogue website with a private admin panel. 

## 🏢 Company Profile
Founded in 2012 in Mombasa, Kenya, **Foshan Furniture Industry Limited** is an integrated furniture company specializing in design, manufacturing, and sales. It offers end-to-end solutions from product development to finished delivery, serves the Kenyan market, and draws on the furniture industry resources of Foshan.

## 🎯 Project Scope
This is a **catalogue and enquiry platform**, NOT an online shop. 
- ✅ **Included:** Product browsing, high-quality editorial imagery, category filtering, and a structured enquiry form.
- ❌ **Excluded:** Shopping cart, checkout, payment gateways, and customer user accounts.

## 🗂️ Categories
- **Home Furniture:** Sitting room, living room, balcony, and more.
- **Office Furniture:** Desks, chairs, conference tables, and storage.
- **Outdoor & More:** Patio sets, garden furniture, and accessories.

## 🖥️ Application Screens
### Public (6)
1. Home
2. Collections
3. Product Detail (opened with "Read more")
4. About
5. Contact
6. Enquiry Confirmation

### Admin (7)
1. Login
2. Dashboard
3. Products List
4. Add/Edit Product
5. Categories
6. Enquiries
7. Settings

## 🛠️ Tech Stack
- **Framework:** Next.js (App Router)
- **Styling:** Tailwind CSS + shadcn/ui
- **Animations:** Framer Motion
- **Database & Auth:** Supabase (PostgreSQL, Row Level Security, Storage)
- **Email Service:** Brevo API (for admin notifications and user enquiry confirmations)
- **Forms & Validation:** React Hook Form + Zod
- **Testing:** Playwright (E2E) + Vitest (Unit)
- **Package Manager:** pnpm
- **AI/Dev Tools:** OpenCode (with Stitch MCP, Playwright MCP, and Supabase MCP)

## 🚀 Getting Started
1. Install dependencies: `pnpm install`
2. Set up environment variables (copy `.env.example` to `.env.local` and fill in Supabase and Brevo API keys).
3. Run the development server: `pnpm dev`
4. View the app at `http://localhost:3000`

## 📁 Project Structure
See `ARCHITECTURE.md` and `docs/STACK.md` for detailed folder structure and architectural decisions.  
