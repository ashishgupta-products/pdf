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
      className="pointer-events-none fixed inset-0 -z-10 bg-[var(--bg-base)] select-none"
    />
  );
};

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
