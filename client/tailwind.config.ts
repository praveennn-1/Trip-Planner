import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "var(--bg-canvas)",
        surface: "var(--bg-surface)",
        "surface-muted": "var(--bg-surface-muted)",
        "brand-indigo": "var(--brand-indigo)",
        "brand-saffron": "var(--brand-saffron)",
        "brand-teal": "var(--brand-teal)",
        "brand-accent": "var(--brand-accent)",
        "powder-blue": "#ADC7E9",
        "midnight-navy": "#0B1328",
        "text-primary": "var(--text-primary)",
        "text-secondary": "var(--text-secondary)",
        "border-subtle": "var(--border-subtle)",
      },
      fontFamily: {
        sans: [
          "var(--font-sans)",
          "var(--font-tamil)",
          "var(--font-devanagari)",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
        display: [
          "var(--font-display)",
          "var(--font-sans)",
          "var(--font-tamil)",
          "var(--font-devanagari)",
          "sans-serif",
        ],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
