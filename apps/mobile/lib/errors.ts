const NETWORK_RE =
  /failed to fetch|network request failed|network ?error|load failed|internet connection|timed? ?out|econnrefused|enotfound|socket|unreachable|abort|conexão recusada|unable to resolve/i;

const SERVER_DOWN_RE =
  /^(erro na api|internal server error|bad gateway|service unavailable|gateway timeout)$/i;

/** Mensagem amigável para falhas de rede / servidor fora do ar. */
export function friendlyErrorMessage(
  error: unknown,
  fallback = "Algo deu errado. Tente de novo em instantes."
): string {
  const raw =
    error instanceof Error ? error.message : typeof error === "string" ? error : "";
  const msg = (raw || "").trim();
  if (!msg) return fallback;

  if (NETWORK_RE.test(msg)) {
    return "Sem conexão com o servidor. Verifique sua internet e se o serviço está no ar, depois tente de novo.";
  }
  if (SERVER_DOWN_RE.test(msg)) {
    return "O servidor está indisponível no momento. Tente novamente em instantes.";
  }
  return msg;
}

/** Traduz status HTTP + detail da API para texto exibível. */
export function httpErrorMessage(status: number, detail?: string): string {
  const cleaned =
    typeof detail === "string" && detail.trim() && !NETWORK_RE.test(detail)
      ? detail.trim()
      : "";

  if (status === 401) return cleaned || "E-mail ou senha incorretos.";
  if (status === 403) return cleaned || "Você não tem permissão para esta ação.";
  if (status === 404) return cleaned || "Não encontramos o que você pediu.";
  if (status === 408 || status === 504) {
    return "A conexão demorou demais. Tente de novo.";
  }
  if (status === 502 || status === 503 || status >= 500) {
    return "O servidor está indisponível no momento. Tente novamente em instantes.";
  }
  if (cleaned) return cleaned;
  return "Não foi possível concluir. Tente de novo.";
}
