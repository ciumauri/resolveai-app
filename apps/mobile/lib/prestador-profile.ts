import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "resolveai_prestador_profile_local";

export type PrestadorLocalProfile = {
  bio?: string;
  portfolioCount?: number;
};

export async function getPrestadorLocalProfile(): Promise<PrestadorLocalProfile> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export async function savePrestadorLocalProfile(patch: PrestadorLocalProfile) {
  const cur = await getPrestadorLocalProfile();
  const next = { ...cur, ...patch };
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  return next;
}
