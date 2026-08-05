import { useCallback, useState } from "react";
import { Alert, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { createWithdrawal, getMyWallet, listMyWithdrawals } from "@/lib/api";
import {
  Card,
  EmptyState,
  Field,
  Label,
  Loader,
  PrimaryButton,
  Screen,
  StatusPill,
  Subtitle,
  Title,
} from "@/components/ui";
import { brl, colors, fonts, spacing, withdrawalStatusLabel } from "@/lib/theme";

/** B6 — Carteira · saque PIX */
export default function CarteiraScreen() {
  const [available, setAvailable] = useState("0");
  const [pending, setPending] = useState("0");
  const [amount, setAmount] = useState("");
  const [items, setItems] = useState<
    Array<{ id: string; amount_brl: string; status: string; created_at?: string }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const [w, wd] = await Promise.all([getMyWallet(), listMyWithdrawals()]);
    setAvailable(String(w.balance_available));
    setPending(String(w.balance_pending));
    setItems(wd.items);
  };

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load()
        .catch((e) => Alert.alert("Erro", e.message))
        .finally(() => setLoading(false));
    }, [])
  );

  const onWithdraw = async () => {
    setBusy(true);
    try {
      await createWithdrawal(Number(amount));
      setAmount("");
      Alert.alert("Solicitado", "Saque enviado para análise do admin");
      await load();
    } catch (e) {
      Alert.alert("Erro", e instanceof Error ? e.message : "Falha");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loader />;

  return (
    <Screen scroll>
      <Title>Carteira</Title>
      <Subtitle>Disponível para saque só após o cliente confirmar o serviço.</Subtitle>

      <Card ink>
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 11, color: colors.cream + "99" }}>
          DISPONÍVEL PARA SAQUE
        </Text>
        <Text
          style={{
            fontFamily: fonts.displayBlack,
            fontSize: 36,
            color: colors.cream,
            marginTop: 6,
          }}
        >
          {brl(available)}
        </Text>
        <Text style={{ fontFamily: fonts.body, color: colors.cream + "A6", marginTop: 8 }}>
          Aguardando confirmação do cliente: {brl(pending)}
        </Text>
      </Card>

      <Label>Valor do saque</Label>
      <Field
        placeholder="0,00"
        keyboardType="decimal-pad"
        value={amount}
        onChangeText={setAmount}
      />
      <PrimaryButton
        label={busy ? "…" : "Sacar via PIX"}
        variant="forest"
        onPress={onWithdraw}
        disabled={busy}
      />

      <Title style={{ marginTop: spacing.lg }}>Extrato</Title>
      {items.map((w) => (
        <Card key={w.id}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ fontFamily: fonts.display, fontSize: 16 }}>{brl(w.amount_brl)}</Text>
            <StatusPill
              label={withdrawalStatusLabel(w.status)}
              tone={w.status === "PAID" ? "ok" : w.status === "REJECTED" ? "warn" : "neutral"}
            />
          </View>
          {w.created_at ? (
            <Text style={{ fontFamily: fonts.body, color: colors.muted, marginTop: 6, fontSize: 12 }}>
              {new Date(w.created_at).toLocaleString("pt-BR")}
            </Text>
          ) : null}
        </Card>
      ))}
      {items.length === 0 && (
        <EmptyState title="Sem saques" body="Seus pedidos pagos creditam aqui automaticamente." />
      )}
    </Screen>
  );
}
