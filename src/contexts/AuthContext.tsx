import React, { createContext, useContext, useState } from 'react';

const SESSION_KEY = 'agristock_entered_v1';

interface AuthContextType {
  isEntered: boolean;
  enterApp: () => void;
  exitApp: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isEntered, setIsEntered] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(SESSION_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const enterApp = () => {
    setIsEntered(true);
    try {
      window.localStorage.setItem(SESSION_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
  };

  const exitApp = () => {
    setIsEntered(false);
    try {
      window.localStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <AuthContext.Provider value={{ isEntered, enterApp, exitApp }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
