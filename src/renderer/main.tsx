import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
import './labs.css';
import './workspace.css';
import './polish.css';
import './onboarding.css';
import './systems.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode><App /></React.StrictMode>
);
