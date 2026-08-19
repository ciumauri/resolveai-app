import { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { PrimaryButton } from "@/components/ui";
import { useSafeBottomPad } from "@/lib/safe-area";
import { colors, fonts } from "@/lib/theme";

const WEEKDAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const HOURS = Array.from({ length: 15 }, (_, i) => i + 7); // 07h — 21h

function dayOptions(count = 14) {
  const today = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    const label =
      i === 0
        ? "Hoje"
        : i === 1
          ? "Amanhã"
          : `${WEEKDAYS[d.getDay()]} ${d.getDate()}`;
    return { date: d, label, sub: `${d.getDate()} ${MONTHS[d.getMonth()]}` };
  });
}

function sameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

type Props = {
  visible: boolean;
  initial?: string | null;
  busy?: boolean;
  onClose: () => void;
  onConfirm: (isoDate: string) => void;
  onClear?: () => void;
};

/** Seletor de dia + hora para combinar a execução do job (sem picker nativo). */
export function ScheduleSheet({ visible, initial, busy, onClose, onConfirm, onClear }: Props) {
  const padBottom = useSafeBottomPad(20);
  const days = useMemo(() => dayOptions(), []);
  const initialDate = initial ? new Date(initial) : null;
  const valid = initialDate && !Number.isNaN(initialDate.getTime()) ? initialDate : null;

  const [day, setDay] = useState<Date>(valid || days[0].date);
  const [hour, setHour] = useState<number>(valid ? valid.getHours() : 9);

  const now = new Date();
  const isToday = sameDay(day, now);
  const selected = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, 0, 0, 0);
  const inPast = selected.getTime() < now.getTime();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable
        style={{ flex: 1, backgroundColor: "rgba(22,19,15,0.45)", justifyContent: "flex-end" }}
        onPress={() => !busy && onClose()}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={{
            backgroundColor: colors.cream,
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            paddingTop: 20,
            paddingBottom: padBottom,
            maxHeight: "85%",
          }}
        >
          <ScrollView
            bounces={false}
            contentContainerStyle={{ paddingHorizontal: 22 }}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={{ fontFamily: fonts.display, fontSize: 22, color: colors.ink }}>
              Combinar data e hora
            </Text>
            <Text
              style={{
                fontFamily: fonts.body,
                fontSize: 14,
                color: colors.mutedDark,
                marginTop: 6,
                marginBottom: 16,
                lineHeight: 20,
              }}
            >
              O cliente vê o horário combinado no pedido dele.
            </Text>

            <Text style={styles.sectionLabel}>Dia</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingBottom: 4 }}
            >
              {days.map((d) => {
                const active = sameDay(d.date, day);
                return (
                  <Pressable
                    key={d.date.toISOString()}
                    onPress={() => setDay(d.date)}
                    style={[styles.dayChip, active && styles.dayChipActive]}
                  >
                    <Text
                      style={{
                        fontFamily: fonts.bodySemi,
                        fontSize: 13,
                        color: active ? colors.cream : colors.ink,
                      }}
                    >
                      {d.label}
                    </Text>
                    <Text
                      style={{
                        fontFamily: fonts.body,
                        fontSize: 11,
                        color: active ? colors.cream + "B0" : colors.muted,
                        marginTop: 2,
                      }}
                    >
                      {d.sub}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={[styles.sectionLabel, { marginTop: 18 }]}>Hora</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {HOURS.map((h) => {
                const active = h === hour;
                const disabled = isToday && h <= now.getHours();
                return (
                  <Pressable
                    key={h}
                    disabled={disabled}
                    onPress={() => setHour(h)}
                    style={[
                      styles.hourChip,
                      active && styles.hourChipActive,
                      disabled && { opacity: 0.35 },
                    ]}
                  >
                    <Text
                      style={{
                        fontFamily: fonts.bodySemi,
                        fontSize: 13,
                        color: active ? colors.cream : colors.ink,
                      }}
                    >
                      {String(h).padStart(2, "0")}h
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={{ marginTop: 20 }}>
              <PrimaryButton
                label={busy ? "Salvando…" : "Confirmar horário"}
                variant="forest"
                onPress={() => onConfirm(selected.toISOString())}
                disabled={busy || inPast}
              />
              {onClear && valid ? (
                <PrimaryButton
                  label="Remover agendamento"
                  variant="ghost"
                  onPress={onClear}
                  disabled={busy}
                />
              ) : null}
              <PrimaryButton
                label="Cancelar"
                variant="outline"
                onPress={onClose}
                disabled={busy}
              />
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = {
  sectionLabel: {
    fontFamily: fonts.bodySemi,
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: "uppercase" as const,
    color: colors.muted,
    marginBottom: 8,
  },
  dayChip: {
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: "center" as const,
    minWidth: 76,
  },
  dayChipActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  hourChip: {
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  hourChipActive: { backgroundColor: colors.ink, borderColor: colors.ink },
};
