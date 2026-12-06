/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        forest: "#214d38",
        leaf: "#3c8059",
        lime: "#d8e9be",
        cream: "#f6f8f2",
      },
    },
  },
  plugins: [],
};
