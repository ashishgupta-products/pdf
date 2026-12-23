export type CategoryId =
  | 'images'
  | 'pdf'
  | 'data'
  | 'developer'
  | 'text'
  | 'design'
  | 'career'
  | 'files'
  | 'utilities'
  | 'business'
  | 'social'
  | 'security'
  | 'media';

export interface CategoryMeta {
  id: CategoryId;
  name: string;
  shortName: string;
  count: number;
  description: string;
  accentGradient: string;
  iconBg: string;
  iconText: string;
  showInDirectory?: boolean;
}

export interface ToolItem {
  id: string;
  name: string;
  category: CategoryId;
  description: string;
  keywords: string[];
  implemented: boolean;
  badge?: string;
  quickAction?: boolean;
  mostUsedRank?: number;
  featured?: boolean;
  popular?: boolean;
  inputTag?: 'PDF' | 'Image' | 'SVG' | 'Text' | 'Markdown' | 'HTML' | 'CSV' | 'JSON' | 'YAML' | 'SQL' | 'XML' | 'Font' | 'ZIP archive' | 'Audio' | 'Video';
}

export interface RecentFileEntry {
  id: string;
  name: string;
  size: number;
  type: string;
  toolId: string;
  toolName: string;
  timestamp: number;
}

export interface DroppedPayload {
  file?: File;
  files?: File[];
  text?: string;
  detectedNote?: string;
}

export type ActiveRoute =
  | { view: 'dashboard' }
  | { view: 'category'; categoryId: CategoryId }
  | { view: 'tool'; toolId: string }
  | { view: 'blog'; slug?: string }
  | { view: 'recent' }
  | { view: 'favorites' }
  | { view: 'privacy' }
  | { view: 'settings' }
  | { view: 'contact'; subject?: 'sponsorship' };

export type ThemeMode = 'light' | 'dark';
export type ThemePreference = 'light' | 'dark' | 'system';

export interface LanguageOption {
  code: string;
  label: string;
  nativeName: string;
}
