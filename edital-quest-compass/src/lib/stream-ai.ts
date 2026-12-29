export type Msg = { role: "user" | "assistant"; content: string };

const INTERVALO_ATUALIZACAO_MS = 60;

export async function streamAi(
  messages: Msg[],
  instructions: string,
  onText: (full: string) => void,
  signal?: AbortSignal,
) {
  let res: Response;
  try {
    res = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages, instructions }),
      signal: signal ?? null,
    });
  } catch (erro) {
    if (signal?.aborted) throw erro;
    throw new Error("Não foi possível conectar à IA. Verifique sua internet e tente novamente.");
  }

  if (!res.ok || !res.body) {
    const err = (await res.json().catch(() => null)) as { error?: string } | null;
    if (res.status === 402) {
      throw new Error(
        "A IA está pausada: os créditos da conta acabaram. Adicione créditos e tente de novo.",
      );
    }
    if (res.status === 429)
      throw new Error("Muitas solicitações. Aguarde um instante e tente novamente.");
    throw new Error(err?.error || "Não foi possível falar com a IA. Tente novamente.");
  }

  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let full = "";
  let ultimaAtualizacao = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      full += dec.decode(value, { stream: true });
      const agora = Date.now();
      if (agora - ultimaAtualizacao >= INTERVALO_ATUALIZACAO_MS) {
        onText(full);
        ultimaAtualizacao = agora;
      }
    }
    full += dec.decode();
  } catch (erro) {
    if (signal?.aborted) throw erro;
    throw new Error("A conexão com a IA foi interrompida. Tente novamente.");
  } finally {
    reader.releaseLock();
  }
  if (!full.trim()) throw new Error("A IA não retornou resposta. Tente novamente.");
  onText(full);
  return full;
}
