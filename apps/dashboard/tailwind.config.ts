import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: "#07121F",
        mist: "#E9EEF4",
        canvas: "#F4F0E8",
        surge: "#0086FF",
        ember: "#FF6A3D",
        moss: "#235347"
      },
      boxShadow: {
        panel: "0 24px 80px rgba(7, 18, 31, 0.12)"
      }
    }
  },
  plugins: []
};

export default config;
