import { useCallback, useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import {
  createWithdrawal,
  getMyWallet,
  listMyWithdrawals,
} from "@/lib/api";
import { Card, Field, Loader, PrimaryButton, Screen, Subtitle, Title } from "@/components/ui";
import { colors } from "@/lib/theme";

/** B6 — Carteira */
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
      Alert.alert("Solicitado", "Saque enviado para análise");
      await load();
    } catch (e) {
      Alert.alert("Erro", e instanceof Error ? e.message : "Falha");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loader />;

  return (
    <Screen>
      <ScrollView>
        <Title>Carteira</Title>
        <Subtitle>Saldo disponível para saque PIX.</Subtitle>
        <Card>
          <Text style={{ fontSize: 28, fontWeight: "800", color: colors.ink }}>
            R$ {Number(available).toFixed(2)}
          </Text>
          <Text style={{ color: colors.muted, marginTop: 6 }}>
            Pendente: R$ {Number(pending).toFixed(2)}
          </Text>
        </Card>
        <Field
          placeholder="Valor do saque"
          keyboardType="decimal-pad"
          value={amount}
          onChangeText={setAmount}
        />
        <PrimaryButton
          label={busy ? "…" : "Solicitar saque"}
          variant="forest"
          onPress={onWithdraw}
          disabled={busy}
        />
        <View style={{ marginTop: 24 }}>
          <Title>Histórico</Title>
          {items.map((w) => (
            <Card key={w.id}>
              <Text style={{ fontWeight: "700" }}>R$ {Number(w.amount_brl).toFixed(2)}</Text>
              <Text style={{ color: colors.muted }}>{w.status}</Text>
            </Card>
          ))}
          {items.length === 0 && <Subtitle>Nenhum saque ainda.</Subtitle>}
        </View>
      </ScrollView>
    </Screen>
  );
}
