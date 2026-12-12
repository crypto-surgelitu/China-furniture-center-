export const siteConfig = {
  name: "Foshan Furniture Industry Limited",
  description: "A luxury, editorial, enquiry-led furniture catalogue.",
  url: "http://localhost:3000",
  navLinks: [
    { label: "Home", href: "/" },
    { label: "Home Furniture", href: "/collections/home" },
    { label: "Office Furniture", href: "/collections/office" },
    { label: "Outdoor & More", href: "/collections/outdoor" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
  ],
  companyProfile:
    "Founded in 2012 in Mombasa, Kenya, Foshan Furniture Industry Limited is an integrated furniture company specializing in design, manufacturing, and sales. The company offers end-to-end solutions from product development to finished delivery. Serving the Kenyan market and drawing on the furniture industry resources of Foshan, it continuously strengthens its design and manufacturing capabilities and is committed to delivering consistent quality and professional service to its customers.",
  contact: {
    address: "[ADDRESS HERE]",
    phone: "[PHONE HERE]",
    email: "[EMAIL HERE]",
    whatsapp: "[WHATSAPP HERE]",
    hours: "[HOURS HERE]",
  },
  socials: {
    facebook: "[FACEBOOK URL HERE]",
    instagram: "[INSTAGRAM URL HERE]",
  },
} as const;
