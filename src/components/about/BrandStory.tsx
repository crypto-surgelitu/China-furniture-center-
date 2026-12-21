import { FadeRise } from "@/components/home/fade-rise";

/**
 * About "Our Story" section — Stitch export (screen 7a03ca09a73c4707b00e1a3c8e92be62):
 * label + heading in a narrow left column, the story paragraphs and a stats row
 * on the right. Body copy is the export's own text (its opening sentence is the
 * DESIGN.md §1a company profile, extended by the export — owner approved the
 * full export 2026-12-14); the stats are design-provided facts consistent with
 * §1a (founded 2012, Mombasa).
 */

const stats = [
  { value: "2012", label: "Founded in Mombasa" },
  { value: "3", label: "Core Divisions" },
  { value: "Direct", label: "Showroom Consultation" },
] as const;

export function BrandStory() {
  return (
    <section className="bg-background">
      <FadeRise>
        <div className="mx-auto max-w-content px-6 py-16 md:py-24">
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-4">
              <p className="mb-3 text-xs font-medium uppercase tracking-label text-primary">
                Our story
              </p>
              {/* Phase 5.1: section heading slides in gently (DESIGN.md §6). */}
              <FadeRise x={-24}>
                <h2 className="font-heading text-3xl tracking-tight text-foreground md:text-4xl">
                  Crafted for enduring spaces since 2012.
                </h2>
              </FadeRise>
            </div>
            <div className="space-y-6 lg:col-span-8 lg:pl-8">
              <p className="text-lg text-foreground">
                Founded in 2012 in Mombasa, Kenya, Foshan Furniture Industry
                Limited is an integrated furniture company specializing in
                design, manufacturing, and sales. Operating under the China
                Furniture Centre banner, we bridge architectural sensibility
                with dependable, large-scale production.
              </p>
              <p className="text-lg text-foreground">
                From private residences along the Kenyan coast to executive
                offices and hospitality developments across East Africa, our
                team oversees every stage—from material selection and joinery to
                final showroom presentation and delivery.
              </p>
              <ul className="grid grid-cols-2 gap-6 border-t border-border pt-6 sm:grid-cols-3">
                {stats.map((stat) => (
                  <li key={stat.label}>
                    <p className="font-heading text-3xl text-foreground">
                      {stat.value}
                    </p>
                    <p className="mt-1 text-xs font-medium uppercase tracking-label text-muted-foreground">
                      {stat.label}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </FadeRise>
    </section>
  );
}
