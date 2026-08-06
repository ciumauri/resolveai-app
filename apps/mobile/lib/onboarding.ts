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

/** null = prestador legado sem fluxo KYC iniciado (pode orçar). */
export async function getOnboarding(): Promise<OnboardingState | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    return { ...defaultState, ...JSON.parse(raw) };
  } catch {
    return null;
  }
}

export async function saveOnboarding(patch: Partial<OnboardingState>): Promise<OnboardingState> {
  const cur = (await getOnboarding()) || { ...defaultState };
  const next = { ...cur, ...patch };
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

export async function clearOnboarding() {
  await AsyncStorage.removeItem(KEY);
}

export function isQuoteBlocked(state: OnboardingState | null): boolean {
  if (!state) return false;
  return state.step !== "done";
}
