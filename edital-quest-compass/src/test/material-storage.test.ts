import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  carregarMaterialArea,
  salvarEstudadosMaterialArea,
  salvarMaterialArea,
} from "@/lib/material-storage";
import type { MaterialArea, Resultado } from "@/lib/search.functions";

const item = (area: string): Resultado => ({
  url: `https://example.com/${area}/prova`,
  title: `Prova de ${area}`,
  description: "Prova com gabarito",
});

const material = (area: string): MaterialArea => ({
  provas: [item(area)],
  questoes: [],
  videos: [],
  apostilas: [],
});

describe("Material salvo por área", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("mantém os resultados de Saúde e Militar em registros independentes", () => {
    salvarMaterialArea("saude", material("saude"));
    salvarMaterialArea("militar", material("militar"));

    expect(carregarMaterialArea("saude")?.material.provas[0]?.title).toBe("Prova de saude");
    expect(carregarMaterialArea("militar")?.material.provas[0]?.title).toBe("Prova de militar");
    expect(localStorage.getItem("material-area-saude")).not.toBe(
      localStorage.getItem("material-area-militar"),
    );
  });

  it("preserva os itens estudados quando o material da área é atualizado", () => {
    salvarMaterialArea("saude", material("saude"));
    salvarEstudadosMaterialArea("saude", ["https://example.com/saude/prova"]);

    salvarMaterialArea("saude", {
      ...material("saude"),
      videos: [{ url: "https://example.com/saude/aula", title: "Aula nova", description: "" }],
    });

    const salvo = carregarMaterialArea("saude");
    expect(salvo?.estudados).toEqual(["https://example.com/saude/prova"]);
    expect(salvo?.material.videos[0]?.title).toBe("Aula nova");
  });

  it("salva a marcação de estudado sem apagar os resultados da área", () => {
    salvarMaterialArea("educacao", material("educacao"));

    salvarEstudadosMaterialArea("educacao", ["https://example.com/educacao/prova"]);

    const salvo = carregarMaterialArea("educacao");
    expect(salvo?.estudados).toEqual(["https://example.com/educacao/prova"]);
    expect(salvo?.material.provas).toHaveLength(1);
  });

  it("avisa quando o aparelho não consegue guardar o material", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Espaço cheio");
    });

    expect(() => salvarMaterialArea("saude", material("saude"))).toThrow(
      "Não foi possível salvar o material neste aparelho",
    );
  });
});
