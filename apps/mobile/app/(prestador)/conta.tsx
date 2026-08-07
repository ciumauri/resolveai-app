import { useCallback, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  Share,
  Text,
  TextInput,
  View,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";
import {
  getMyInvite,
  getPrestadorProfile,
  listCategories,
  type Category,
} from "@/lib/api";
import { getOnboarding } from "@/lib/onboarding";
import { isQuoteBlockedByVerification } from "@/lib/onboarding";
import {
  getPrestadorLocalProfile,
  savePrestadorLocalProfile,
} from "@/lib/prestador-profile";
import { Screen } from "@/components/ui";
import { initialsFromName, shortDisplayName } from "@/lib/names";
import { useSafeBottomPad } from "@/lib/safe-area";
import { colors, fonts, spacing } from "@/lib/theme";

/** B13 — Meu perfil (só prestador / gerente logado) */
export default function PrestadorConta() {
  const { user, logout, refresh } = useAuth();
  const insets = useSafeAreaInsets();
  const modalPad = useSafeBottomPad(24);
  const [invite, setInvite] = useState<{
    code: string;
    message: string;
    whatsapp_url: string;
  } | null>(null);
  const [stats, setStats] = useState<{
    rating: number;
    rating_count: number;
    paid_jobs: number;
    avg_response_hours: number;
    category_ids: string[];
  } | null>(null);
  const [cats, setCats] = useState<Category[]>([]);
  const [radiusKm, setRadiusKm] = useState(12);
  const [base, setBase] = useState("");
  const [bio, setBio] = useState("");
  const [bioDraft, setBioDraft] = useState("");
  const [editBio, setEditBio] = useState(false);
  const [portfolioCount, setPortfolioCount] = useState(0);

  const needsKyc = isQuoteBlockedByVerification(user?.verification_status, user?.role);
  const verified = user?.verification_status === "APPROVED";

  const load = useCallback(async () => {
    await refresh().catch(() => undefined);
    const [inv, local, onb, allCats] = await Promise.all([
      getMyInvite().catch(() => null),
      getPrestadorLocalProfile(),
      getOnboarding(),
      listCategories().catch(() => [] as Category[]),
    ]);
    setInvite(inv);
    setBio(local.bio || "");
    setPortfolioCount(local.portfolioCount || 0);
    if (onb?.radiusKm) setRadiusKm(onb.radiusKm);
    if (onb?.baseNeighborhood) setBase(onb.baseNeighborhood);
    setCats(allCats);
    if (user?.id) {
      const p = await getPrestadorProfile(user.id).catch(() => null);
      if (p) {
        setStats({
          rating: p.rating,
          rating_count: p.rating_count || 0,
          paid_jobs: p.paid_jobs,
          avg_response_hours: p.avg_response_hours || 0,
          category_ids: p.category_ids || [],
        });
      }
    }
  }, [user?.id, refresh]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const displayName = shortDisplayName(
    user?.full_name || user?.email?.split("@")[0],
    "Prestador"
  );
  const initials = initialsFromName(displayName);

  const myCats = (stats?.category_ids || [])
    .map((id) => cats.find((c) => c.id === id))
    .filter(Boolean) as Category[];

  const responseLabel =
    stats && stats.avg_response_hours > 0 ? `${Math.round(stats.avg_response_hours)}h` : "—";

  const photosMissing = Math.max(0, 6 - portfolioCount);

  return (
    <Screen scroll padded>
      <View
        style={{
          marginBottom: spacing.md,
          paddingBottom: 14,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        }}
      >
        <Text style={{ fontFamily: fonts.display, fontSize: 19, color: colors.ink }}>
          Meu perfil
        </Text>
      </View>

      {needsKyc ? (
        <Pressable
          onPress={() =>
            router.push(
              user?.verification_status === "PENDING" || user?.verification_status === "REJECTED"
                ? "/onboarding/analise"
                : "/onboarding/documentos"
            )
          }
          style={{
            backgroundColor: "#FFEDE4",
            borderRadius: 12,
            padding: 14,
            marginBottom: spacing.md,
            borderWidth: 1,
            borderColor: colors.brand,
          }}
        >
          <Text style={{ fontFamily: fonts.bodySemi, color: colors.brandDark }}>
            {user?.verification_status === "PENDING"
              ? "Cadastro em análise — toque para ver status"
              : "Complete a verificação para orçar →"}
          </Text>
        </Pressable>
      ) : null}

      <ProfileBody
        initials={initials}
        displayName={displayName}
        verified={verified}
        verificationStatus={user?.verification_status}
        stats={stats}
        responseLabel={responseLabel}
        bio={bio}
        myCats={myCats}
        radiusKm={radiusKm}
        base={base}
        portfolioCount={portfolioCount}
        editing
        onEditBio={() => {
          setBioDraft(bio);
          setEditBio(true);
        }}
        onEditCats={() => router.push("/onboarding/categorias")}
        onAddPhoto={async () => {
          const next = Math.min(6, portfolioCount + 1);
          setPortfolioCount(next);
          await savePrestadorLocalProfile({ portfolioCount: next });
        }}
      />

      {photosMissing > 0 ? (
        <View
          style={{
            backgroundColor: colors.ink,
            borderRadius: 14,
            padding: 16,
            marginBottom: spacing.md,
          }}
        >
          <Text
            style={{
              fontFamily: fonts.bodySemi,
              fontSize: 11,
              letterSpacing: 1.2,
              textTransform: "uppercase",
              color: colors.brand,
              marginBottom: 8,
            }}
          >
            Perfil completo aparece mais
          </Text>
          <Text style={{ fontFamily: fonts.body, fontSize: 13, lineHeight: 20, color: colors.cream + "A6" }}>
            Faltam {photosMissing} foto{photosMissing === 1 ? "" : "s"} para o seu perfil subir no topo
            da lista de orçamentos.
          </Text>
        </View>
      ) : null}

      {invite ? (
        <View style={{ marginBottom: spacing.md }}>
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
            Indicar prestador · {invite.code}
          </Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Pressable
              onPress={async () => {
                try {
                  await Share.share({ message: invite.message });
                } catch {
                  Alert.alert("Código", invite.code);
                }
              }}
              style={{
                flex: 1,
                backgroundColor: colors.brand,
                borderRadius: 12,
                paddingVertical: 14,
                alignItems: "center",
              }}
            >
              <Text style={{ fontFamily: fonts.bodySemi, color: colors.white }}>Compartilhar</Text>
            </Pressable>
            <Pressable
              onPress={() => Linking.openURL(invite.whatsapp_url)}
              style={{
                flex: 1,
                backgroundColor: colors.white,
                borderWidth: 1,
                borderColor: colors.ink,
                borderRadius: 12,
                paddingVertical: 14,
                alignItems: "center",
              }}
            >
              <Text style={{ fontFamily: fonts.bodySemi, color: colors.ink }}>WhatsApp</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      <Pressable
        onPress={async () => {
          await logout();
          router.replace("/");
        }}
        style={{ paddingVertical: 16, alignItems: "center" }}
      >
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 15, color: colors.error }}>
          Sair da conta
        </Text>
      </Pressable>

      <Modal visible={editBio} transparent animationType="fade">
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <Pressable
            style={{
              flex: 1,
              backgroundColor: "rgba(22,19,15,0.45)",
              justifyContent: "flex-end",
              paddingHorizontal: 16,
              paddingBottom: modalPad,
              paddingTop: insets.top + 16,
            }}
            onPress={() => setEditBio(false)}
          >
            <Pressable
              onPress={(e) => e.stopPropagation()}
              style={{
                backgroundColor: colors.cream,
                borderRadius: 16,
                padding: 18,
                maxHeight: "85%",
              }}
            >
              <Text style={{ fontFamily: fonts.display, fontSize: 20, marginBottom: 12 }}>
                Sobre o seu trabalho
              </Text>
              <TextInput
                value={bioDraft}
                onChangeText={setBioDraft}
                multiline
                placeholder="Ex.: Hidráulica residencial há 12 anos em Foz…"
                placeholderTextColor={colors.muted}
                style={{
                  minHeight: 110,
                  backgroundColor: colors.white,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: 12,
                  padding: 12,
                  fontFamily: fonts.body,
                  fontSize: 14,
                  color: colors.ink,
                  textAlignVertical: "top",
                  marginBottom: 12,
                }}
              />
              <Pressable
                onPress={async () => {
                  const next = bioDraft.trim();
                  setBio(next);
                  await savePrestadorLocalProfile({ bio: next });
                  setEditBio(false);
                }}
                style={{
                  backgroundColor: colors.brand,
                  borderRadius: 12,
                  paddingVertical: 14,
                  alignItems: "center",
                }}
              >
                <Text style={{ fontFamily: fonts.bodySemi, color: colors.white }}>Salvar</Text>
              </Pressable>
              <Pressable
                onPress={() => setEditBio(false)}
                style={{ paddingVertical: 14, alignItems: "center", marginTop: 4 }}
              >
                <Text style={{ fontFamily: fonts.bodySemi, color: colors.mutedDark }}>Cancelar</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </Screen>
  );
}

function ProfileBody({
  initials,
  displayName,
  verified,
  verificationStatus,
  stats,
  responseLabel,
  bio,
  myCats,
  radiusKm,
  base,
  portfolioCount,
  editing,
  onEditBio,
  onEditCats,
  onAddPhoto,
}: {
  initials: string;
  displayName: string;
  verified: boolean;
  verificationStatus?: string | null;
  stats: {
    rating: number;
    rating_count: number;
    paid_jobs: number;
    avg_response_hours: number;
  } | null;
  responseLabel: string;
  bio: string;
  myCats: Category[];
  radiusKm: number;
  base: string;
  portfolioCount: number;
  editing: boolean;
  onEditBio?: () => void;
  onEditCats?: () => void;
  onAddPhoto?: () => void;
}) {
  return (
    <>
      <View style={{ flexDirection: "row", gap: 14, alignItems: "center", marginBottom: spacing.md }}>
        <View style={{ position: "relative" }}>
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 18,
              backgroundColor: colors.brand,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontFamily: fonts.displayBlack, fontSize: 24, color: colors.white }}>
              {initials}
            </Text>
          </View>
          {editing ? (
            <View
              style={{
                position: "absolute",
                right: -5,
                bottom: -5,
                width: 26,
                height: 26,
                borderRadius: 13,
                backgroundColor: colors.ink,
                borderWidth: 2,
                borderColor: colors.cream,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ color: colors.cream, fontSize: 12 }}>✎</Text>
            </View>
          ) : null}
        </View>
        <View style={{ flex: 1 }}>
          <Text
            selectable
            numberOfLines={1}
            style={{
              fontFamily: fonts.displayBlack,
              fontSize: 18,
              letterSpacing: -0.4,
              color: colors.ink,
            }}
          >
            {displayName}
          </Text>
          <Text
            style={{
              fontFamily: fonts.bodySemi,
              fontSize: 13,
              color: verified ? colors.forest : colors.mutedDark,
              marginTop: 3,
            }}
          >
            {verified
              ? "✓ Documento e CPF verificados"
              : verificationStatus === "PENDING"
                ? "Verificação em andamento"
                : "Verificação pendente"}
          </Text>
        </View>
      </View>

      {stats ? (
        <View style={{ flexDirection: "row", gap: 9, marginBottom: spacing.md }}>
          <StatCard
            value={stats.rating.toFixed(1).replace(".", ",")}
            label={`${stats.rating_count} avaliações`}
          />
          <StatCard value={String(stats.paid_jobs)} label="serviços" />
          <StatCard value={responseLabel} label="resposta" />
        </View>
      ) : null}

      <SectionHeader
        title={editing ? "Sobre o seu trabalho" : "Sobre o trabalho"}
        action={editing ? "Editar" : undefined}
        onAction={onEditBio}
      />
      <View
        style={{
          backgroundColor: colors.white,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: 13,
          padding: 14,
          marginBottom: spacing.md,
        }}
      >
        <Text style={{ fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: colors.mutedDark }}>
          {bio || (editing ? "Conte em poucas linhas o que você faz. Isso aparece para o cliente." : "Sem descrição.")}
        </Text>
      </View>

      <SectionHeader
        title="Categorias e área"
        action={editing ? "Editar" : undefined}
        onAction={onEditCats}
      />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7, marginBottom: spacing.md }}>
        {myCats.length === 0 ? (
          editing ? (
            <Pressable
              onPress={onEditCats}
              style={{
                backgroundColor: colors.white,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 9,
                paddingVertical: 9,
                paddingHorizontal: 13,
              }}
            >
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: colors.muted }}>
                Escolher categorias
              </Text>
            </Pressable>
          ) : (
            <Text style={{ fontFamily: fonts.body, fontSize: 13, color: colors.muted }}>
              Sem categorias
            </Text>
          )
        ) : (
          myCats.map((c) => (
            <View
              key={c.id}
              style={{
                backgroundColor: colors.ink,
                borderRadius: 9,
                paddingVertical: 9,
                paddingHorizontal: 13,
              }}
            >
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: colors.cream }}>
                {c.name}
              </Text>
            </View>
          ))
        )}
        <View
          style={{
            backgroundColor: colors.white,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 9,
            paddingVertical: 9,
            paddingHorizontal: 13,
          }}
        >
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: colors.ink }}>
            {radiusKm} km{base ? ` · ${base.split("—")[0].trim()}` : ""}
          </Text>
        </View>
      </View>

      <SectionHeader title="Trabalhos anteriores" meta={`${portfolioCount} fotos`} />
      <View style={{ flexDirection: "row", gap: 7, marginBottom: spacing.md }}>
        {[0, 1, 2].map((i) => (
          <View
            key={i}
            style={{
              flex: 1,
              aspectRatio: 1,
              borderRadius: 11,
              backgroundColor: i < portfolioCount ? "#C8BFB2" : colors.cream,
              borderWidth: 1,
              borderColor: colors.border,
              opacity: i < portfolioCount ? 1 : 0.7,
            }}
          />
        ))}
        {editing ? (
          <Pressable
            onPress={onAddPhoto}
            style={{
              flex: 1,
              aspectRatio: 1,
              borderRadius: 11,
              borderWidth: 1.5,
              borderStyle: "dashed",
              borderColor: "#A79E92",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: 22, color: colors.muted }}>+</Text>
          </Pressable>
        ) : (
          <View style={{ flex: 1 }} />
        )}
      </View>
    </>
  );
}

function StatCard({ value, label }: { value: string; label: string }) {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.white,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 13,
        padding: 13,
      }}
    >
      <Text style={{ fontFamily: fonts.displayBlack, fontSize: 21, color: colors.ink }}>{value}</Text>
      <Text style={{ fontFamily: fonts.body, fontSize: 11, color: colors.muted, marginTop: 2 }}>
        {label}
      </Text>
    </View>
  );
}

function SectionHeader({
  title,
  action,
  meta,
  onAction,
}: {
  title: string;
  action?: string;
  meta?: string;
  onAction?: () => void;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "baseline",
        marginBottom: 8,
      }}
    >
      <Text
        style={{
          fontFamily: fonts.bodySemi,
          fontSize: 11,
          letterSpacing: 1.2,
          textTransform: "uppercase",
          color: colors.muted,
        }}
      >
        {title}
      </Text>
      {action && onAction ? (
        <Pressable onPress={onAction}>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: colors.brandDark }}>
            {action}
          </Text>
        </Pressable>
      ) : meta ? (
        <Text style={{ fontFamily: fonts.body, fontSize: 12, color: colors.muted }}>{meta}</Text>
      ) : null}
    </View>
  );
}
