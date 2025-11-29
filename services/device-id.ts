import AsyncStorage from '@react-native-async-storage/async-storage';

const DEVICE_ID_KEY = 'reeboot::device-id';

function generateId(): string {
  const random = Array.from({ length: 16 }, () => Math.floor(Math.random() * 36).toString(36)).join('');
  const timestamp = Date.now().toString(36);
  return `${timestamp}-${random}`;
}

export async function getDeviceId(): Promise<string> {
  const existing = await AsyncStorage.getItem(DEVICE_ID_KEY);
  if (existing) {
    return existing;
  }

  const generated = generateId();
  await AsyncStorage.setItem(DEVICE_ID_KEY, generated);
  return generated;
}
