import { FadeRise } from "@/components/home/fade-rise";

/**
 * About capabilities band — Stitch export (screen 7a03ca09a73c4707b00e1a3c8e92be62):
 * the three core divisions (the DESIGN.md §1a "design, manufacturing, and
 * sales") as numbered pillar cards on a stone band. The export's header eyebrow
 * is taupe-on-stone (4.46:1, below AA) so it uses text-foreground here — the
 * same recorded contrast decision as the shared footer (docs/TASKS.md §7).
 * Card copy is the export's own text.
 */

const pillars = [
  {
    number: "01",
    title: "Design",
    description:
      "Thoughtful proportions, ergonomic comfort, and material harmony tailored for modern residential, corporate, and outdoor environments.",
    tag: "Residential & Commercial",
  },
  {
    number: "02",
    title: "Manufacturing",
    description:
      "Precision joinery, kiln-dried timber, and vetted upholstery fabrics engineered to withstand coastal humidity and daily use.",
    tag: "Quality Controlled",
  },
  {
    number: "03",
    title: "Sales and delivery",
    description:
      "Dedicated showroom consultations in Mombasa paired with careful white-glove logistics and installation across Kenya.",
    tag: "Mombasa & Nationwide",
  },
] as const;

export function Capabilities() {
  return (
    <section className="border-y border-border bg-secondary">
      <FadeRise>
        <div className="mx-auto max-w-content px-6 py-16 md:py-24">
          <div className="mb-12">
            <p className="mb-2 text-xs font-medium uppercase tracking-label text-foreground">
              Capabilities
            </p>
            {/* Phase 5.1: section heading slides in gently (DESIGN.md §6). */}
            <FadeRise x={-24}>
              <h2 className="font-heading text-3xl tracking-tight text-foreground md:text-4xl">
                An integrated approach to furniture
              </h2>
            </FadeRise>
          </div>
          <ul className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {pillars.map((pillar) => (
              <li key={pillar.number}>
                <article className="flex h-full flex-col justify-between border border-border bg-background p-8">
                  <div>
                    <p className="mb-6 text-xs font-medium uppercase tracking-label text-primary">
                      {pillar.number}
                    </p>
                    <h3 className="font-heading text-2xl text-foreground">
                      {pillar.title}
                    </h3>
                    <p className="mt-3 text-sm leading-5 text-muted-foreground">
                      {pillar.description}
                    </p>
                  </div>
                  <div className="mt-8 border-t border-border pt-4">
                    <p className="text-xs font-medium uppercase tracking-label text-foreground">
                      {pillar.tag}
                    </p>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </div>
      </FadeRise>
    </section>
  );
}
