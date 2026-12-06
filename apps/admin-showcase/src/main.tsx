import { createRoot } from 'react-dom/client';
import { App } from './app';
import '../../../packages/tokens/theme.css';
import './styles.css';

createRoot(document.getElementById('root')!).render(<App />);
