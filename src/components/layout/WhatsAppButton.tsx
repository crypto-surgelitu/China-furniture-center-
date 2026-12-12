import { MessageCircle } from "lucide-react";

import { siteConfig } from "@/config/site";

const ENQUIRY_MESSAGE = "Hello, I would like to make an enquiry about your furniture.";

/**
 * Floating WhatsApp button — DESIGN.md §5: the only floating element on public
 * pages, bottom-right, 56px, WhatsApp green, subtle shadow, pre-filled message.
 * `bg-whatsapp` is the token for #25D366 (DESIGN.md §3).
 */
export function WhatsAppButton() {
  const phoneNumber = siteConfig.contact.whatsapp.replace(/[^0-9]/g, "");
  const href = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(ENQUIRY_MESSAGE)}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed right-4 bottom-4 z-40 flex size-14 items-center justify-center rounded-full bg-whatsapp text-white shadow-sm transition-opacity duration-300 hover:opacity-90 motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <MessageCircle aria-hidden="true" className="size-7" strokeWidth={1.5} />
    </a>
  );
}
