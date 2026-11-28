import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: "#F7F1E6",
        paper: "#FFFDF9",
        ink: "#3F3A33",
        muted: "#8C8275",
        line: "#EDE4D6",
        rose: {
          50: "#FBF1F2",
          100: "#F6DFE2",
          200: "#EFC7CD",
          300: "#E3ADB6",
          400: "#D69AA5",
          500: "#C98B97",
          600: "#B2717D",
          700: "#8F5863",
        },
        sage: {
          100: "#E8EFE4",
          300: "#C3D5BB",
          500: "#8FAE85",
          700: "#5F7C58",
        },
        sky: {
          100: "#E6EEF4",
          300: "#B9CEDD",
          600: "#5F86A0",
        },
        sand: {
          100: "#F4E9D8",
          300: "#E3CFAF",
          500: "#C9A97C",
        },
      },
      boxShadow: {
        office: "0 1px 2px rgba(93,74,52,0.04), 0 18px 40px -28px rgba(93,74,52,0.45)",
        pin: "0 6px 18px -8px rgba(93,74,52,0.55)",
        tab: "0 10px 24px -14px rgba(143,88,99,0.8)",
      },
      borderRadius: {
        "4xl": "2rem",
        "5xl": "2.5rem",
      },
      fontFamily: {
        sans: [
          "Pretendard",
          "-apple-system",
          "BlinkMacSystemFont",
          "Apple SD Gothic Neo",
          "Malgun Gothic",
          "sans-serif",
        ],
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        pop: {
          "0%": { transform: "scale(0.94)", opacity: "0" },
          "60%": { transform: "scale(1.02)", opacity: "1" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        pulseSoft: {
          "0%,100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.45", transform: "scale(0.86)" },
        },
      },
      animation: {
        fadeUp: "fadeUp 260ms ease-out both",
        fadeIn: "fadeIn 220ms ease-out both",
        pop: "pop 240ms ease-out both",
        pulseSoft: "pulseSoft 2.2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
