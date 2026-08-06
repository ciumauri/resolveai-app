import { Text, View } from "react-native";
import { router } from "expo-router";
import { Card, PrimaryButton, Screen, Title } from "@/components/ui";
import { saveOnboarding } from "@/lib/onboarding";
import { colors, fonts, spacing } from "@/lib/theme";

/** B10 — Cadastro em análise · acesso limitado */
export default function OnboardingAnalise() {
  const goFeed = () => {
    router.replace("/(prestador)");
  };

  const sandboxApprove = async () => {
    await saveOnboarding({ step: "done" });
    router.replace("/(prestador)");
  };

  return (
    <Screen scroll>
      <View style={{ alignItems: "center", paddingTop: spacing.lg, marginBottom: spacing.lg }}>
        <View
          style={{
            width: 92,
            height: 92,
            borderRadius: 46,
            borderWidth: 2,
            borderColor: colors.ink,
            backgroundColor: "#FFEDE4",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 22,
          }}
        >
          <Text style={{ fontSize: 38 }}>⏳</Text>
        </View>
        <Title style={{ textAlign: "center", fontSize: 32 }}>Cadastro em análise</Title>
        <Text
          style={{
            fontFamily: fonts.body,
            fontSize: 16,
            lineHeight: 24,
            color: colors.mutedDark,
            textAlign: "center",
            marginTop: 10,
          }}
        >
          A gente confere seus documentos em até 24 h úteis. Você já pode ver demandas, mas ainda
          não orça até a aprovação.
        </Text>
      </View>

      <Card hot>
        <Step ok label="Código de indicação validado" />
        <Step ok label="Documentos recebidos" />
        <Step active label="Verificação em andamento" />
        <Step label="Liberação para orçar" />
      </Card>

      <Card>
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 15, marginBottom: 8 }}>
          Enquanto isso
        </Text>
        <Text
          style={{
            fontFamily: fonts.body,
            fontSize: 14,
            color: colors.mutedDark,
            lineHeight: 21,
            marginBottom: 14,
          }}
        >
          Explore as demandas da sua cidade. O orçamento libera depois da verificação do admin.
        </Text>
        <PrimaryButton label="Ver demandas abertas" variant="outline" onPress={goFeed} />
        <PrimaryButton
          label="Simular aprovação (sandbox)"
          variant="outline"
          onPress={sandboxApprove}
        />
      </Card>
    </Screen>
  );
}

function Step({
  label,
  ok,
  active,
}: {
  label: string;
  ok?: boolean;
  active?: boolean;
}) {
  return (
    <View style={{ flexDirection: "row", gap: 12, alignItems: "center", marginBottom: 14 }}>
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: 11,
          backgroundColor: ok ? colors.forest : active ? colors.brand : colors.cream,
          borderWidth: ok || active ? 0 : 2,
          borderColor: "#C9C1B4",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {ok ? (
          <Text style={{ color: colors.white, fontSize: 12 }}>✓</Text>
        ) : active ? (
          <Text style={{ color: colors.white, fontSize: 12 }}>•</Text>
        ) : null}
      </View>
      <Text
        style={{
          fontFamily: fonts.bodySemi,
          fontSize: 15,
          color: ok || active ? colors.ink : colors.muted,
          flex: 1,
        }}
      >
        {label}
      </Text>
    </View>
  );
}
