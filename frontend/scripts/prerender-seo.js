import fs from "node:fs";
import path from "node:path";

const SITE_URL = "https://superiormasterintl.tribe-app.app";
const SITE_NAME = "Superior Master International";
const IMAGE = `${SITE_URL}/icon.jpg`;

const PAGES = {
  "/": {
    title: "Superior Master International | Technology, Media & Innovation",
    description:
      "Superior Master International is a technology and media company behind Superior News and Tribe, building digital platforms that connect people and information.",
  },

  "/about": {
    title: "About Us | Superior Master International",
    description:
      "Discover Superior Master International, our vision, mission and commitment to building digital platforms for media, technology and innovation.",
  },

  "/platforms": {
    title: "Our Digital Platforms | Superior Master International",
    description:
      "Explore the digital platforms built by Superior Master International, including Superior News and Tribe.",
  },

  "/tribe": {
    title: "Tribe | Find Your Tribe",
    description:
      "Discover Tribe, a social discovery platform designed to connect people through shared interests, communities and meaningful interactions.",
  },

  "/contact": {
    title: "Contact Us | Superior Master International",
    description:
      "Get in touch with Superior Master International for business enquiries, partnerships, support and other questions.",
  },

  "/privacy": {
    title: "Privacy Policy | Superior Master International",
    description:
      "Read the privacy policy of Superior Master International and learn how information is handled across our digital platforms.",
  },

  "/terms": {
    title: "Terms of Service | Superior Master International",
    description:
      "Read the terms and conditions governing the use of Superior Master International websites and digital services.",
  },

  "/guidelines": {
    title: "Community Guidelines | Superior Master International",
    description:
      "Learn the standards and guidelines that help maintain respectful and responsible interactions across our platforms.",
  },

  "/tribe-safety": {
    title: "Tribe Safety | Superior Master International",
    description:
      "Learn about safety, responsible interactions and user protection on the Tribe social discovery platform.",
  },

  "/delete-account": {
    title: "Delete Your Account | Superior Master International",
    description:
      "Find instructions for requesting deletion of your account and associated information on our platform.",
  },
};

const DIST = path.resolve("dist");
const TEMPLATE = path.join(DIST, "index.html");

if (!fs.existsSync(TEMPLATE)) {
  throw new Error("Vite build output not found: dist/index.html");
}

const escapeHtml = (value) =>
  value.replaceAll("&", "&amp;").replaceAll('"', "&quot;");

function replaceMeta(html, attribute, key, content) {
  const escaped = escapeHtml(content);

  const pattern = new RegExp(
    `<meta\\b(?=[^>]*\\b${attribute}=["']${key}["'])[^>]*>`,
    "i"
  );

  const replacement =
    `<meta ${attribute}="${key}" content="${escaped}" />`;

  if (!pattern.test(html)) {
    throw new Error(`Missing metadata tag: ${attribute}="${key}"`);
  }

  return html.replace(pattern, replacement);
}

function generatePage(html, pathname, page) {
  const canonical = `${SITE_URL}${pathname}`;

  html = html.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${page.title}</title>`
  );

  html = replaceMeta(html, "name", "description", page.description);
  html = replaceMeta(html, "name", "robots", "index, follow");

  html = replaceMeta(html, "property", "og:title", page.title);
  html = replaceMeta(html, "property", "og:description", page.description);
  html = replaceMeta(html, "property", "og:url", canonical);
  html = replaceMeta(html, "property", "og:site_name", SITE_NAME);
  html = replaceMeta(html, "property", "og:image", IMAGE);

  html = replaceMeta(html, "name", "twitter:title", page.title);
  html = replaceMeta(html, "name", "twitter:description", page.description);
  html = replaceMeta(html, "name", "twitter:image", IMAGE);

  html = html.replace(
    /<link\b(?=[^>]*\brel=["']canonical["'])[^>]*>/i,
    `<link rel="canonical" href="${canonical}" />`
  );

  return html;
}

const template = fs.readFileSync(TEMPLATE, "utf8");

for (const [pathname, page] of Object.entries(PAGES)) {
  const html = generatePage(template, pathname, page);

  const outputDirectory =
    pathname === "/" ? DIST : path.join(DIST, pathname.slice(1));

  fs.mkdirSync(outputDirectory, { recursive: true });

  const outputFile = path.join(outputDirectory, "index.html");

  fs.writeFileSync(outputFile, html, "utf8");

  console.log(`SEO HTML generated: ${pathname}`);
}

console.log("SEO pre-rendering completed.");
