import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

const isValidJwtFormat = (tok) => {
  return typeof tok === 'string' && tok !== 'undefined' && tok !== 'null' && tok.split('.').length === 3;
};

const parseStoredUser = (raw) => {
  if (!raw || raw === 'undefined' || raw === 'null') return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.id && parsed.email) {
      return parsed;
    }
    return null;
  } catch (e) {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => parseStoredUser(localStorage.getItem('pcosense_user')));

  const [token, setToken] = useState(() => {
    const storedToken = localStorage.getItem('pcosense_token');
    return isValidJwtFormat(storedToken) ? storedToken : null;
  });

  const isAuthenticated = Boolean(token && user);

  const login = (newToken, newUser) => {
    if (!isValidJwtFormat(newToken) || !newUser || !newUser.id || !newUser.email) {
      throw new Error('Invalid authentication payload received from server.');
    }
    localStorage.setItem('pcosense_token', newToken);
    localStorage.setItem('pcosense_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const logout = () => {
    localStorage.removeItem('pcosense_token');
    localStorage.removeItem('pcosense_user');
    sessionStorage.removeItem('last_screening_result');
    sessionStorage.removeItem('pcosense_screening_draft');
    setToken(null);
    setUser(null);
  };

  const updateUser = (updatedUser) => {
    if (!updatedUser || !updatedUser.id) return;
    localStorage.setItem('pcosense_user', JSON.stringify(updatedUser));
    setUser(updatedUser);
  };

  // Keep state in sync with localStorage across window events & 401 expiry events
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'pcosense_token' || e.key === 'pcosense_user') {
        const storedToken = localStorage.getItem('pcosense_token');
        setToken(isValidJwtFormat(storedToken) ? storedToken : null);
        setUser(parseStoredUser(localStorage.getItem('pcosense_user')));
      }
    };
    const handleUnauthorized = () => {
      logout();
    };
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('pcosense:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('pcosense:unauthorized', handleUnauthorized);
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        login,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
