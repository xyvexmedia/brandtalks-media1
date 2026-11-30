import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: 'class',
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Deep navy sidebar & purple theme variables:
        sidebar: {
          DEFAULT: "#0D102B", // Deep navy sidebar #0D102B
          hover: "#1A1D3D",
          selected: "#743CF5", // Primary purple #743CF5
          selectedGradient: "#A65CFF", // Purple gradient accent #A65CFF
          text: "#FFFFFF",
          muted: "#8E92BC", // Softer inactive icons
        },
        primary: {
          DEFAULT: "#743CF5", // Primary purple #743CF5
          hover: "#6229EE",
          gradient: "#A65CFF",
          light: "#F5F0FF",
        },
        heading: "#17182D", // Headings #17182D
        page: {
          bg: "#F8F9FD", // Main background #F8F9FD
        },
        surface: {
          DEFAULT: "#FFFFFF", // White cards and top bar #FFFFFF
          border: "#EBEDF5", // Borders #EBEDF5
          secondary: "#73788D", // Secondary text #73788D
        },
        // CRM legacy aliases mapped to new theme:
        crm: {
          bg: "#F8F9FD",
          card: "#FFFFFF",
          primary: "#743CF5", // Primary purple
          primaryHover: "#6229EE",
          primaryLight: "#F5F0FF",
          navy: "#17182D", // Headings
          slate: "#73788D", // Secondary text
          border: "#EBEDF5", // Borders
        },
        // Dashboard card pastel colors:
        pastel: {
          lavender: "#F5F0FF",
          mint: "#EFFBF5",
          peach: "#FFF7ED",
          blue: "#EFF6FF",
          teal: "#EFFBF9",
          rose: "#FFF1F4",
        },
      },
      boxShadow: {
        crm: "0 1px 3px 0 rgba(0, 0, 0, 0.04), 0 1px 2px -1px rgba(0, 0, 0, 0.04)",
        crmHover: "0 4px 6px -1px rgba(0, 0, 0, 0.06), 0 2px 4px -2px rgba(0, 0, 0, 0.06)",
      },
    },
  },
  plugins: [],
};

export default config;
