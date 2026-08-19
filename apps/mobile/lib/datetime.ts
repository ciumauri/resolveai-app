const WEEKDAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MONTHS = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

const WEEKDAYS_LONG = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
];
const MONTHS_LONG = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** "hoje, 14h" · "amanhã, 09h" · "sex, 08h" · "12 mar, 08h" */
export function shortDateTimeLabel(iso?: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;

  const hour = `${String(date.getHours()).padStart(2, "0")}h`;
  const days = Math.round((startOfDay(date) - startOfDay(new Date())) / 86_400_000);

  if (days === 0) return `hoje, ${hour}`;
  if (days === 1) return `amanhã, ${hour}`;
  if (days === -1) return `ontem, ${hour}`;
  if (days > 1 && days < 7) return `${WEEKDAYS[date.getDay()]}, ${hour}`;
  if (days < -1 && days > -7) return `${WEEKDAYS[date.getDay()]}, ${hour}`;
  return `${date.getDate()} ${MONTHS[date.getMonth()]}, ${hour}`;
}

/** "Sexta, 12 de março às 14h" — texto completo para confirmação. */
export function longDateTimeLabel(iso?: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const relative = shortDateTimeLabel(iso);
  if (relative?.startsWith("hoje") || relative?.startsWith("amanhã")) {
    const [prefix] = relative.split(",");
    return `${prefix[0].toUpperCase()}${prefix.slice(1)} às ${String(date.getHours()).padStart(2, "0")}h`;
  }
  return `${WEEKDAYS_LONG[date.getDay()]}, ${date.getDate()} de ${MONTHS_LONG[date.getMonth()]} às ${String(
    date.getHours()
  ).padStart(2, "0")}h`;
}

/** "09:58" — hora da mensagem no chat. */
export function timeLabel(iso?: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

/** "12 mar" — para itens antigos onde a hora não importa. */
export function shortDateLabel(iso?: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const days = Math.round((startOfDay(date) - startOfDay(new Date())) / 86_400_000);
  if (days === 0) return "hoje";
  if (days === -1) return "ontem";
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}
