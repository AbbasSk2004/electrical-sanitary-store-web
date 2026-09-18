/**
 * PostCSS configuration.
 *
 * Tailwind CSS v4 is a PostCSS plugin on its own — there is no `tailwind.config.js`
 * any more. Design tokens live in `src/app/globals.css` inside an `@theme` block,
 * which keeps the design system in the same file as the styles that use it.
 */
const config = {
  plugins: {
    '@tailwindcss/postcss': {},
  },
};

export default config;
