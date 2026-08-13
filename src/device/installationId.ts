import * as Keychain from 'react-native-keychain';

const SERVICE = 'facial-point-installation-id';

export function createUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, character => {
    const random = Math.floor(Math.random() * 16);
    const value = character === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

export async function getInstallationId(): Promise<string> {
  const stored = await Keychain.getGenericPassword({service: SERVICE});
  if (stored !== false && stored.password) return stored.password;

  const installationId = createUuid();
  await Keychain.setGenericPassword('installation', installationId, {service: SERVICE});
  return installationId;
}
