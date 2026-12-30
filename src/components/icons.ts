import type { ComponentType } from "react";

/** What an icon is drawn with. Every `lucide-react-native` icon takes these. */
export type IconComponent = ComponentType<{ size?: number; color?: string }>;

export interface IconSet {
  resolve: (name: string) => IconComponent | null;
}

const lucide = new Map<string, IconComponent>();
const sets = new Map<string, IconSet>([["lucide", { resolve: (name) => lucide.get(kebabToPascal(name)) ?? null }]]);
const addenda: IconSet[] = [];
let defaultSet = "lucide";

let version = 0;
const listeners = new Set<() => void>();

function changed() {
  version += 1;
  for (const listener of listeners) listener();
}

export function subscribeIcons(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const iconsVersion = () => version;

function kebabToPascal(name: string): string {
  return name
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

/**
 * Make icons available to `<Icon name>` by their kebab-case name.
 *
 *   import Rocket from "lucide-react-native/icons/rocket";
 *   registerIcons({ Rocket });   // <Icon name="rocket" />
 */
export function registerIcons(icons: Record<string, IconComponent>): void {
  for (const [name, icon] of Object.entries(icons)) lucide.set(name, icon);
  changed();
}

/** Add an icon set of your own, used through `iconSet` or as the default set. */
export function registerIconSet(name: string, set: IconSet): void {
  sets.set(name, set);
  changed();
}

/** Add a set that every other set falls back to, such as a pack of brand marks. */
export function registerIconAddendum(set: IconSet): void {
  if (!addenda.includes(set)) addenda.push(set);
  changed();
}

export function configureIcons(options: { defaultSet?: string }): void {
  if (options.defaultSet) defaultSet = options.defaultSet;
  changed();
}

/** The icon for a name, or null. The set comes first, then the addenda. */
export function resolveIcon(name: string, iconSet: string = defaultSet): IconComponent | null {
  const own = sets.get(iconSet)?.resolve(name);
  if (own) return own;
  for (const set of addenda) {
    const hit = set.resolve(name);
    if (hit) return hit;
  }
  return null;
}
