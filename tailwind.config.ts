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
