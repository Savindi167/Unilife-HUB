import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user,  setUser]  = useState(null);   // { id, name, email, role }
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  /* Rehydrate session from localStorage on first load */
  useEffect(() => {
    const storedToken = localStorage.getItem('wb_token');
    const storedUser  = localStorage.getItem('wb_user');
    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  const login = ({ token: t, user: u }) => {
    setToken(t);
    setUser(u);
    localStorage.setItem('wb_token', t);
    localStorage.setItem('wb_user',  JSON.stringify(u));
    // Also keep userId key so existing pages work unchanged
    localStorage.setItem('wb_userId', u.id);
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('wb_token');
    localStorage.removeItem('wb_user');
    localStorage.removeItem('wb_userId');
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
