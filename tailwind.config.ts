import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: "#0B111A",
          light: "#F4F8FC",
        },
        surface: {
          DEFAULT: "#111A26",
          soft: "#162231",
          light: "#FFFFFF",
        },
        ink: {
          DEFAULT: "#F4F7FA",
          muted: "#AAB7C4",
          light: "#14202B",
          "light-muted": "#607080",
        },
        accent: {
          DEFAULT: "#6EC8FF",
          soft: "#A9DFFF",
          light: "#168BD1",
        },
        mastered: "#3ECF8E",
        attention: "#F5C451",
        weak: "#F2685B",
        advanced: "#B79CFF",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "Inter", "system-ui", "sans-serif"],
      },
      borderRadius: {
        card: "18px",
        lg2: "20px",
      },
      boxShadow: {
        glow: "0 0 40px -10px rgba(110, 200, 255, 0.25)",
        soft: "0 8px 30px -12px rgba(0, 0, 0, 0.5)",
      },
      backdropBlur: {
        glass: "18px",
      },
      keyframes: {
        breathe: {
          "0%, 100%": { opacity: "0.7", transform: "scale(1)" },
          "50%": { opacity: "1", transform: "scale(1.06)" },
        },
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        drift: {
          "0%": { transform: "translate(0,0)" },
          "50%": { transform: "translate(20px,-16px)" },
          "100%": { transform: "translate(0,0)" },
        },
      },
      animation: {
        breathe: "breathe 3.2s ease-in-out infinite",
        "fade-up": "fade-up 0.6s ease-out both",
        drift: "drift 14s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
