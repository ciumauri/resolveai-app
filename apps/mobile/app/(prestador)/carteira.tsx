import { useCallback, useMemo, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import {
  createWithdrawal,
  getMyWallet,
  listWalletTransactions,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { AlertPopup, Loader, PrimaryButton } from "@/components/ui";
import { brl, colors, fonts, spacing } from "@/lib/theme";

type Tx = {
  id: string;
  amount: string;
  type: string;
  label: string;
  created_at?: string | null;
};

function parseAmount(raw: string): number {
  const cleaned = String(raw || "")
    .trim()
    .replace(/\s/g, "")
    .replace(/R\$\s?/i, "")
    .replace(/\./g, "")
    .replace(",", ".");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : NaN;
}

function formatMoneyParts(value: string | number) {
  const n = Number(value) || 0;
  const [intPart, dec = "00"] = n.toFixed(2).split(".");
  const intFmt = Number(intPart).toLocaleString("pt-BR");
  return { intFmt, dec };
}

function agoLabel(iso?: string | null) {
  if (!iso) return "";
  const ms = Date.now() - new Date(iso).getTime();
  if (ms < 0) return "agora";
  const m = Math.floor(ms / 60_000);
  if (m < 60) return `há ${Math.max(1, m)} min`;
  const h = Math.floor(m / 60);
  if (h < 48) return `há ${h} h`;
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

/** B6 — Carteira · saque PIX (hi-fi) */
export default function CarteiraScreen() {
  const { user, refresh } = useAuth();
  const [available, setAvailable] = useState("0");
  const [pending, setPending] = useState("0");
  const [txs, setTxs] = useState<Tx[]>([]);
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState<{ title: string; message: string } | null>(null);

  const hasPix = !!(user?.payout_pix_key || "").trim();
  const money = useMemo(() => formatMoneyParts(available), [available]);

  const load = async () => {
    await refresh().catch(() => undefined);
    const [w, ledger] = await Promise.all([getMyWallet(), listWalletTransactions(50)]);
    setAvailable(String(w.balance_available));
    setPending(String(w.balance_pending));
    setTxs(ledger.items);
  };

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load()
        .catch((e) => setAlert({ title: "Erro", message: e.message }))
        .finally(() => setLoading(false));
    }, [])
  );

  const openWithdraw = () => {
    if (!hasPix) {
      setAlert({
        title: "Chave PIX necessária",
        message: "Cadastre sua chave PIX no perfil ou no onboarding antes de sacar.",
      });
      return;
    }
    const avail = Number(available) || 0;
    if (avail <= 0) {
      setAlert({
        title: "Sem saldo",
        message: "Só há valor disponível após o cliente confirmar o serviço.",
      });
      return;
    }
    setAmount(String(avail).replace(".", ","));
    setSheetOpen(true);
  };

  const confirmWithdraw = async () => {
    const n = parseAmount(amount);
    if (!n || n <= 0) {
      setAlert({ title: "Valor inválido", message: "Informe um valor maior que zero." });
      return;
    }
    const avail = Number(available) || 0;
    if (n > avail + 0.001) {
      setAlert({ title: "Saldo insuficiente", message: `Disponível: ${brl(avail)}` });
      return;
    }
    setBusy(true);
    try {
      await createWithdrawal(Number(n.toFixed(2)));
      setSheetOpen(false);
      setAmount("");
      setAlert({
        title: "Saque solicitado",
        message: "Enviado para análise do admin. O valor fica pendente até a liberação.",
      });
      await load();
    } catch (e) {
      setAlert({
        title: "Não foi possível sacar",
        message: e instanceof Error ? e.message : "Falha no saque",
      });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loader />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      {/* Header ink — hi-fi B6 */}
      <View
        style={{
          backgroundColor: colors.ink,
          paddingTop: Platform.OS === "web" ? 24 : 54,
          paddingHorizontal: 22,
          paddingBottom: 18,
        }}
      >
        <Text
          style={{
            fontFamily: fonts.bodySemi,
            fontSize: 11,
            letterSpacing: 1.4,
            textTransform: "uppercase",
            color: colors.brand,
            marginBottom: 10,
          }}
        >
          Disponível para saque
        </Text>
        <View style={{ flexDirection: "row", alignItems: "baseline", marginBottom: 18 }}>
          <Text style={{ fontFamily: fonts.displayBlack, fontSize: 28, color: colors.cream + "AA" }}>
            R${" "}
          </Text>
          <Text
            style={{
              fontFamily: fonts.displayBlack,
              fontSize: 48,
              lineHeight: 52,
              letterSpacing: -1.5,
              color: colors.cream,
            }}
          >
            {money.intFmt}
          </Text>
          <Text style={{ fontFamily: fonts.displayBlack, fontSize: 26, color: colors.cream + "8C" }}>
            ,{money.dec}
          </Text>
        </View>

        <View style={{ flexDirection: "row", gap: 10 }}>
          <Pressable
            onPress={openWithdraw}
            style={{
              flex: 1,
              backgroundColor: colors.brand,
              borderRadius: 12,
              paddingVertical: 15,
              alignItems: "center",
            }}
          >
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 15, color: colors.white }}>
              Sacar via PIX
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              /* já estamos no extrato abaixo */
            }}
            style={{
              paddingHorizontal: 18,
              paddingVertical: 15,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: colors.cream + "40",
            }}
          >
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 15, color: colors.cream }}>
              Extrato
            </Text>
          </Pressable>
        </View>

        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            marginTop: 16,
            borderTopWidth: 1,
            borderTopColor: colors.cream + "26",
            paddingTop: 14,
          }}
        >
          <Text style={{ fontFamily: fonts.body, fontSize: 13, color: colors.cream + "A6" }}>
            Pendente (em execução)
          </Text>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: colors.cream + "A6" }}>
            {brl(pending)}
          </Text>
        </View>

        {!hasPix ? (
          <Pressable
            onPress={() => router.push("/(prestador)/conta")}
            style={{ marginTop: 12 }}
          >
            <Text style={{ fontFamily: fonts.body, fontSize: 12, color: colors.brand }}>
              Cadastre a chave PIX na conta para sacar →
            </Text>
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 20, paddingBottom: 40 }}
      >
        <Text
          style={{
            fontFamily: fonts.bodySemi,
            fontSize: 11,
            letterSpacing: 1.4,
            textTransform: "uppercase",
            color: colors.muted,
            marginBottom: 14,
          }}
        >
          Movimentação
        </Text>

        {txs.length === 0 ? (
          <View
            style={{
              borderWidth: 1,
              borderStyle: "dashed",
              borderColor: colors.border,
              borderRadius: 14,
              padding: 22,
              backgroundColor: colors.card,
            }}
          >
            <Text style={{ fontFamily: fonts.display, fontSize: 18, color: colors.ink }}>
              Sem movimentações
            </Text>
            <Text
              style={{
                fontFamily: fonts.body,
                fontSize: 14,
                color: colors.mutedDark,
                marginTop: 8,
                lineHeight: 20,
              }}
            >
              Quando o cliente confirmar o serviço, o crédito aparece aqui. Saques também entram no
              extrato.
            </Text>
          </View>
        ) : (
          txs.map((t) => {
            const credit = (t.type || "").toUpperCase() === "CREDIT";
            const isWithdraw = (t.label || "").toLowerCase().includes("saque");
            return (
              <View
                key={t.id}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 14,
                  paddingVertical: 14,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.border,
                }}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    backgroundColor: isWithdraw
                      ? colors.sand
                      : credit
                        ? colors.forestBg
                        : colors.sand,
                  }}
                />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink }}>
                    {t.label}
                  </Text>
                  <Text style={{ fontFamily: fonts.body, fontSize: 12, color: colors.muted }}>
                    {agoLabel(t.created_at)}
                  </Text>
                </View>
                <Text
                  style={{
                    fontFamily: fonts.bodySemi,
                    fontSize: 15,
                    color: credit && !isWithdraw ? colors.forest : colors.ink,
                  }}
                >
                  {credit ? "+" : "−"} {brl(t.amount)}
                </Text>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Sheet saque */}
      <Modal visible={sheetOpen} transparent animationType="slide" onRequestClose={() => setSheetOpen(false)}>
        <Pressable
          style={{ flex: 1, backgroundColor: "rgba(22,19,15,0.45)", justifyContent: "flex-end" }}
          onPress={() => !busy && setSheetOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{
              backgroundColor: colors.cream,
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              padding: 22,
              paddingBottom: 34,
            }}
          >
            <Text style={{ fontFamily: fonts.display, fontSize: 22, marginBottom: 6 }}>
              Sacar via PIX
            </Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 14, color: colors.mutedDark, marginBottom: 16 }}>
              Chave: {user?.payout_pix_key} · Disponível {brl(available)}
            </Text>
            <Text
              style={{
                fontFamily: fonts.bodySemi,
                fontSize: 11,
                letterSpacing: 1.2,
                textTransform: "uppercase",
                color: colors.muted,
                marginBottom: 8,
              }}
            >
              Valor do saque
            </Text>
            <TextInput
              value={amount}
              onChangeText={(t) => setAmount(t.replace(/[^\d.,]/g, ""))}
              keyboardType={Platform.OS === "web" ? "default" : "decimal-pad"}
              placeholder="0,00"
              placeholderTextColor={colors.muted}
              style={{
                backgroundColor: colors.white,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 14,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontFamily: fonts.display,
                fontSize: 22,
                color: colors.ink,
                marginBottom: spacing.md,
              }}
            />
            <PrimaryButton
              label={busy ? "Enviando…" : "Confirmar saque"}
              onPress={confirmWithdraw}
              disabled={busy}
            />
            <PrimaryButton
              label="Cancelar"
              variant="outline"
              onPress={() => setSheetOpen(false)}
              disabled={busy}
            />
          </Pressable>
        </Pressable>
      </Modal>

      <AlertPopup
        visible={!!alert}
        title={alert?.title || ""}
        message={alert?.message || ""}
        onClose={() => {
          const goAccount = alert?.title === "Chave PIX necessária";
          setAlert(null);
          if (goAccount) router.push("/(prestador)/conta");
        }}
      />
    </View>
  );
}
