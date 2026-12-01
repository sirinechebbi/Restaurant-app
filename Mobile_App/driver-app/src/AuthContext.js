
import { createContext, useContext, useEffect, useState } from 'react';
import { storage } from './storage';
import api, { setToken, setUnauthorizedHandler } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Déconnexion
  async function logout() {
    setToken(null);
    await storage.removeItem('token');
    setUser(null);
  }

  // Modification du profil
  async function updateProfile(changes) {
    const { data } = await api.put('/auth/profile', changes);
    setUser(data);
    return data;
  }

  // Récupération de la session au démarrage
  useEffect(() => {
    setUnauthorizedHandler(logout);

    (async () => {
      try {
        const saved = await storage.getItem('token');

        if (saved) {
          setToken(saved);

          const { data } = await api.get('/auth/me');

          if (data.role === 'DRIVER') {
            setUser(data);
          } else {
            await logout();
          }
        }
      } catch (err) {
        setToken(null);
        await storage.removeItem('token');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Connexion
  async function login(email, password) {
    const { data } = await api.post('/auth/login', {
      email: email.trim(),
      password
    });

    if (data.user.role !== 'DRIVER') {
      throw new Error('Cette application est réservée aux livreurs');
    }

    setToken(data.token);
    await storage.setItem('token', data.token);
    setUser(data.user);
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, login, logout, updateProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
