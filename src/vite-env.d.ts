/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SPONSORS_URL?: string;
  readonly VITE_TRACKING_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
