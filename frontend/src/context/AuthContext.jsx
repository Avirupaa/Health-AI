import { createContext, useCallback, useContext, useState, useEffect } from 'react';
import api from '../lib/api';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      api.get('/auth/me')
        .then(r => setUser(r.data.user))
        .catch(() => localStorage.removeItem('token'))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const completeAuth = useCallback((token, nextUser) => {
    if (token) localStorage.setItem('token', token);
    if (nextUser) setUser(nextUser);
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    completeAuth(data.token, data.user);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    if (data.token && data.user) {
      completeAuth(data.token, data.user);
    }
    return data;
  };

  const updateProfile = async (payload) => {
    const { data } = await api.patch('/auth/profile', payload);
    setUser(data.user);
    return data.user;
  };

  const deleteAccount = async () => {
    const userId = user?._id || user?.id;
    await api.delete('/auth/profile');
    localStorage.removeItem('token');
    if (userId) localStorage.removeItem(`medicines_${userId}`);
    setUser(null);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, completeAuth, updateProfile, deleteAccount, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
