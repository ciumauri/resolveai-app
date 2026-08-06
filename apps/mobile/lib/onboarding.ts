import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "resolveai_prestador_onboarding";

export type OnboardingState = {
  step: "docs" | "categories" | "pix" | "review" | "done";
  fullName?: string;
  cpf?: string;
  birthDate?: string;
  docFront?: boolean;
  docBack?: boolean;
  selfie?: boolean;
  categoryIds?: string[];
  radiusKm?: number;
  baseNeighborhood?: string;
  days?: string[];
  pixType?: "CPF" | "PHONE" | "EMAIL";
  pixKey?: string;
  submittedAt?: string;
};

const defaultState: OnboardingState = { step: "docs" };

export async function getOnboarding(): Promise<OnboardingState> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return { ...defaultState };
    return { ...defaultState, ...JSON.parse(raw) };
  } catch {
    return { ...defaultState };
  }
}

export async function saveOnboarding(patch: Partial<OnboardingState>): Promise<OnboardingState> {
  const cur = await getOnboarding();
  const next = { ...cur, ...patch };
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

export async function clearOnboarding() {
  await AsyncStorage.removeItem(KEY);
}

export function needsOnboarding(state: OnboardingState): boolean {
  return state.step !== "done";
}
