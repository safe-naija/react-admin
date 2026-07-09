import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy:    { DEFAULT: "#0A1628", light: "#152238", dark: "#060F1A" },
        danger:  { DEFAULT: "#E53935", bg: "#FCEBEB", border: "#F5C6C6" },
        warning: { DEFAULT: "#F57C00", bg: "#FEF3E2", border: "#F9D89A" },
        success: { DEFAULT: "#2E7D32", bg: "#EAF3DE", border: "#A8D5A2" },
        info:    { DEFAULT: "#378ADD", bg: "#E6F1FB", border: "#A8CCEF" },
        border:  "#E3E5E9",
        surface: "#FFFFFF",
        muted:   "#9AA4B2",
      },
      fontFamily: { sans: ["Inter", "system-ui", "sans-serif"] },
    },
  },
  plugins: [],
};
export default config;
