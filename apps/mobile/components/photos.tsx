import { useState } from "react";
import { Alert, Image, Platform, Pressable, ScrollView, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { colors, fonts, radius, spacing } from "@/lib/theme";
import { mediaUrl } from "@/lib/api";

export function PhotoPickerRow({
  uris,
  onChange,
  max = 4,
  label = "Fotos",
}: {
  uris: string[];
  onChange: (uris: string[]) => void;
  max?: number;
  label?: string;
}) {
  const pick = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          "Permissão necessária",
          "Libere o acesso às fotos nas configurações do celular para anexar imagens."
        );
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.7,
        allowsMultipleSelection: Platform.OS !== "android" || Number(Platform.Version) >= 33,
        selectionLimit: Math.max(1, max - uris.length),
        exif: false,
      });
      if (res.canceled) return;
      const next = [...uris, ...res.assets.map((a) => a.uri)].slice(0, max);
      onChange(next);
    } catch (e) {
      Alert.alert(
        "Não foi possível abrir as fotos",
        e instanceof Error ? e.message : "Tente novamente."
      );
    }
  };

  return (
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
        {label}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ flexDirection: "row", gap: 10 }}>
          {uris.map((uri) => (
            <View key={uri} style={{ position: "relative" }}>
              <Image
                source={{ uri }}
                style={{ width: 76, height: 76, borderRadius: 12, backgroundColor: colors.borderStrong }}
              />
              <Pressable
                onPress={() => onChange(uris.filter((u) => u !== uri))}
                style={{
                  position: "absolute",
                  top: -6,
                  right: -6,
                  width: 22,
                  height: 22,
                  borderRadius: 11,
                  backgroundColor: colors.ink,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ color: colors.cream, fontSize: 12, fontFamily: fonts.bodySemi }}>×</Text>
              </Pressable>
            </View>
          ))}
          {uris.length < max ? (
            <Pressable
              onPress={pick}
              style={{
                width: 76,
                height: 76,
                borderRadius: 12,
                borderWidth: 1.5,
                borderStyle: "dashed",
                borderColor: "#7A8C7C",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ fontSize: 24, color: colors.muted }}>+</Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

export function PhotoGallery({
  urls,
  emptyLabel,
}: {
  urls: string[];
  emptyLabel?: string;
}) {
  if (!urls.length) {
    return emptyLabel ? (
      <Text style={{ fontFamily: fonts.body, color: colors.muted, marginTop: 6 }}>{emptyLabel}</Text>
    ) : null;
  }
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
      <View style={{ flexDirection: "row", gap: 10 }}>
        {urls.map((url) => (
          <Image
            key={url}
            source={{ uri: mediaUrl(url) }}
            style={{
              width: 110,
              height: 110,
              borderRadius: radius.md,
              backgroundColor: colors.borderStrong,
            }}
          />
        ))}
      </View>
    </ScrollView>
  );
}
