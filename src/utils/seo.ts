import { BLOG_POSTS, getBlogPostBySlug } from '../data/blogPosts';
import { getCategoryMeta, getToolById } from '../data/catalog';
import { CREATOR_NAME, SITE_NAME, SITE_URL } from '../config/support';
import { getCanonicalToolSlug, routeToPath } from './router';
import type { ActiveRoute, CategoryMeta, ToolItem } from '../types/jellykit';

export interface RouteSeoMeta {
  title: string;
  description: string;
  canonicalUrl: string;
  robots: string;
  ogType: 'website' | 'article';
  jsonLd: Record<string, unknown>[];
}

function clampDescription(text: string, maxLen = 158): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 90 ? cut.slice(0, lastSpace) : cut).replace(/[.,;:!?-]+$/, '')}.`;
}

export function getRouteSeoMeta(route: ActiveRoute): RouteSeoMeta {
  const path = routeToPath(route);
  const canonicalUrl = `${SITE_URL}${path}`;
  const ogImage = `${SITE_URL}/og-image.png`;

  switch (route.view) {
    case 'dashboard': {
      const description =
        'Free privacy-first browser tools for PDFs, images, audio, video, code & data. Runs 100% locally in your browser with zero uploads or accounts.';
      return {
        title: `${SITE_NAME} — Local Utility Workbench`,
        description,
        canonicalUrl,
        robots: 'index, follow',
        ogType: 'website',
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: SITE_NAME,
            url: `${SITE_URL}/`,
            description,
            potentialAction: {
              '@type': 'SearchAction',
              target: `${SITE_URL}/?q={search_term_string}`,
              'query-input': 'required name=search_term_string',
            },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: SITE_NAME,
            url: `${SITE_URL}/`,
            logo: `${SITE_URL}/apple-touch-icon.png`,
            founder: { '@type': 'Person', name: CREATOR_NAME },
          },
        ],
      };
    }

    case 'category': {
      const cat = getCategoryMeta(route.categoryId);
      const description = clampDescription(
        `${cat.name}: ${cat.description} ${cat.count} free local browser tools with zero uploads or sign-up required.`
      );
      return {
        title: `${cat.name} | Free, No Upload | ${SITE_NAME}`,
        description,
        canonicalUrl,
        robots: 'index, follow',
        ogType: 'website',
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: `${cat.name} — ${SITE_NAME}`,
            description,
            url: canonicalUrl,
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
              { '@type': 'ListItem', position: 2, name: cat.name, item: canonicalUrl },
            ],
          },
        ],
      };
    }

    case 'tool': {
      const tool = getToolById(route.toolId);
      if (!tool) {
        return getRouteSeoMeta({ view: 'dashboard' });
      }
      const cat = getCategoryMeta(tool.category);
      const slug = getCanonicalToolSlug(tool.id);
      const description = clampDescription(
        `${tool.name} online for free — ${tool.description} Runs locally in your browser with zero file uploads or accounts.`
      );
      return {
        title: `${tool.name} | Free, No Upload | ${SITE_NAME}`,
        description,
        canonicalUrl: `${SITE_URL}/tools/${slug}/`,
        robots: 'index, follow',
        ogType: 'website',
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'WebApplication',
            name: tool.name,
            description,
            url: `${SITE_URL}/tools/${slug}/`,
            image: ogImage,
            applicationCategory: 'UtilitiesApplication',
            operatingSystem: 'Any',
            browserRequirements: 'Requires JavaScript',
            offers: {
              '@type': 'Offer',
              price: '0',
              priceCurrency: 'USD',
            },
            creator: {
              '@type': 'Person',
              name: CREATOR_NAME,
            },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
              {
                '@type': 'ListItem',
                position: 2,
                name: cat.name,
                item: `${SITE_URL}/${cat.id}/`,
              },
              {
                '@type': 'ListItem',
                position: 3,
                name: tool.name,
                item: `${SITE_URL}/tools/${slug}/`,
              },
            ],
          },
        ],
      };
    }

    case 'blog': {
      const post = route.slug ? getBlogPostBySlug(route.slug) : undefined;
      if (post) {
        const description = clampDescription(post.excerpt);
        return {
          title: `${post.title} | ${SITE_NAME}`,
          description,
          canonicalUrl,
          robots: 'index, follow',
          ogType: 'article',
          jsonLd: [
            {
              '@context': 'https://schema.org',
              '@type': 'Article',
              headline: post.title,
              description,
              datePublished: '2026-12-11',
              author: { '@type': 'Person', name: post.author },
              publisher: {
                '@type': 'Organization',
                name: SITE_NAME,
                logo: { '@type': 'ImageObject', url: `${SITE_URL}/apple-touch-icon.png` },
              },
              mainEntityOfPage: canonicalUrl,
            },
            {
              '@context': 'https://schema.org',
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
                { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_URL}/blog/` },
                { '@type': 'ListItem', position: 3, name: post.title, item: canonicalUrl },
              ],
            },
          ],
        };
      }
      const description =
        'Guides and comparisons from Jellykit on editing PDFs, images, audio, data, and code locally in your browser without uploading files.';
      return {
        title: `${SITE_NAME} Blog: Private, Free Online Tools`,
        description,
        canonicalUrl,
        robots: 'index, follow',
        ogType: 'website',
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'Blog',
            name: `${SITE_NAME} Blog`,
            url: canonicalUrl,
            description,
            blogPost: BLOG_POSTS.map((p) => ({
              '@type': 'BlogPosting',
              headline: p.title,
              url: `${SITE_URL}/blog/${p.slug}/`,
            })),
          },
        ],
      };
    }

    case 'privacy':
      return {
        title: `Privacy Center | ${SITE_NAME}`,
        description:
          'How Jellykit processes files purely in browser memory with zero uploads, zero accounts, and local-only storage.',
        canonicalUrl,
        robots: 'index, follow',
        ogType: 'website',
        jsonLd: [],
      };

    case 'contact':
      return {
        title: `Contact | ${SITE_NAME}`,
        description: `Contact ${SITE_NAME} maintainer ${CREATOR_NAME} for bug reports, tool requests, feedback, or sponsorship inquiries.`,
        canonicalUrl,
        robots: 'index, follow',
        ogType: 'website',
        jsonLd: [],
      };

    case 'recent':
      return {
        title: `Recent Files | ${SITE_NAME}`,
        description: 'Files recently opened in Jellykit on this browser device.',
        canonicalUrl,
        robots: 'noindex, follow',
        ogType: 'website',
        jsonLd: [],
      };

    case 'favorites':
      return {
        title: `Your Tools | ${SITE_NAME}`,
        description: 'Starred favorite tools saved locally in this browser.',
        canonicalUrl,
        robots: 'noindex, follow',
        ogType: 'website',
        jsonLd: [],
      };

    case 'settings':
      return {
        title: `Settings | ${SITE_NAME}`,
        description: 'Theme, language, and local browser storage settings for Jellykit.',
        canonicalUrl,
        robots: 'noindex, follow',
        ogType: 'website',
        jsonLd: [],
      };
  }
}

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function upsertJsonLd(blocks: Record<string, unknown>[]): void {
  const existing = document.getElementById('jellykit-jsonld');
  if (blocks.length === 0) {
    existing?.remove();
    return;
  }
  const script = existing ?? document.createElement('script');
  script.id = 'jellykit-jsonld';
  script.setAttribute('type', 'application/ld+json');
  script.textContent = JSON.stringify(blocks.length === 1 ? blocks[0] : blocks);
  if (!existing) {
    document.head.appendChild(script);
  }
}

export function applyRouteSeo(route: ActiveRoute): void {
  const meta = getRouteSeoMeta(route);
  document.title = meta.title;

  upsertMetaTag('name', 'description', meta.description);
  upsertMetaTag('name', 'robots', meta.robots);
  upsertCanonical(meta.canonicalUrl);

  upsertMetaTag('property', 'og:title', meta.title);
  upsertMetaTag('property', 'og:description', meta.description);
  upsertMetaTag('property', 'og:type', meta.ogType);
  upsertMetaTag('property', 'og:url', meta.canonicalUrl);
  upsertMetaTag('property', 'og:site_name', SITE_NAME);

  upsertMetaTag('name', 'twitter:title', meta.title);
  upsertMetaTag('name', 'twitter:description', meta.description);

  upsertJsonLd(meta.jsonLd);
}

export interface ToolSeoContent {
  overview: string;
  steps: string[];
  faqs: { q: string; a: string }[];
}

export function buildToolSeoContent(tool: ToolItem, cat: CategoryMeta): ToolSeoContent {
  const inputLabel = tool.inputTag ? `${tool.inputTag} files or content` : 'your inputs';

  const overview = `${tool.name} is a free, browser-native ${cat.shortName.toLowerCase()} utility on ${SITE_NAME}. ${tool.description} Every calculation and transformation runs locally inside your current browser tab without uploading files to any server.`;

  const steps = tool.inputTag
    ? [
        `Select or drop ${inputLabel} into the workspace above (or paste directly from your clipboard).`,
        `Adjust any options, presets, or format settings — updates compute instantaneously in browser memory.`,
        `Copy the output or download the finished file straight to your device with zero watermarks.`,
      ]
    : [
        `Enter or paste your values, text, or parameters into the ${tool.name} workspace above.`,
        `Customize options or modes to preview live results immediately inside your browser.`,
        `Copy, print, or export the generated output locally — nothing is sent over the network.`,
      ];

  const faqs = [
    {
      q: `Does ${tool.name} upload my files or data to a server?`,
      a: `No. ${tool.name} executes entirely on your device using standard Web APIs (JavaScript, Canvas, Web Crypto, and local browser buffers). Your files and inputs never leave your browser.`,
    },
    {
      q: `Is ${tool.name} free and does it work offline?`,
      a: `Yes, it is completely free with no account or daily usage caps. Once loaded in your browser tab, it continues running even without an internet connection.`,
    },
    {
      q: `What browsers and devices are supported?`,
      a: `${tool.name} works on modern desktop and mobile browsers including Chrome, Edge, Firefox, and Safari. Very large media or PDF files depend only on your device's available tab memory.`,
    },
  ];

  return { overview, steps, faqs };
}
