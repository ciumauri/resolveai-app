import AsyncStorage from "@react-native-async-storage/async-storage";

const ADDR_KEY = "resolveai_contratante_addresses";
const PAY_KEY = "resolveai_contratante_payment";

export type SavedAddress = {
  id: string;
  label: string;
  address_text: string;
  neighborhood?: string;
};

export type PaymentPrefs = {
  pix_key?: string;
  pix_type?: "CPF" | "PHONE" | "EMAIL";
  holder_name?: string;
  phone?: string;
};

export async function listAddresses(): Promise<SavedAddress[]> {
  try {
    const raw = await AsyncStorage.getItem(ADDR_KEY);
    return raw ? (JSON.parse(raw) as SavedAddress[]) : [];
  } catch {
    return [];
  }
}

export async function saveAddresses(items: SavedAddress[]) {
  await AsyncStorage.setItem(ADDR_KEY, JSON.stringify(items));
}

export async function addAddress(input: Omit<SavedAddress, "id">): Promise<SavedAddress[]> {
  const items = await listAddresses();
  const next = [...items, { ...input, id: `${Date.now()}` }];
  await saveAddresses(next);
  return next;
}

export async function removeAddress(id: string): Promise<SavedAddress[]> {
  const next = (await listAddresses()).filter((a) => a.id !== id);
  await saveAddresses(next);
  return next;
}

export async function getPaymentPrefs(): Promise<PaymentPrefs> {
  try {
    const raw = await AsyncStorage.getItem(PAY_KEY);
    return raw ? (JSON.parse(raw) as PaymentPrefs) : {};
  } catch {
    return {};
  }
}

export async function savePaymentPrefs(prefs: PaymentPrefs) {
  await AsyncStorage.setItem(PAY_KEY, JSON.stringify(prefs));
}
