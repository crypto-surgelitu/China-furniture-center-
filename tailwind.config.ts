import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ivory: "#F8F5F0",
        stone: "#EAE4DB",
        charcoal: "#1D1B1A",
        taupe: "#6E665E",
        hairline: "#D9D1C6",
        "brand-red": "#A4292B",
        whatsapp: "#25D366",
        background: "var(--background)",
        foreground: "var(--foreground)",
      },
      fontFamily: {
        sans: ["var(--font-body)"],
        heading: ["var(--font-heading)"],
        body: ["var(--font-body)"],
      },
      fontSize: {
        // Stitch design-system type scale (project 5487036220347946674,
        // foshan_furniture_design_system.md) — exact export sizes, tracked and
        // weighted per token so components never use arbitrary values.
        // Headings = Cormorant Garamond (pair with font-heading), body/labels =
        // Inter (pair with font-body). DESIGN.md §4.
        "display-lg": [
          "3.5rem",
          { lineHeight: "3.875rem", letterSpacing: "-0.5px", fontWeight: "300" },
        ],
        "display-lg-mobile": [
          "2rem",
          { lineHeight: "2.375rem", letterSpacing: "-0.25px", fontWeight: "300" },
        ],
        "headline-lg": [
          "2.5rem",
          { lineHeight: "2.875rem", letterSpacing: "-0.4px", fontWeight: "400" },
        ],
        "headline-lg-mobile": [
          "1.75rem",
          { lineHeight: "2.125rem", letterSpacing: "-0.2px", fontWeight: "400" },
        ],
        "headline-sm": [
          "1.5rem",
          { lineHeight: "1.875rem", letterSpacing: "-0.15px", fontWeight: "400" },
        ],
        "title-lg": ["1.375rem", { lineHeight: "1.75rem", fontWeight: "400" }],
        "title-md": ["1rem", { lineHeight: "1.5rem", fontWeight: "500" }],
        "body-lg": ["1.0625rem", { lineHeight: "1.75rem" }],
        "body-md": ["0.9375rem", { lineHeight: "1.5rem" }],
        "body-sm": ["0.8125rem", { lineHeight: "1.25rem" }],
        "label-lg": ["0.8125rem", { lineHeight: "1.125rem", fontWeight: "500" }],
        "label-md": ["0.75rem", { lineHeight: "1rem", fontWeight: "500" }],
        "label-sm": ["0.75rem", { lineHeight: "1rem", fontWeight: "500" }],
      },
      maxWidth: {
        // DESIGN.md §5 — max content width 1320px
        content: "1320px",
      },
      letterSpacing: {
        // DESIGN.md §4 — small uppercase labels, 0.12em
        label: "0.12em",
      },
    },
  },
  plugins: [],
};

export default config;
