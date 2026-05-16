/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "#0A0A0F",
        card: "#111118",
        accent: {
          blue: "#2563EB",
          DEFAULT: "#2563EB"
        },
        success: "#10B981",
        alert: "#F59E0B",
        border: "#1f1f2e",
        muted: "#8b8b9d"
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      }
    }
  },
  plugins: []
};
