import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

export const storage = {
  async get(key) {
    if (Platform.OS === 'web') {
      try { return localStorage.getItem(key); } catch (e) { return null; }
    }
    return SecureStore.getItemAsync(key);
  },
  async set(key, value) {
    if (Platform.OS === 'web') {
      try { localStorage.setItem(key, value); } catch (e) { /* sans gravité */ }
      return;
    }
    await SecureStore.setItemAsync(key, value);
  },
  async remove(key) {
    if (Platform.OS === 'web') {
      try { localStorage.removeItem(key); } catch (e) { /* sans gravité */ }
      return;
    }
    await SecureStore.deleteItemAsync(key);
  },
};