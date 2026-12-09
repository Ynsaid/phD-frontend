
import React from 'react';
import ReactDOM from 'react-dom/client';

import './i18n';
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
