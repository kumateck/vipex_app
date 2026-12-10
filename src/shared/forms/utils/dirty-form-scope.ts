import { createContext } from 'react';

/** The dialog scopes (outer to inner) a form renders inside; empty on a plain page. */
export const DirtyFormScopeContext = createContext<readonly string[]>([]);
