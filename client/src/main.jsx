import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/fraunces/opsz.css';
import '@fontsource/noto-nastaliq-urdu/arabic-400.css';
import '@fontsource/noto-nastaliq-urdu/arabic-600.css';
import 'bootstrap/dist/css/bootstrap.min.css'; // Bootstrap first...
import './styles/app.css'; // ...then our overrides (same trick as Lab 03: later stylesheet wins)
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
createRoot(document.getElementById('root')).render(
  <StrictMode>
    {' '}
    <BrowserRouter>
      {' '}
      <ToastProvider>
        {' '}
        <AuthProvider>
          {' '}
          <App />{' '}
        </AuthProvider>{' '}
      </ToastProvider>{' '}
    </BrowserRouter>{' '}
  </StrictMode>
);
