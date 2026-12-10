import { useEffect } from "react";

const BASE_URL = "https://makaziflow.co.ke";
const DEFAULT_TITLE = "MakaziFlow | Smart Property Management Platform";
const DEFAULT_DESC = "Manage properties, tenants, rent payments and expenses with MakaziFlow. Simplify your property management with one centralized platform.";
const DEFAULT_KEYWORDS = "MakaziFlow, property management software Kenya, rental management Kenya, property management platform Africa, M-Pesa rent collection, landlord software Kenya, tenant management system, property managers Kenya, AfrinexTech";
const DEFAULT_OG_IMAGE = `${BASE_URL}/opengraph.jpg`;
const PUBLIC_NAVIGATION = [
  { name: "Home", path: "/" },
  { name: "Features", path: "/features" },
  { name: "How It Works", path: "/how-it-works" },
  { name: "Pricing", path: "/pricing" },
  { name: "About", path: "/about" },
  { name: "Contact", path: "/contact" },
  { name: "Login", path: "/login" },
  { name: "Get Started", path: "/register" }
];

function setMetaTag(attributeName, attributeValue, content) {
  let element = document.querySelector(`meta[${attributeName}="${attributeValue}"]`);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attributeName, attributeValue);
    document.head.appendChild(element);
  }
  element.setAttribute("content", content);
}

function setCanonical(href) {
  let element = document.querySelector('link[rel="canonical"]');
  if (!element) {
    element = document.createElement("link");
    element.setAttribute("rel", "canonical");
    document.head.appendChild(element);
  }
  element.setAttribute("href", href);
}

function setJsonLd(schemaData) {
  let script = document.getElementById("seo-jsonld");
  if (!script) {
    script = document.createElement("script");
    script.setAttribute("type", "application/ld+json");
    script.setAttribute("id", "seo-jsonld");
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(schemaData);
}

export default function SEO({
  title,
  description = DEFAULT_DESC,
  keywords = DEFAULT_KEYWORDS,
  canonicalPath = "",
  ogImage = DEFAULT_OG_IMAGE,
  ogType = "website",
  noIndex = false,
  structuredData = null,
  aggregateRating = null,
}) {
  useEffect(() => {
    // 1. Title
    const fullTitle = title
      ? (title.toLowerCase().includes("makaziflow") ? title : `${title} | MakaziFlow`)
      : DEFAULT_TITLE;
    document.title = fullTitle;

    // 2. Canonical URL
    const fullCanonical = canonicalPath.startsWith("http")
      ? canonicalPath
      : `${BASE_URL}${canonicalPath.startsWith("/") ? canonicalPath : `/${canonicalPath}`}`;
    setCanonical(fullCanonical);

    // 3. Core Meta Tags
    setMetaTag("name", "description", description);
    setMetaTag("name", "keywords", keywords);
    setMetaTag("name", "author", "AfrinexTech");
    setMetaTag("name", "robots", noIndex ? "noindex, nofollow" : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1");

    // 4. Open Graph / Social Media
    setMetaTag("property", "og:title", fullTitle);
    setMetaTag("property", "og:description", description);
    setMetaTag("property", "og:type", ogType);
    setMetaTag("property", "og:url", fullCanonical);
    setMetaTag("property", "og:image", ogImage);
    setMetaTag("property", "og:site_name", "MakaziFlow by AfrinexTech");

    // 5. Twitter Card
    setMetaTag("name", "twitter:card", "summary_large_image");
    setMetaTag("name", "twitter:site", "@AfrinexTech");
    setMetaTag("name", "twitter:title", fullTitle);
    setMetaTag("name", "twitter:description", description);
    setMetaTag("name", "twitter:image", ogImage);

    // 6. Schema.org Structured Data (JSON-LD)
    const defaultSchema = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "SoftwareApplication",
          "name": "MakaziFlow",
          "applicationCategory": "BusinessApplication",
          "operatingSystem": "Web, iOS, Android",
          "url": BASE_URL,
          ...(aggregateRating && aggregateRating.reviewCount > 0
            ? {
                "aggregateRating": {
                  "@type": "AggregateRating",
                  "ratingValue": String(aggregateRating.ratingValue),
                  "reviewCount": String(aggregateRating.reviewCount),
                  "bestRating": "5",
                  "worstRating": "1"
                }
              }
            : {}),
          "creator": {
            "@id": "https://afrinextech.co.ke/#organization"
          },
          "description": description
        },
        {
          "@type": "Organization",
          "@id": "https://afrinextech.co.ke/#organization",
          "name": "AfriNexTech",
          "url": "https://afrinextech.co.ke",
          "email": "info@makaziflow.co.ke",
          "telephone": "+254790264792",
          "address": {
            "@type": "PostalAddress",
            "addressCountry": "KE"
          },
          "contactPoint": {
            "@type": "ContactPoint",
            "telephone": "+254790264792",
            "email": "support@makaziflow.co.ke",
            "contactType": "customer support",
            "areaServed": ["KE", "Africa"]
          }
        },
        ...PUBLIC_NAVIGATION.map(({ name, path }) => ({
          "@type": "SiteNavigationElement",
          "name": name,
          "url": `${BASE_URL}${path}`
        }))
      ]
    };

    setJsonLd(structuredData || defaultSchema);
  }, [title, description, keywords, canonicalPath, ogImage, ogType, noIndex, structuredData, aggregateRating]);

  return null;
}

