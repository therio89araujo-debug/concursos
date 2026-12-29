import { afterEach, describe, expect, it, vi } from "vitest";
import { streamAi } from "@/lib/stream-ai";

const mensagens = [{ role: "user" as const, content: "Olá" }];

describe("Respostas da IA", () => {
  afterEach(() => vi.restoreAllMocks());

  it("explica quando os créditos da IA acabaram", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: "Not enough credits" }), { status: 402 }),
    );

    await expect(streamAi(mensagens, "", vi.fn())).rejects.toThrow("créditos da conta acabaram");
  });

  it("informa uma interrupção da conexão durante a resposta", async () => {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.error(new Error("Conexão interrompida"));
      },
    });
    vi.spyOn(globalThis, "fetch").mockResolvedValue({ ok: true, body } as Response);

    await expect(streamAi(mensagens, "", vi.fn())).rejects.toThrow(
      "A conexão com a IA foi interrompida",
    );
  });

  it("entrega o texto completo quando a resposta termina bem", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("Resposta completa"));
    const atualizar = vi.fn();

    await expect(streamAi(mensagens, "", atualizar)).resolves.toBe("Resposta completa");
    expect(atualizar).toHaveBeenLastCalledWith("Resposta completa");
  });
});
