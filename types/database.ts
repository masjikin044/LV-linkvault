export type Role = "admin" | "user";
export type Visibility = "public" | "private";
export type FaviconType = "auto" | "upload" | "url";
export type ResourceType =
  | "website" | "google_docs" | "google_drive" | "pdf"
  | "tool" | "repository" | "video" | "app" | "other";

export interface Profile {
  id: string;
  username: string;
  email: string | null;
  role: Role;
  is_active: boolean;
  must_change_password: boolean;
  created_at: string;
  updated_at: string;
}

export interface Tag {
  id: string;
  name: string;
  slug: string;
  background_color: string;
  text_color: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
}

export interface Link {
  id: string;
  title: string;
  url: string;
  description: string | null;
  category_id: string | null;
  resource_type: ResourceType;
  visibility: Visibility;
  favicon_type: FaviconType;
  favicon_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface CardLink extends Link {
  category: { id: string; name: string; icon: string | null } | null;
  tags: Tag[];
}

export type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

export interface AdminFormData {
  categories: Category[];
  tags: Tag[];
  users: { id: string; username: string; is_active: boolean }[];
  permMap: Record<string, string[]>;
}
