/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        bps: "#00549E",
        "bps-dark": "#07396b",
        canvas: "#F4F7FA",
      },
      boxShadow: {
        card: "0 12px 40px rgba(20, 57, 91, 0.08)",
      },
    },
  },
  plugins: [],
};
