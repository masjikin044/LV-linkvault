import {
  AppWindow, BookOpen, Briefcase, Code, Cpu, Database, FileText, Folder, GitBranch, Globe, GraduationCap,
  HardDrive, Image as ImageIcon, Layers, Lightbulb, Link as LinkIcon, Music, Package, Palette, Rocket,
  Shield, Star, Video, Wrench, type LucideIcon,
} from "lucide-react";
import type { ResourceType } from "@/types/database";

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  folder: Folder, code: Code, globe: Globe, file: FileText, palette: Palette, wrench: Wrench,
  graduation: GraduationCap, git: GitBranch, video: Video, drive: HardDrive, book: BookOpen,
  layers: Layers, database: Database, cpu: Cpu, music: Music, image: ImageIcon, package: Package,
  rocket: Rocket, idea: Lightbulb, briefcase: Briefcase, star: Star, shield: Shield,
};

export const RESOURCE_TYPE_ICONS: Record<ResourceType, LucideIcon> = {
  website: Globe, google_docs: FileText, google_drive: HardDrive, pdf: FileText, tool: Wrench,
  repository: GitBranch, video: Video, app: AppWindow, other: LinkIcon,
};

export function CategoryIcon({ name, className }: { name?: string | null; className?: string }) {
  const I = CATEGORY_ICONS[name ?? ""] ?? Folder;
  return <I className={className} aria-hidden />;
}
