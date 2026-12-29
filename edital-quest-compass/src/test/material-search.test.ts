import { afterEach, describe, expect, it, vi } from "vitest";
import { pesquisarMaterialArea } from "@/lib/search.functions";

type RespostaBusca = {
  data: {
    web: { url: string; title: string; description: string }[];
  };
};

describe("Busca de material por área", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("faz as quatro buscas da área e organiza todos os resultados", async () => {
    vi.stubEnv("LOVABLE_API_KEY", "chave-de-teste");
    vi.stubEnv("FIRECRAWL_API_KEY", "conexao-de-teste");
    const consultas: string[] = [];
    vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      const corpo = JSON.parse(String(init?.body)) as { query: string };
      consultas.push(corpo.query);
      const resposta: RespostaBusca = {
        data: {
          web: [{
            url: `https://example.com/material-${consultas.length}`,
            title: `Material ${consultas.length}`,
            description: "Resultado de teste",
          }],
        },
      };
      return { ok: true, json: async () => resposta } as Response;
    });

    const material = await pesquisarMaterialArea("saude");

    expect(consultas).toHaveLength(4);
    expect(consultas.every((consulta) => consulta.includes("saúde"))).toBe(true);
    expect(material.provas[0]?.title).toBe("Material 1");
    expect(material.questoes[0]?.title).toBe("Material 2");
    expect(material.videos[0]?.title).toBe("Material 3");
    expect(material.apostilas[0]?.title).toBe("Material 4");
  });

  it("informa a falta de créditos sem descartar uma mensagem genérica de falha", async () => {
    vi.stubEnv("LOVABLE_API_KEY", "chave-de-teste");
    vi.stubEnv("FIRECRAWL_API_KEY", "conexao-de-teste");
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: false,
      status: 402,
      text: async () => "Not enough credits",
    } as Response);

    await expect(pesquisarMaterialArea("militar")).rejects.toThrow("créditos da conta acabaram");
  });
});
