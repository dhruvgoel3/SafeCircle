import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        mist: "#EFF2EE", // page background: pale sage-grey
        paper: "#FFFFFF",
        ink: {
          DEFAULT: "#15202A", // primary text: deep slate
          soft: "#4B5866", // secondary text
          faint: "#7C8893", // hints
        },
        line: {
          DEFAULT: "#DCE2DD",
          strong: "#C3CCC6",
        },
        haven: {
          DEFAULT: "#2C6A5C", // SafeCircle green: safety, calm
          deep: "#1E4C42",
          soft: "#DDEBE5",
          wash: "#EEF5F1",
        },
        amber: {
          DEFAULT: "#A8690F", // needs attention
          soft: "#F8ECD6",
        },
        alarm: {
          DEFAULT: "#A93630", // urgent
          soft: "#F8E4E1",
        },
        slateblue: {
          DEFAULT: "#3F4F8C", // staff accent
          soft: "#E4E8F6",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        sm: "6px",
        DEFAULT: "10px",
        lg: "14px",
        xl: "20px",
      },
      maxWidth: {
        prose: "64ch",
      },
      keyframes: {
        "ring-in": {
          "0%": { opacity: "0", transform: "scale(0.6)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
      },
      animation: {
        "ring-in": "ring-in 600ms cubic-bezier(.2,.8,.2,1) both",
        "fade-in": "fade-in 300ms ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
