// The site's public home; the sitemap, robots.txt and llms.txt resolve against
// it (and the pages' own heads: scripts/postexport.mjs). On Vercel it is the project's production
// domain - Vercel sets it at build time on every deployment, previews included,
// so a preview's canonicals and social card still name production. A build
// anywhere else names the same production address; the old GitHub Pages one
// only redirects to it now (scripts/pages-redirect.mjs).
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const siteUrl = vercelHost ? `https://${vercelHost}` : "https://articya.vercel.app";
