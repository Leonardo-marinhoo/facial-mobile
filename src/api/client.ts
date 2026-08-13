import Config from 'react-native-config';
import * as Keychain from 'react-native-keychain';

export const API_URL = (Config.API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');
export async function api<T>(path:string, init:RequestInit = {}):Promise<T> {
  const credentials = await Keychain.getGenericPassword({service:'facial-point-token'});
  const headers:Record<string,string> = {'Accept':'application/json', ...(init.headers as Record<string,string> || {})};
  if (credentials) headers.Authorization = `Bearer ${credentials.password}`;
  if (init.body && !(init.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(`${API_URL}/api${path}`, {...init, headers, signal:controller.signal});
    if (!response.ok) { const body = await response.json().catch(() => ({})); throw new Error(body.message || Object.values(body.errors || {}).flat().join('\n') || `Erro ${response.status}`); }
    return response.status === 204 ? undefined as T : response.json();
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw new Error('O servidor do RH não respondeu. Verifique o Wi-Fi e tente novamente.');
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
