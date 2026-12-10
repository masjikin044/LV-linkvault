import type { ResourceType } from "@/types/database";

export const RESOURCE_TYPES = [
  "website", "google_docs", "google_drive", "pdf", "tool", "repository", "video", "app", "other",
] as const satisfies readonly ResourceType[];

export const RESOURCE_TYPE_LABELS: Record<ResourceType, string> = {
  website: "Website",
  google_docs: "Google Docs",
  google_drive: "Google Drive",
  pdf: "PDF",
  tool: "Tool",
  repository: "Repository",
  video: "Video",
  app: "Aplikasi",
  other: "Lainnya",
};

export const DEFAULT_TAG_BG = "#27272a";
export const DEFAULT_TAG_FG = "#e4e4e7";

export const TAG_PRESETS: { bg: string; fg: string }[] = [
  { bg: "#27272a", fg: "#e4e4e7" },
  { bg: "#1e3a8a", fg: "#bfdbfe" },
  { bg: "#14532d", fg: "#bbf7d0" },
  { bg: "#7f1d1d", fg: "#fecaca" },
  { bg: "#78350f", fg: "#fde68a" },
  { bg: "#581c87", fg: "#e9d5ff" },
  { bg: "#134e4a", fg: "#99f6e4" },
  { bg: "#831843", fg: "#fbcfe8" },
  { bg: "#e4e4e7", fg: "#18181b" },
];

export const USERNAME_RE = /^[a-zA-Z0-9._@-]{3,64}$/;
export const ICON_BUCKET = "link-icons";
export const ICON_MAX_BYTES = 512 * 1024;

export const ACTION_LABELS: Record<string, string> = {
  "auth.login": "Login",
  "auth.logout": "Logout",
  "auth.password_change": "Ganti password",
  "link.create": "Tambah resource",
  "link.update": "Edit resource",
  "link.delete": "Hapus resource",
  "access.grant": "Beri akses private",
  "access.revoke": "Cabut akses private",
  "user.create": "Tambah user",
  "user.update": "Edit user",
  "user.role_change": "Ubah role",
  "user.activate": "Aktifkan user",
  "user.deactivate": "Nonaktifkan user",
  "user.reset_password": "Reset password user",
  "user.delete": "Hapus user",
  "category.save": "Simpan kategori",
  "category.delete": "Hapus kategori",
  "tag.save": "Simpan tag",
  "tag.delete": "Hapus tag",
  "settings.update": "Ubah pengaturan website",
};
