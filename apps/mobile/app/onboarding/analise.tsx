import { useCallback } from "react";
import { Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useAuth } from "@/lib/auth";
import { Card, PrimaryButton, Screen, Title } from "@/components/ui";
import { saveOnboarding } from "@/lib/onboarding";
import { colors, fonts, spacing } from "@/lib/theme";

/** B10 — Cadastro em análise · acesso limitado */
export default function OnboardingAnalise() {
  const { user, refresh } = useAuth();
  const status = user?.verification_status || "PENDING";
  const rejected = status === "REJECTED";
  const approved = status === "APPROVED";

  useFocusEffect(
    useCallback(() => {
      refresh().catch(() => undefined);
    }, [refresh])
  );

  const goFeed = () => {
    router.replace("/(prestador)");
  };

  const onApprovedContinue = async () => {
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
            backgroundColor: approved ? "#E8F5F0" : rejected ? "#FFF1F0" : "#FFEDE4",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 22,
          }}
        >
          <Text style={{ fontSize: 38 }}>{approved ? "✓" : rejected ? "!" : "⏳"}</Text>
        </View>
        <Title style={{ textAlign: "center", fontSize: 32 }}>
          {approved ? "Você está liberado" : rejected ? "Precisamos de novos docs" : "Cadastro em análise"}
        </Title>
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
          {approved
            ? "Sua verificação foi aprovada. Agora você pode enviar orçamentos."
            : rejected
              ? user?.verification_reject_reason ||
                "O time pediu novos documentos. Reenvie o cadastro para voltar à análise."
              : "A gente confere seus documentos em até 24 h úteis. Você já pode ver demandas, mas ainda não orça até a aprovação."}
        </Text>
      </View>

      {!approved ? (
        <Card hot>
          <Step ok label="Código de indicação validado" />
          <Step ok={status !== "UNVERIFIED"} label="Documentos recebidos" />
          <Step
            active={!rejected && status === "PENDING"}
            ok={false}
            label={rejected ? "Reenvio necessário" : "Verificação em andamento"}
          />
          <Step label="Liberação para orçar" />
        </Card>
      ) : null}

      <Card>
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 15, marginBottom: 8 }}>
          {approved ? "Pronto" : "Enquanto isso"}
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
          {approved
            ? "Explore as demandas da sua cidade e envie o primeiro orçamento."
            : rejected
              ? "Corrija o que o admin pediu e envie de novo."
              : "Explore as demandas da sua cidade. O orçamento libera depois da verificação do admin."}
        </Text>
        {approved ? (
          <PrimaryButton label="Ver demandas abertas" onPress={onApprovedContinue} />
        ) : rejected ? (
          <>
            <PrimaryButton label="Reenviar documentos" onPress={() => router.push("/onboarding/documentos")} />
            <PrimaryButton label="Ver demandas" variant="outline" onPress={goFeed} />
          </>
        ) : (
          <>
            <PrimaryButton label="Ver demandas abertas" variant="outline" onPress={goFeed} />
            <PrimaryButton label="Atualizar status" variant="outline" onPress={() => refresh()} />
          </>
        )}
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
