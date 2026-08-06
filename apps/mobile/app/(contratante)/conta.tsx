import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useAuth } from "@/lib/auth";
import {
  addAddress,
  getPaymentPrefs,
  listAddresses,
  removeAddress,
  savePaymentPrefs,
  type PaymentPrefs,
  type SavedAddress,
} from "@/lib/account";
import {
  AlertPopup,
  Card,
  Chip,
  Field,
  Label,
  PrimaryButton,
  Screen,
  Subtitle,
  Title,
} from "@/components/ui";
import { colors, fonts, spacing } from "@/lib/theme";

/** A13 — Conta do contratante (endereços + PIX; sem crédito R$ 30). */
export default function ContaScreen() {
  const { user, logout } = useAuth();
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [prefs, setPrefs] = useState<PaymentPrefs>({});
  const [section, setSection] = useState<"menu" | "addresses" | "payment">("menu");
  const [label, setLabel] = useState("Casa");
  const [addressText, setAddressText] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [pixKey, setPixKey] = useState("");
  const [pixType, setPixType] = useState<"CPF" | "PHONE" | "EMAIL">("CPF");
  const [holder, setHolder] = useState("");
  const [phone, setPhone] = useState("");
  const [alert, setAlert] = useState<{ title: string; message: string } | null>(null);

  const reload = useCallback(async () => {
    setAddresses(await listAddresses());
    const p = await getPaymentPrefs();
    setPrefs(p);
    setPixKey(p.pix_key || "");
    setPixType(p.pix_type || "CPF");
    setHolder(p.holder_name || "");
    setPhone(p.phone || "");
  }, []);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  const initials = (user?.email || "?").slice(0, 2).toUpperCase();
  const pixMask = prefs.pix_key
    ? `PIX · ****${prefs.pix_key.replace(/\D/g, "").slice(-4) || prefs.pix_key.slice(-4)}`
    : "Nenhum";

  if (section === "addresses") {
    return (
      <Screen scroll>
        <Pressable onPress={() => setSection("menu")} style={{ marginBottom: spacing.sm }}>
          <Text style={{ fontFamily: fonts.bodySemi, color: colors.ink }}>← Conta</Text>
        </Pressable>
        <Title>Meus endereços</Title>
        <Subtitle>Usados ao descrever um serviço.</Subtitle>

        {addresses.map((a) => (
          <Card key={a.id}>
            <Text style={{ fontFamily: fonts.bodySemi, color: colors.ink }}>{a.label}</Text>
            <Text style={{ fontFamily: fonts.body, color: colors.mutedDark, marginTop: 6 }}>
              {a.address_text}
              {a.neighborhood ? ` · ${a.neighborhood}` : ""}
            </Text>
            <PrimaryButton
              label="Remover"
              variant="outline"
              onPress={async () => setAddresses(await removeAddress(a.id))}
            />
          </Card>
        ))}

        <Label>Apelido</Label>
        <Field value={label} onChangeText={setLabel} placeholder="Casa, Trabalho…" />
        <Label>Endereço</Label>
        <Field value={addressText} onChangeText={setAddressText} placeholder="Rua, número" />
        <Label>Bairro</Label>
        <Field value={neighborhood} onChangeText={setNeighborhood} placeholder="Centro" />
        <PrimaryButton
          label="Salvar endereço"
          onPress={async () => {
            if (addressText.trim().length < 5) {
              setAlert({ title: "Endereço", message: "Informe um endereço completo." });
              return;
            }
            setAddresses(
              await addAddress({
                label: label.trim() || "Endereço",
                address_text: addressText.trim(),
                neighborhood: neighborhood.trim() || undefined,
              })
            );
            setAddressText("");
            setNeighborhood("");
            setAlert({ title: "Salvo", message: "Endereço adicionado." });
          }}
        />
        <AlertPopup
          visible={!!alert}
          title={alert?.title ?? ""}
          message={alert?.message ?? ""}
          onClose={() => setAlert(null)}
        />
      </Screen>
    );
  }

  if (section === "payment") {
    return (
      <Screen scroll>
        <Pressable onPress={() => setSection("menu")} style={{ marginBottom: spacing.sm }}>
          <Text style={{ fontFamily: fonts.bodySemi, color: colors.ink }}>← Conta</Text>
        </Pressable>
        <Title>Formas de pagamento</Title>
        <Subtitle>Dados para agilizar o checkout PIX.</Subtitle>

        <Label>Tipo de chave</Label>
        <View style={{ flexDirection: "row", gap: 8, marginBottom: spacing.md }}>
          {(["CPF", "PHONE", "EMAIL"] as const).map((t) => (
            <Chip
              key={t}
              label={t === "PHONE" ? "Celular" : t === "EMAIL" ? "E-mail" : "CPF"}
              active={pixType === t}
              onPress={() => setPixType(t)}
            />
          ))}
        </View>
        <Label>Chave PIX</Label>
        <Field value={pixKey} onChangeText={setPixKey} placeholder="Sua chave" autoCapitalize="none" />
        <Label>Nome no documento</Label>
        <Field value={holder} onChangeText={setHolder} placeholder="Como no CPF" />
        <Label>Telefone</Label>
        <Field
          value={phone}
          onChangeText={setPhone}
          placeholder="(45) 9 0000-0000"
          keyboardType="phone-pad"
        />
        <PrimaryButton
          label="Salvar"
          onPress={async () => {
            const next = {
              pix_key: pixKey.trim() || undefined,
              pix_type: pixType,
              holder_name: holder.trim() || undefined,
              phone: phone.trim() || undefined,
            };
            await savePaymentPrefs(next);
            setPrefs(next);
            setAlert({ title: "Salvo", message: "Preferências de pagamento atualizadas." });
          }}
        />
        <AlertPopup
          visible={!!alert}
          title={alert?.title ?? ""}
          message={alert?.message ?? ""}
          onClose={() => setAlert(null)}
        />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <Title>Conta</Title>
      <Card>
        <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
          <View
            style={{
              width: 60,
              height: 60,
              borderRadius: 18,
              backgroundColor: colors.ink,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontFamily: fonts.display, fontSize: 20, color: colors.cream }}>
              {initials}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text
              selectable
              numberOfLines={2}
              style={{ fontFamily: fonts.display, fontSize: 20, color: colors.ink }}
            >
              {holder || user?.email}
            </Text>
            <Text style={{ fontFamily: fonts.body, color: colors.muted, marginTop: 4, fontSize: 13 }}>
              {[phone, "Foz do Iguaçu"].filter(Boolean).join(" · ")}
            </Text>
          </View>
        </View>
      </Card>

      <Card style={{ padding: 0, overflow: "hidden" }}>
        <MenuRow
          label="Meus endereços"
          meta={`${addresses.length} salvos`}
          onPress={() => setSection("addresses")}
        />
        <MenuRow label="Formas de pagamento" meta={pixMask} onPress={() => setSection("payment")} />
        <MenuRow
          label="Meus pedidos"
          meta="›"
          onPress={() => router.push("/(contratante)/pedidos")}
          last
        />
      </Card>

      <Card ink>
        <Text style={{ fontFamily: fonts.display, fontSize: 19, color: colors.cream, marginBottom: 6 }}>
          Conhece um bom profissional?
        </Text>
        <Text style={{ fontFamily: fonts.body, fontSize: 14, color: colors.cream + "A6", lineHeight: 21 }}>
          Indique para o gerente da sua cidade. O crédito de indicação ao contratante ainda não está
          ativo no produto.
        </Text>
      </Card>

      <PrimaryButton
        label="Sair da conta"
        variant="outline"
        onPress={async () => {
          await logout();
          router.replace("/");
        }}
      />
    </Screen>
  );
}

function MenuRow({
  label,
  meta,
  onPress,
  last,
}: {
  label: string;
  meta: string;
  onPress: () => void;
  last?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingVertical: 16,
        paddingHorizontal: 18,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: "#EFEAE1",
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <Text style={{ fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink }}>{label}</Text>
      <Text style={{ fontFamily: fonts.body, fontSize: 13, color: colors.muted }}>{meta}</Text>
    </Pressable>
  );
}
