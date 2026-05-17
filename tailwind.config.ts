import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: "oklch(98% 0.012 92)",
        paper: "oklch(96.5% 0.012 96)",
        ink: "oklch(22% 0.022 132)",
        muted: "oklch(48% 0.028 132)",
        sage: {
          50: "oklch(96% 0.035 142)",
          100: "oklch(91% 0.055 142)",
          200: "oklch(84% 0.075 142)",
          300: "oklch(75% 0.09 142)",
          500: "oklch(55% 0.11 142)",
          700: "oklch(38% 0.09 142)"
        },
        limeleaf: "oklch(78% 0.13 125)",
        apricot: "oklch(84% 0.08 65)",
        skysoft: "oklch(88% 0.05 220)"
      },
      boxShadow: {
        panel: "0 18px 55px rgba(58, 78, 54, 0.10)",
        soft: "0 8px 25px rgba(58, 78, 54, 0.08)"
      },
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "system-ui",
          "sans-serif"
        ]
      }
    },
  },
  plugins: [],
} satisfies Config;
