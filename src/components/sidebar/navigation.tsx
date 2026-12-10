// Navigation data now lives in src/shared/navigation (split by domain).
// This module re-exports it so existing imports keep working.
export { ROUTES } from '@/shared/navigation';
export type { MenuItem, Route, SubItem } from '@/shared/navigation';
