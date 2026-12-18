import { siteConfig } from "@/config/site";
import { getSiteSettings } from "@/features/settings/queries";
import { formatWhatsAppNumber } from "@/lib/utils";

const ENQUIRY_MESSAGE = "Hello, I would like to make an enquiry about your furniture.";

/**
 * Floating WhatsApp button — DESIGN.md §5: the only floating element on public
 * pages, bottom-right, 56px, WhatsApp green, subtle shadow, pre-filled message.
 * `bg-whatsapp` is the token for #25D366 (DESIGN.md §3). The glyph is the
 * official WhatsApp mark (inline SVG; lucide ships no brand icons).
 *
 * Phase 3.4 (owner wiring): the button reads site_settings itself (same async
 * server-component pattern as Footer) so the root layout stays sync. Number
 * precedence: site_settings.whatsapp → src/config/site.ts
 * (NEXT_PUBLIC_WHATSAPP_NUMBER). Each candidate must yield at least one digit —
 * the DESIGN.md §11 placeholder strings contain none, so an unset setting falls
 * through to the env number instead of rendering a recipient-less wa.me link
 * or hiding a button the env number should power. With no digits anywhere the
 * button is not rendered (no recipient-less link); the owner sets
 * NEXT_PUBLIC_WHATSAPP_NUMBER before launch (.env.example).
 */
export async function WhatsAppButton() {
  const settings = await getSiteSettings();
  const candidates = [settings?.whatsapp, siteConfig.contact.whatsapp];
  let phoneNumber = "";
  for (const candidate of candidates) {
    if (typeof candidate !== "string") continue;
    const digits = formatWhatsAppNumber(candidate);
    if (digits.length > 0) {
      phoneNumber = digits;
      break;
    }
  }

  if (phoneNumber.length === 0) return null;

  const href = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(ENQUIRY_MESSAGE)}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed right-4 bottom-4 z-40 flex size-14 items-center justify-center rounded-full bg-whatsapp text-white shadow-sm transition-opacity duration-300 hover:opacity-90 motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="w-6 h-6"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
      </svg>
    </a>
  );
}
