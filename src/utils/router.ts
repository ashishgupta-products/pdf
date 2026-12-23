import { CATEGORIES, getCategoryMeta, getToolById } from '../data/catalog';
import { getBlogPostBySlug } from '../data/blogPosts';
import type { ActiveRoute, CategoryId } from '../types/jellykit';

/**
 * Maps Jellykit's canonical /tools/<slug>/ URLs to internal tool IDs
 * so direct URL visits and links work seamlessly across both conventions.
 */
const SLUG_ALIASES: Record<string, string> = {
  'image-compress': 'image-compressor',
  'image-convert': 'image-converter',
  'pdf-merge': 'merge-pdf',
  'pdf-split': 'split-pdf',
  'pdf-compress': 'compress-pdf',
  'pdf-extract': 'extract-pages',
  'pdf-delete-pages': 'delete-pages',
  'pdf-reorder': 'reorder-pages',
  'pdf-rotate': 'rotate-pages',
  'pdf-duplicate': 'duplicate-pages',
  'pdf-reverse': 'reverse-pages',
  'pdf-organizer': 'page-organizer',
  'pdf-sign': 'sign-pdf',
  'pdf-inspector': 'pdf-metadata',
  'pdf-remove-metadata': 'remove-pdf-metadata',
  'pdf-watermark': 'watermark-pdf',
  'pdf-page-numbers': 'page-numbers-pdf',
  'pdf-images': 'pdf-extract-images',
  'pdf-delete-blank': 'remove-pages-range',
  'pdf-compare': 'compare-pdf',
  'pdf-redact': 'redact-pdf',
  'pdf-header-footer': 'header-footer-pdf',
  'pdf-add-date': 'stamp-date-pdf',
  'pdf-bates': 'bates-numbering-pdf',
  'pdf-flatten': 'flatten-pdf',
  'pdf-page-dimensions': 'pdf-page-dimensions',
  'pdf-extract-odd-even': 'extract-odd-even',
  'pdf-n-up': 'nup-pdf',
  'pdf-booklet': 'booklet-pdf',
  'pdf-crop': 'crop-pdf',
  'pdf-resize': 'resize-pdf',
  'pdf-margins': 'margin-pad-pdf',
  'pdf-interleave': 'alternate-mix-pdf',
  'text-to-pdf': 'txt-to-pdf',
  'pdf-search': 'pdf-search',
  'color-tools': 'color-picker',
  'base64-hash': 'base64',
  'svg-viewer': 'svg-tools',
  'zip-tool': 'zip-extractor',
  'zip-create': 'zip-creator',
  'social-character-counter': 'social-char-counter',
  'jwt-inspect': 'token-inspector',
  'video-frames': 'video-frame-extractor',
};

/**
 * Preferred canonical URL slug (reverse map where Jellykit uses a specific slug).
 */
const CANONICAL_SLUGS: Record<string, string> = {
  'stamp-date-pdf': 'pdf-add-date',
  'image-compressor': 'image-compress',
  'image-converter': 'image-convert',
  'merge-pdf': 'pdf-merge',
  'split-pdf': 'pdf-split',
  'compress-pdf': 'pdf-compress',
  'extract-pages': 'pdf-extract',
  'delete-pages': 'pdf-delete-pages',
  'reorder-pages': 'pdf-reorder',
  'rotate-pages': 'pdf-rotate',
  'duplicate-pages': 'pdf-duplicate',
  'reverse-pages': 'pdf-reverse',
  'page-organizer': 'pdf-organizer',
  'sign-pdf': 'pdf-sign',
  'pdf-metadata': 'pdf-inspector',
  'remove-pdf-metadata': 'pdf-remove-metadata',
  'watermark-pdf': 'pdf-watermark',
  'page-numbers-pdf': 'pdf-page-numbers',
  'pdf-extract-images': 'pdf-images',
  'remove-pages-range': 'pdf-delete-blank',
  'compare-pdf': 'pdf-compare',
  'redact-pdf': 'pdf-redact',
  'header-footer-pdf': 'pdf-header-footer',
  'bates-numbering-pdf': 'pdf-bates',
  'flatten-pdf': 'pdf-flatten',
  'extract-odd-even': 'pdf-extract-odd-even',
  'nup-pdf': 'pdf-n-up',
  'booklet-pdf': 'pdf-booklet',
  'crop-pdf': 'pdf-crop',
  'resize-pdf': 'pdf-resize',
  'margin-pad-pdf': 'pdf-margins',
  'alternate-mix-pdf': 'pdf-interleave',
  'txt-to-pdf': 'text-to-pdf',
};

export function resolveToolIdFromSlug(slug: string): string | undefined {
  const normalized = slug.toLowerCase().replace(/^\/+|\/+$/g, '');
  const mapped = SLUG_ALIASES[normalized] ?? normalized;
  return getToolById(mapped)?.id;
}

export function getCanonicalToolSlug(toolId: string): string {
  return CANONICAL_SLUGS[toolId] ?? toolId;
}

export function routeToPath(route: ActiveRoute): string {
  switch (route.view) {
    case 'dashboard':
      return '/';
    case 'category':
      return `/${route.categoryId}/`;
    case 'tool':
      return `/tools/${getCanonicalToolSlug(route.toolId)}/`;
    case 'blog':
      return route.slug ? `/blog/${route.slug}/` : '/blog/';
    case 'recent':
      return '/recent/';
    case 'favorites':
      return '/favorites/';
    case 'privacy':
      return '/privacy/';
    case 'settings':
      return '/settings/';
    case 'contact':
      return route.subject === 'sponsorship' ? '/contact/?subject=sponsorship' : '/contact/';
  }
}

export function pathToRoute(pathname: string, search = ''): ActiveRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { view: 'dashboard' };

  const segments = clean.slice(1).split('/');
  if (segments[0] === 'tools' && segments[1]) {
    const toolId = resolveToolIdFromSlug(segments[1]);
    if (toolId) return { view: 'tool', toolId };
  }

  const first = segments[0];
  if (first === 'blog') {
    const slug = segments[1];
    if (slug && getBlogPostBySlug(slug)) {
      return { view: 'blog', slug };
    }
    return { view: 'blog' };
  }
  if (first === 'recent') return { view: 'recent' };
  if (first === 'favorites') return { view: 'favorites' };
  if (first === 'privacy') return { view: 'privacy' };
  if (first === 'settings') return { view: 'settings' };
  if (first === 'contact') {
    const subject = new URLSearchParams(search).get('subject') === 'sponsorship' ? 'sponsorship' : undefined;
    return subject ? { view: 'contact', subject } : { view: 'contact' };
  }

  if (CATEGORIES.some((c) => c.id === first)) {
    return { view: 'category', categoryId: first as CategoryId };
  }

  return { view: 'dashboard' };
}

export function getRouteTitle(route: ActiveRoute): string {
  switch (route.view) {
    case 'dashboard':
      return 'Jellykit — Local Utility Workbench';
    case 'category':
      return `${getCategoryMeta(route.categoryId).name} | Free, No Upload | Jellykit`;
    case 'tool': {
      const tool = getToolById(route.toolId);
      return tool ? `${tool.name} | Free, No Upload | Jellykit` : 'Tool | Jellykit';
    }
    case 'blog': {
      if (route.slug) {
        const post = getBlogPostBySlug(route.slug);
        if (post) return `${post.title} | Jellykit`;
      }
      return 'Jellykit Blog: Private, Free Online Tools';
    }
    case 'recent':
      return 'Recent Files | Jellykit';
    case 'favorites':
      return 'Your Tools | Jellykit';
    case 'privacy':
      return 'Privacy | Jellykit';
    case 'settings':
      return 'Settings | Jellykit';
    case 'contact':
      return 'Contact | Jellykit';
  }
}
