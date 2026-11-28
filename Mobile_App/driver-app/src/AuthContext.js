import { createContext, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import api, { setToken, setUnauthorizedHandler } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  async function logout() {
    setToken(null);
    await SecureStore.deleteItemAsync('token');
    setUser(null);
  }
    async function updateProfile(changes) {
    const { data } = await api.put('/auth/profile', changes);
    setUser(data); // l'écran de profil affiche aussitôt le nouveau numéro
    return data;
  }

  // Au démarrage : on retrouve la session enregistrée sur le téléphone
  useEffect(() => {
    setUnauthorizedHandler(logout);
    (async () => {
      try {
        const saved = await SecureStore.getItemAsync('token');
        if (saved) {
          setToken(saved);
          const { data } = await api.get('/auth/me');
          if (data.role === 'DRIVER') setUser(data);
          else await logout();
        }
      } catch (err) {
        setToken(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function login(email, password) {
    const { data } = await api.post('/auth/login', { email: email.trim(), password });
    if (data.user.role !== 'DRIVER') {
      throw new Error('Cette application est réservée aux livreurs');
    }
    setToken(data.token);
    await SecureStore.setItemAsync('token', data.token);
    setUser(data.user);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout ,updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);