import type { LucideIconProps } from '@/components/ui/icon';

/** A navigation node at any depth (menu item, sub-item or child). */
export type NavTreeNode = {
  title: string;
  url?: string;
  icon?: LucideIconProps;
  items?: NavTreeNode[];
  children?: NavTreeNode[];
};

export function nodeChildren(node: NavTreeNode): NavTreeNode[] {
  return node.items ?? node.children ?? [];
}

/** The first URL in a subtree; a section header navigates there, as in the classic sidebar. */
export function firstNavigableUrl(node: NavTreeNode): string | null {
  if (node.url) return node.url;
  for (const child of nodeChildren(node)) {
    const url = firstNavigableUrl(child);
    if (url) return url;
  }
  return null;
}

/** Whether the subtree contains the page at pathname (exact match, as in the classic sidebar). */
export function containsPath(node: NavTreeNode, pathname: string): boolean {
  if (node.url === pathname) return true;
  return nodeChildren(node).some((child) => containsPath(child, pathname));
}
