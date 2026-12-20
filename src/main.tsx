import React from 'react';
import ReactDOM from 'react-dom/client';

import './i18n';
import '@fontsource-variable/cairo';
import '@fontsource-variable/inter';
import './index.css';

import App from './App';

import {
  QueryProvider,
} from './providers/QueryProvider';

ReactDOM.createRoot(
  document.getElementById('root')!,
).render(
  <React.StrictMode>
    <QueryProvider>
      <App />
    </QueryProvider>
  </React.StrictMode>,
);
