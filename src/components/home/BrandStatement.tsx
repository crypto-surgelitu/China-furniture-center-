import { FadeRise } from "@/components/home/fade-rise";
import { siteConfig } from "@/config/site";

/**
 * Home brand statement — DESIGN.md §8 ("short brand statement"): the company
 * profile from DESIGN.md §1a, served from siteConfig.companyProfile verbatim.
 * No heading and no extra copy: DESIGN.md §1a forbids adding a tagline or
 * slogan (AGENTS.md §2.4).
 */
export function BrandStatement() {
  return (
    <section className="bg-background">
      <div className="mx-auto max-w-content px-6 py-16 md:py-24 lg:py-32">
        <FadeRise>
          <p className="mx-auto max-w-4xl font-heading text-2xl leading-relaxed tracking-tight text-foreground md:text-4xl">
            {siteConfig.companyProfile}
          </p>
        </FadeRise>
      </div>
    </section>
  );
}
