import AsyncStorage from "@react-native-async-storage/async-storage";
import { AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync } from "expo-crypto";
import * as SecureStore from "expo-secure-store";

const prefix = "ledger-session:v1:";
const keyName = (name: string) => `ledger.key.${name}`;

async function setItem(name: string, value: string) {
  const stored = await SecureStore.getItemAsync(keyName(name));
  const key = stored ? await AESEncryptionKey.import(stored, "hex") : await AESEncryptionKey.generate();
  if (!stored) await SecureStore.setItemAsync(keyName(name), await key.encoded("hex"), {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
  const sealed = await aesEncryptAsync(new TextEncoder().encode(value), key);
  await AsyncStorage.setItem(name, prefix + await sealed.combined("base64"));
}

export const sessionStorage = {
  setItem,
  async getItem(name: string) {
    const value = await AsyncStorage.getItem(name);
    if (value === null) return null;
    if (!value.startsWith(prefix)) {
      // Replace the legacy plaintext in-place only after encryption succeeds.
      await setItem(name, value);
      return value;
    }
    const stored = await SecureStore.getItemAsync(keyName(name));
    if (!stored) {
      await AsyncStorage.removeItem(name);
      throw new Error("This device no longer has its session key. Retry and sign in again.");
    }
    const key = await AESEncryptionKey.import(stored, "hex");
    const data = AESSealedData.fromCombined(value.slice(prefix.length));
    return new TextDecoder().decode(await aesDecryptAsync(data, key));
  },
  async removeItem(name: string) {
    await AsyncStorage.removeItem(name);
    await SecureStore.deleteItemAsync(keyName(name));
  },
};
