import type { IconName } from "@/lib/content";
import type { IndustryIconName } from "@/lib/industries";

/**
 * Shapes shared by the header menus. Client components import from this file,
 * never from `nav-menu-data.ts`: that one reads the full service and industry
 * content, which would then be downloaded as JavaScript on every page.
 */

export type PageIconName = "info" | "workflow" | "folder" | "users" | "newspaper" | "mail";

export type NavIcon =
  | { kind: "service"; name: IconName }
  | { kind: "industry"; name: IndustryIconName }
  | { kind: "page"; name: PageIconName };

export interface NavItem {
  label: string;
  href: string;
  /** One line under the label in the desktop menu. */
  description?: string;
  icon?: NavIcon;
}

export interface NavGroup {
  title: string;
  /** Short line under the group title. */
  caption?: string;
  items: readonly NavItem[];
}

/** A vertical column of groups in a menu panel. */
export interface NavColumn {
  groups: readonly NavGroup[];
}

/** Side panel with a call to action, shown beside the columns. */
export interface NavFeature {
  eyebrow: string;
  title: string;
  body: string;
  primary: { label: string; href: string };
  secondary?: { label: string; href: string };
  /** Real photograph behind the card (path under /public). */
  image?: string;
}

export interface NavMenu {
  kind: "menu";
  /** Stable id used for `aria-controls` and the open state. */
  id: string;
  label: string;
  /** The section's index page; also decides the active state. */
  href: string;
  /** `mega` spans the bar's width; `compact` is a card under its trigger. */
  layout: "mega" | "compact";
  columns: readonly NavColumn[];
  feature?: NavFeature;
  /** Link along the bottom edge of the panel, e.g. "All services". */
  footer?: { label: string; href: string; hint?: string };
}

export interface NavPlainLink {
  kind: "link";
  label: string;
  href: string;
}

export type NavEntry = NavMenu | NavPlainLink;

/** Every item a menu lists, flattened. */
export function menuItems(menu: NavMenu): NavItem[] {
  return menu.columns.flatMap((column) => column.groups.flatMap((group) => group.items));
}
