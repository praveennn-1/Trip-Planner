const config = {
    darkMode: ["class"],
    content: ["./src/**/*.{js,jsx,ts,tsx}"],
    theme: {
        extend: {
            colors: {
                background: "var(--color-background)",
                surface: "var(--color-surface)",
                "surface-muted": "var(--color-surface-muted)",
                foreground: "var(--color-foreground)",
                "muted-foreground": "var(--color-muted-foreground)",
                border: "var(--color-border)",
                rule: "var(--color-rule)",
                ring: "var(--color-ring)",
                primary: {
                    DEFAULT: "var(--color-primary)",
                    hover: "var(--color-primary-hover)",
                    foreground: "var(--color-primary-foreground)",
                },
                secondary: {
                    DEFAULT: "var(--color-secondary)",
                    foreground: "var(--color-secondary-foreground)",
                },
                accent: {
                    DEFAULT: "var(--color-accent)",
                    hover: "var(--color-accent-hover)",
                    foreground: "var(--color-accent-foreground)",
                    text: "var(--color-accent-text)",
                },
                link: "var(--color-link)",
                hero: {
                    DEFAULT: "var(--color-hero-bg)",
                    surface: "var(--color-hero-surface)",
                    foreground: "var(--color-hero-fg)",
                    muted: "var(--color-hero-muted)",
                    accent: "var(--color-hero-accent)",
                    "accent-foreground": "var(--color-hero-accent-fg)",
                    border: "var(--color-hero-border)",
                },
                success: {
                    DEFAULT: "var(--color-success)",
                    surface: "var(--color-success-surface)",
                    foreground: "var(--color-success-foreground)",
                    border: "var(--color-success-border)",
                },
                info: {
                    DEFAULT: "var(--color-info)",
                    surface: "var(--color-info-surface)",
                    foreground: "var(--color-info-foreground)",
                    border: "var(--color-info-border)",
                },
                warning: {
                    DEFAULT: "var(--color-warning)",
                    surface: "var(--color-warning-surface)",
                    foreground: "var(--color-warning-foreground)",
                    border: "var(--color-warning-border)",
                },
                destructive: {
                    DEFAULT: "var(--color-destructive)",
                    hover: "var(--color-destructive-hover)",
                    surface: "var(--color-destructive-surface)",
                    foreground: "var(--color-destructive-foreground)",
                    text: "var(--color-destructive-text)",
                    border: "var(--color-destructive-border)",
                },
            },
            fontFamily: {
                sans: ["var(--font-jost)", "system-ui", "sans-serif"],
                body: ["var(--font-jost)", "system-ui", "sans-serif"],
                serif: ["var(--font-cormorant)", "Georgia", "serif"],
                display: ["var(--font-cormorant)", "Georgia", "serif"],
                heading: ["var(--font-jost)", "system-ui", "sans-serif"],
                mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Monaco", "Consolas", "monospace"],
            },
        },
    },
    plugins: [],
};
export default config;
