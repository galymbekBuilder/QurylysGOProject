/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: "#2563EB",
        "primary-foreground": "#FFFFFF",
        secondary: "#F1F5F9",
        "secondary-foreground": "#1E293B",
        background: "#FFFFFF",
        foreground: "#1E293B",
        muted: "#F1F5F9",
        "muted-foreground": "#64748B",
        card: "#FFFFFF",
        "card-foreground": "#1E293B",
        border: "#E2E8F0",
        destructive: "#EF4444",
        "destructive-foreground": "#FFFFFF",
        success: "#16A34A",
      },
    },
  },
  plugins: [],
};
