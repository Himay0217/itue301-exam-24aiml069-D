import React, { createContext, useContext, useState } from 'react';

// Global auth state: { user, token, role }
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]   = useState(() => JSON.parse(localStorage.getItem('user'))  || null);
  const [token, setToken] = useState(() => localStorage.getItem('token') || null);
  const [role, setRole]   = useState(() => localStorage.getItem('role')  || null);

  const login = (userData, jwt) => {
    setUser(userData);
    setToken(jwt);
    setRole(userData.role);
    localStorage.setItem('user',  JSON.stringify(userData));
    localStorage.setItem('token', jwt);
    localStorage.setItem('role',  userData.role);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    setRole(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    localStorage.removeItem('role');
  };

  return (
    <AuthContext.Provider value={{ user, token, role, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// Convenience hook
export function useAuth() {
  return useContext(AuthContext);
}
