import { createRoot } from 'react-dom/client';
import { App } from '../../../src/App';
import { applyStyleClasses, loadStyleRecipe } from '../../../src/shared/theme';
import { useAppearanceStore } from '../../../src/stores/appearance-store';
import { installBuildRefreshWatcher } from './install-build-refresh';
import './index.css';

const root = document.getElementById('root');

if (!root) {
  throw new Error('Root container not found');
}

void installBuildRefreshWatcher();

// The persisted store hydrates synchronously from localStorage, so the saved
// style is known here. Load its recipe before the first paint to avoid a flash
// of unstyled components; render anyway if the chunk fails to load.
const initialStyle = useAppearanceStore.getState().style;

void loadStyleRecipe(initialStyle)
  .then(() => applyStyleClasses(document.body, initialStyle))
  .catch((error: unknown) => console.error('Failed to preload style recipe', error))
  .finally(() => {
    createRoot(root).render(<App />);
  });
