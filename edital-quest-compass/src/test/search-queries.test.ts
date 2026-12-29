import { describe, expect, it } from "vitest";
import { consultaConcursosAbertos, consultaDeBusca } from "@/lib/search.functions";

describe("Buscas de concursos", () => {
  it("busca editais com inscrições abertas em todo o Brasil", () => {
    const consulta = consultaConcursosAbertos("BR");

    expect(consulta.query).toContain('"inscrições abertas"');
    expect(consulta.query).toContain("edital");
  });

  it("aplica o estado escolhido à busca de editais abertos", () => {
    expect(consultaConcursosAbertos("SP").query).toContain(" SP");
  });

  it("aplica a área de saúde à busca de editais abertos", () => {
    expect(consultaConcursosAbertos("BR", "saude").query).toContain("saúde");
  });

  it("aplica a área militar à busca de editais abertos", () => {
    expect(consultaConcursosAbertos("BR", "militar").query).toContain("forças armadas");
  });

  it("inclui notícias e novidades do concurso pesquisado", () => {
    const consulta = consultaDeBusca("noticias", "INSS");

    expect(consulta.query).toContain("INSS");
    expect(consulta.query).toContain("notícias");
  });
});
