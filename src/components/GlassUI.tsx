import React from 'react';
import {
  Image,
  FileText,
  Database,
  Code2,
  Type,
  Palette,
  Briefcase,
  FolderArchive,
  Calculator,
  Building2,
  Share2,
  ShieldCheck,
  Film,
  Wrench,
} from 'lucide-react';
import type { CategoryId } from '../types/jellykit';

/**
 * Matte anodized aluminum studio chassis backdrop — zero blur, flat physical grain.
 */
export const AmbientBackdrop: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 bg-[var(--paper)] select-none"
    />
  );
};

export const JellykitLogo: React.FC<{ className?: string }> = ({ className = 'h-[26px] w-[26px]' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    aria-hidden="true"
    className={`shrink-0 ${className}`}
  >
    <rect width="32" height="32" rx="7" fill="#111110" />
    <rect x="4.5" y="4.5" width="10.5" height="10.5" rx="2.5" fill="#ffd84d" />
    <rect x="17" y="4.5" width="10.5" height="10.5" rx="2.5" fill="#4d6fff" />
    <rect x="4.5" y="17" width="10.5" height="10.5" rx="2.5" fill="#ff6b5e" />
    <rect x="17" y="17" width="10.5" height="10.5" rx="2.5" fill="#b8f34a" />
  </svg>
);

export function CategoryIcon({
  categoryId,
  className = 'w-4 h-4',
}: {
  categoryId: CategoryId;
  className?: string;
}) {
  switch (categoryId) {
    case 'images':
      return <Image className={className} />;
    case 'pdf':
      return <FileText className={className} />;
    case 'data':
      return <Database className={className} />;
    case 'developer':
      return <Code2 className={className} />;
    case 'text':
      return <Type className={className} />;
    case 'design':
      return <Palette className={className} />;
    case 'career':
      return <Briefcase className={className} />;
    case 'files':
      return <FolderArchive className={className} />;
    case 'utilities':
      return <Calculator className={className} />;
    case 'business':
      return <Building2 className={className} />;
    case 'social':
      return <Share2 className={className} />;
    case 'security':
      return <ShieldCheck className={className} />;
    case 'media':
      return <Film className={className} />;
    default:
      return <Wrench className={className} />;
  }
}
