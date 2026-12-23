/** @type {import('prettier').Config} */
const config = {
  plugins: ["prettier-plugin-tailwindcss"],
  // Sorts the theme's own classes (bg-muted, bg-field, ...) like Tailwind's, as shadcn ships them.
  tailwindStylesheet: "./src/styles/index.css",
};

export default config;
