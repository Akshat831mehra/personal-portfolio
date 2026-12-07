/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0d0a0b",
        coal: "#120b0d",
        surface: "#1a1013",
        wine: {
          DEFAULT: "#722F37",
          bright: "#B23A48",
          deep: "#4a1d23",
        },
        rose: "#E8A3AD",
        paper: "#F3EDEE",
        muted: "#A89A9D",
        line: "rgba(255,255,255,0.08)",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["DM Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      letterSpacing: {
        label: "0.18em",
      },
      maxWidth: {
        page: "1200px",
      },
      boxShadow: {
        wine: "0 0 0 1px rgba(178,58,72,0.35), 0 18px 60px -24px rgba(114,47,55,0.65)",
        lift: "0 24px 70px -32px rgba(0,0,0,0.9)",
      },
      keyframes: {
        pulseDot: {
          "0%, 100%": { opacity: "0.35", transform: "scale(0.8)" },
          "50%": { opacity: "1", transform: "scale(1)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "0% 50%" },
          "100%": { backgroundPosition: "200% 50%" },
        },
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
      },
      animation: {
        "pulse-dot": "pulseDot 2.4s ease-in-out infinite",
        shimmer: "shimmer 7s linear infinite",
        marquee: "marquee 36s linear infinite",
      },
    },
  },
  plugins: [],
};
