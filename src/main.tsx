import React from 'react';
import ReactDOM from 'react-dom/client';
import { AuthProvider } from 'react-oidc-context';
import App from './App';
import { ConfirmationProvider } from './context/ConfirmationContext';
import { userManager } from './auth/oidc';
import './index.css';

const onSigninCallback = () => {
  // Remove the authorization code and state from the URL after the exchange.
  window.history.replaceState({}, document.title, '/');
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider userManager={userManager} onSigninCallback={onSigninCallback}>
      <ConfirmationProvider>
        <App />
      </ConfirmationProvider>
    </AuthProvider>
  </React.StrictMode>
);
