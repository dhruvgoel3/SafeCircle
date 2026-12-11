import type { Config } from "tailwindcss";

/**
 * SafeCircle design tokens, based on the reference style:
 * warm near-black ink on white / warm-white surfaces, one electric-lime accent,
 * forest greens for featured surfaces, flat 0-radius cards, no shadows.
 * Token names are semantic so components read clearly.
 */
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // surfaces
        mist: "#FFFFFF", // page canvas
        paper: "#F5F5F2", // warm surface: cards, sections
        // ink
        ink: {
          DEFAULT: "#11110D",
          soft: "#4F4F48",
          faint: "#8A8B85",
        },
        line: {
          DEFAULT: "rgba(17,17,13,0.11)",
          strong: "rgba(17,17,13,0.22)",
        },
        // the one accent
        lime: {
          DEFAULT: "#D1F470",
          soft: "#EEF9CF",
        },
        // featured / staff surfaces
        forest: {
          DEFAULT: "#203524",
          grove: "#2D4C33",
        },
        // "haven" = SafeCircle green, now the deep grove family
        haven: {
          DEFAULT: "#2D4C33",
          deep: "#203524",
          soft: "#EEF9CF",
          wash: "#F5F5F2",
        },
        // functional status colours, kept muted
        amber: { DEFAULT: "#8A5A00", soft: "#F6EBD3" },
        alarm: { DEFAULT: "#A3261C", soft: "#F7E3E0" },
        slateblue: { DEFAULT: "#203524", soft: "#E7ECE5" },
        stone: "#90918C",
      },
      fontFamily: {
        display: ["var(--font-sans)", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        none: "0px",
        sm: "4px", // tags
        DEFAULT: "12px", // inputs
        lg: "0px", // cards: flat
        xl: "16px", // buttons, product embeds
        "3xl": "40px", // featured banners
      },
      letterSpacing: {
        airy: "0.054em",
      },
      maxWidth: {
        prose: "64ch",
        page: "1200px",
      },
      keyframes: {
        "ring-in": {
          "0%": { opacity: "0", transform: "scale(0.6)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(4px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "rise": {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "slide-in": {
          "0%": { opacity: "0", transform: "translateX(24px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        "pop": {
          "0%": { transform: "scale(0.85)" },
          "60%": { transform: "scale(1.08)" },
          "100%": { transform: "scale(1)" },
        },
        "pulse-ring": {
          "0%": { boxShadow: "0 0 0 0 rgba(209,244,112,0.9)" },
          "100%": { boxShadow: "0 0 0 12px rgba(209,244,112,0)" },
        },
        "grow-x": {
          "0%": { transform: "scaleX(0)" },
          "100%": { transform: "scaleX(1)" },
        },
        "spin-slow": {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
      },
      animation: {
        "ring-in": "ring-in 600ms cubic-bezier(.2,.8,.2,1) both",
        "fade-in": "fade-in 280ms ease-out both",
        rise: "rise 520ms cubic-bezier(.2,.8,.2,1) both",
        "slide-in": "slide-in 420ms cubic-bezier(.2,.8,.2,1) both",
        pop: "pop 360ms cubic-bezier(.2,.8,.2,1) both",
        "pulse-ring": "pulse-ring 1.6s ease-out infinite",
        "grow-x": "grow-x 900ms cubic-bezier(.2,.8,.2,1) both",
        "spin-slow": "spin-slow 60s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
