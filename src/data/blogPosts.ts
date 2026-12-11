export interface BlogSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface BlogSource {
  label: string;
  url: string;
}

export interface BlogPost {
  slug: string;
  title: string;
  subtitle: string;
  date: string;
  author: string;
  excerpt: string;
  sections: BlogSection[];
  toolIds: string[];
  sources?: BlogSource[];
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'ilovepdf-alternative',
    title: 'iLovePDF Alternative: Free PDF Tools, No Upload',
    subtitle:
      'Merge, split, compress, sign, unlock, and convert PDFs directly inside your browser tab without uploading documents to a server.',
    date: '11 December 2026',
    author: 'Abhinav Jha',
    excerpt:
      'A privacy-first iLovePDF alternative that processes PDF bytes locally in browser memory with no account, no watermarks, and no file limits.',
    sections: [
      {
        heading: 'Why look for a local iLovePDF alternative',
        paragraphs: [
          'Traditional online PDF editors accept your file over HTTPS, queue it on a remote server, process it, and return a download link. Even when providers delete files after an hour or two, sensitive contracts, tax forms, resumes, and bank statements still leave your machine.',
          'Jellykit takes a different approach: every PDF module runs directly inside your browser using pdf-lib, pdfjs-dist, and Canvas. Your PDF never travels across the network.',
        ],
      },
      {
        heading: 'Everything you can do without uploading',
        paragraphs: [
          'Instead of splitting features across paywalls or daily task caps, Jellykit includes 75+ PDF utilities that execute immediately on your device:',
        ],
        bullets: [
          'Merge PDFs, split pages, extract odd/even pages, reorder, rotate, and delete pages.',
          'Compress PDFs, flatten annotations, convert to grayscale, and inspect document metadata or fonts.',
          'Add signatures, redact sensitive regions, apply watermarks, page numbers, or Bates numbering.',
          'Convert PDFs to PNG/JPG/WebP/HTML/Text, or build PDFs from images, Markdown, HTML, CSV, and Office documents.',
        ],
      },
      {
        heading: 'Trade-offs to keep in mind',
        paragraphs: [
          'Because processing happens in your browser tab, available RAM sets the practical ceiling on gigantic multi-hundred-megabyte scans, and browser-based compression cannot rewrite proprietary server-side JBIG2 streams. For everyday contracts, slides, receipts, and forms, local processing is instant and strictly private.',
        ],
      },
    ],
    toolIds: ['merge-pdf', 'compress-pdf', 'split-pdf', 'pdf-editor', 'pdf-unlock', 'docx-to-pdf'],
    sources: [
      { label: 'pdf-lib — Create and modify PDF documents in JavaScript', url: 'https://pdf-lib.js.org/' },
      { label: 'PDF.js — Mozilla open-source PDF rendering engine', url: 'https://mozilla.github.io/pdf.js/' },
    ],
  },
  {
    slug: 'smallpdf-alternative',
    title: 'Smallpdf Alternative: PDF Tools That Stay on Your Device',
    subtitle:
      'Skip free-tier task limits and server uploads with browser-native PDF tools that work offline after first load.',
    date: '11 December 2026',
    author: 'Abhinav Jha',
    excerpt:
      'Compare server-hosted PDF suites against Jellykit’s zero-upload browser workbench with unlimited local runs and zero sign-ups.',
    sections: [
      {
        heading: 'No daily task limits or account walls',
        paragraphs: [
          'Many cloud PDF tools allow one or two free downloads per day before prompting for a subscription. Since Jellykit pays zero server compute for your file conversions—your own CPU and memory do the work—there are no quotas or sign-up gates.',
        ],
      },
      {
        heading: 'Built for privacy-sensitive documents',
        paragraphs: [
          'Legal filings, HR onboarding packets, medical records, and signed NDAs shouldn’t sit on third-party queues. With Jellykit, you can even disconnect from Wi-Fi after loading the page and continue organizing, signing, redacting, and password-protecting PDFs locally.',
        ],
      },
      {
        heading: 'Strip hidden metadata before sharing',
        paragraphs: [
          'Before emailing any PDF, run it through the PDF Metadata Inspector or Remove PDF Metadata tool to inspect author fields, creator software tags, and creation timestamps locally.',
        ],
      },
    ],
    toolIds: ['page-organizer', 'sign-pdf', 'redact-pdf', 'pdf-protect', 'remove-pdf-metadata', 'pdf-to-images'],
    sources: [
      { label: 'Web Crypto API — MDN Web Docs', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API' },
    ],
  },
  {
    slug: 'tinypng-alternative',
    title: 'TinyPNG Alternative: Compress Images Without Uploading',
    subtitle:
      'Shrink PNG, JPEG, WebP, and AVIF images locally using Canvas and browser encoders, single or in batches.',
    date: '11 December 2026',
    author: 'Abhinav Jha',
    excerpt:
      'Compress and convert photos or UI screenshots in your browser with instant quality sliders, before/after inspection, and batch ZIP export.',
    sections: [
      {
        heading: 'Instant compression without round-trips',
        paragraphs: [
          'Uploading 20 product photos to a compression API just to download a ZIP back wastes bandwidth and exposes unreleased assets. Jellykit’s Image Compressor and Batch Image Processor decode and re-encode images directly on HTML5 Canvas inside your tab.',
        ],
      },
      {
        heading: 'Modern WebP and AVIF support',
        paragraphs: [
          'Adjust quality sliders interactively and switch output formats between JPEG, PNG, and WebP while watching exact byte savings update in real time. Check the Privacy Center to confirm which encoders your current browser supports natively.',
        ],
      },
    ],
    toolIds: ['image-compressor', 'batch-compress', 'image-optimizer', 'image-converter', 'image-compare'],
  },
  {
    slug: 'iloveimg-alternative',
    title: 'iLoveIMG Alternative: Edit Images in Your Browser',
    subtitle:
      'Crop, resize, remove backgrounds, strip EXIF location data, make GIFs, and frame screenshots without leaving your device.',
    date: '11 December 2026',
    author: 'Abhinav Jha',
    excerpt:
      'A complete browser-local photo, screenshot, icon, and batch image toolkit—zero uploads and zero watermarks.',
    sections: [
      {
        heading: 'More than basic resizing',
        paragraphs: [
          'Beyond compression and format conversion, Jellykit includes a full Photo Editor, screenshot device mockups (macOS, Windows, browser, phone, laptop), pixelate/blur redaction, color palette extraction, and favicon/app-icon builders.',
        ],
      },
      {
        heading: 'Clean EXIF & GPS data automatically',
        paragraphs: [
          'Phone photos embed GPS coordinates, lens model, and timestamps. Re-encoding via Canvas or running the EXIF Remover strips metadata completely before you publish images online.',
        ],
      },
    ],
    toolIds: ['photo-editor', 'image-resize', 'image-crop', 'remove-metadata', 'screenshot-studio', 'remove-background'],
  },
  {
    slug: 'cloudconvert-alternative',
    title: 'CloudConvert Alternative: Convert Files Without Uploading',
    subtitle:
      'Convert images, audio, video, CSV/JSON/YAML, Markdown/HTML, and Office files directly in browser memory.',
    date: '11 December 2026',
    author: 'Abhinav Jha',
    excerpt:
      'Turn audio into WAV, video into GIF/WebM, JSON into CSV/TypeScript, and documents into PDFs locally—no conversion minutes required.',
    sections: [
      {
        heading: 'Local format conversion across media, data, and docs',
        paragraphs: [
          'Cloud conversion services meter minutes and upload every source file to remote workers. Jellykit runs format conversions natively in your browser across categories:',
        ],
        bullets: [
          'Images: PNG, JPG, WebP, SVG, ICO, Base64, and animated GIFs.',
          'Media: Decode MP3/M4A/OGG/FLAC to 16/24/32-bit WAV, extract video audio, convert video to GIF, or re-encode WebM/MP4 via MediaRecorder.',
          'Data & Code: CSV ↔ JSON ↔ TSV ↔ SQL, YAML ↔ JSON, Markdown ↔ HTML, and JSON → TypeScript interfaces.',
          'Archives & Docs: Inspect and extract ZIP archives or render DOCX, PPTX, XLSX, and Markdown cleanly to PDF.',
        ],
      },
    ],
    toolIds: ['audio-converter', 'video-to-gif', 'video-converter', 'csv-to-json', 'yaml-json', 'zip-extractor'],
  },
  {
    slug: 'browser-tools-keep-files-private',
    title: 'Why Browser-Based Tools Keep Your Files Private',
    subtitle:
      'How modern Web APIs—Canvas, Web Audio, pdf-lib, JSZip, and Web Crypto—eliminate the need to upload personal files.',
    date: '11 December 2026',
    author: 'Abhinav Jha',
    excerpt:
      'A technical look at how Jellykit processes documents, audio, video, and cryptographic keys strictly inside browser tab memory.',
    sections: [
      {
        heading: 'Local memory instead of server endpoints',
        paragraphs: [
          'When you drop a file into Jellykit, the browser passes a local File handle directly to JavaScript. FileReader, Blob.arrayBuffer(), Canvas, AudioContext, and SubtleCrypto operate inside your tab’s sandboxed memory—there is no upload request and no backend file store.',
        ],
      },
      {
        heading: 'Sanitized previews & strict isolation',
        paragraphs: [
          'Untrusted SVG and Markdown previews strip embedded scripts and block remote image fetches by default so opening an unknown file cannot leak your IP address or run arbitrary code.',
        ],
      },
      {
        heading: 'Verify it yourself',
        paragraphs: [
          'Open your browser’s Network tab in DevTools while compressing an image, merging a PDF, or generating a SHA-256 hash—you will see zero outbound file payloads. You can inspect your browser’s live capabilities and storage usage anytime in the Privacy Center.',
        ],
      },
    ],
    toolIds: ['file-hash', 'password-generator', 'remove-metadata', 'text-redactor', 'image-redact'],
  },
  {
    slug: 'official-jellykit-site',
    title: 'Which Jellykit Is the Real One? The Official Site',
    subtitle:
      'How to recognize the original Jellykit platform built by Abhinav Jha and verify you are using the genuine zero-upload workbench.',
    date: '11 December 2026',
    author: 'Abhinav Jha',
    excerpt:
      'Information on the official jellykit.site domain, creator links, and how to verify local-only execution in your browser.',
    sections: [
      {
        heading: 'The official domain and creator',
        paragraphs: [
          'Jellykit is independently created and maintained by Abhinav Jha at jellykit.site. Official updates and announcements are posted on X (@AbhinavXJ), and support links point directly to buymeacoffee.com/abhinavxj.',
        ],
      },
      {
        heading: 'How to spot copycats',
        paragraphs: [
          'Because Jellykit grew rapidly after launch, clone domains have appeared under different TLDs. Genuine Jellykit tools never ask you to create an account, never inject ads over downloads, and never upload your files to a remote processing API.',
        ],
      },
    ],
    toolIds: ['photo-editor', 'merge-pdf', 'json-formatter', 'audio-inspector'],
  },
  {
    slug: 'merge-pdf-without-uploading',
    title: 'How to Merge PDF Files Without Uploading Them',
    subtitle:
      'Step-by-step guide to combining, reordering, and saving multi-file PDFs privately in seconds.',
    date: '11 December 2026',
    author: 'Abhinav Jha',
    excerpt:
      'Combine invoices, contracts, and scanned pages into a single clean PDF locally using pdf-lib—no watermarks or file size paywalls.',
    sections: [
      {
        heading: 'Step 1: Drop your PDFs',
        paragraphs: [
          'Open the Merge PDF tool (or drop multiple PDFs directly onto the Universal Drop bay on the Jellykit home screen). All selected files are read locally as Uint8Array buffers.',
        ],
      },
      {
        heading: 'Step 2: Arrange or organize pages',
        paragraphs: [
          'Reorder files in the queue, or open Page Organizer / PDF Studio if you need to rotate, duplicate, or remove individual pages across documents before exporting.',
        ],
      },
      {
        heading: 'Step 3: Export locally',
        paragraphs: [
          'Click Merge & Download. pdf-lib copies the page trees in memory and generates a single Blob download directly to your Downloads folder.',
        ],
      },
    ],
    toolIds: ['merge-pdf', 'page-organizer', 'pdf-studio', 'reorder-pages', 'compress-pdf'],
  },
];

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  const clean = slug.toLowerCase().replace(/^\/+|\/+$/g, '');
  return BLOG_POSTS.find((p) => p.slug === clean);
}
