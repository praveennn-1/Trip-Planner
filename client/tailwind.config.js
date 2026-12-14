/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "Inter", "system-ui", "sans-serif"],
      },
      colors: {
        canvas: "var(--bg-canvas)",
        surface: "var(--bg-surface)",
        "surface-muted": "var(--bg-surface-muted)",
        navy: {
          950: "#070D24",
          900: "#0B1437",
          800: "#141F52",
          700: "#1E327C",
          600: "#253B8B",
        },
        accent: {
          DEFAULT: "var(--brand-accent)",
          soft: "var(--brand-accent-soft)",
        },
      },
      boxShadow: {
        card: "0 12px 32px -8px rgba(11, 20, 55, 0.08)",
        "card-hover": "0 18px 40px -10px rgba(11, 20, 55, 0.14)",
        pill: "0 10px 28px -6px rgba(11, 20, 55, 0.16)",
      },
      borderRadius: {
        "3xl": "1.5rem",
        "4xl": "1.75rem",
      },
    },
  },
  plugins: [],
};
