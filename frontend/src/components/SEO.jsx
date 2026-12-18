import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const SITE_URL = "https://superiormasterintl.tribe-app.app";
const SITE_NAME = "Superior Master International";
const DEFAULT_IMAGE = `${SITE_URL}/icon.jpg`;

const SEO_DATA = {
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

const PRIVATE_PREFIXES = [
  "/admin",
  "/advertiser",
  "/advertise",
  "/advert",
  "/advertising/boost",
];

function setMeta(attribute, key, content) {
  let element = document.head.querySelector(
    `meta[${attribute}="${key}"]`
  );

  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }

  element.setAttribute("content", content);
}

function setCanonical(url) {
  let element = document.head.querySelector(
    'link[rel="canonical"]'
  );

  if (!element) {
    element = document.createElement("link");
    element.setAttribute("rel", "canonical");
    document.head.appendChild(element);
  }

  element.setAttribute("href", url);
}

function removeCanonical() {
  document.head
    .querySelector('link[rel="canonical"]')
    ?.remove();
}

export default function SEO() {
  const location = useLocation();

  useEffect(() => {
    const pathname =
      location.pathname.replace(/\/+$/, "") || "/";

    const isPrivate = PRIVATE_PREFIXES.some(
      (prefix) =>
        pathname === prefix ||
        pathname.startsWith(`${prefix}/`)
    );

    const page = SEO_DATA[pathname];

    if (isPrivate || !page) {
      document.title = `Page | ${SITE_NAME}`;

      setMeta("name", "robots", "noindex, nofollow");

      removeCanonical();

      return;
    }

    const canonicalUrl = `${SITE_URL}${pathname}`;

    document.title = page.title;

    setMeta("name", "description", page.description);
    setMeta("name", "robots", "index, follow");

    setMeta("property", "og:type", "website");
    setMeta("property", "og:title", page.title);
    setMeta("property", "og:description", page.description);
    setMeta("property", "og:url", canonicalUrl);
    setMeta("property", "og:site_name", SITE_NAME);
    setMeta("property", "og:image", DEFAULT_IMAGE);
    setMeta("property", "og:image:alt", SITE_NAME);

    setMeta("name", "twitter:card", "summary");
    setMeta("name", "twitter:title", page.title);
    setMeta("name", "twitter:description", page.description);
    setMeta("name", "twitter:image", DEFAULT_IMAGE);

    setCanonical(canonicalUrl);
  }, [location.pathname]);

  return null;
}