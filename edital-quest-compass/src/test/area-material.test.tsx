import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AreaMaterial } from "@/components/AreaMaterial";
import { carregarMaterialArea } from "@/lib/material-storage";
import type { AreaConcurso, MaterialArea } from "@/lib/search.functions";

const { buscarMock } = vi.hoisted(() => ({ buscarMock: vi.fn() }));

vi.mock("@tanstack/react-start", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-start")>();
  return { ...actual, useServerFn: () => buscarMock };
});

const material = (area: string): MaterialArea => ({
  provas: [{ url: `https://example.com/${area}`, title: area, description: "" }],
  questoes: [],
  videos: [],
  apostilas: [],
});

function desenhar(area: AreaConcurso) {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <AreaMaterial key={area} area={area} />
    </QueryClientProvider>,
  );
}

describe("Material da área na tela", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    buscarMock.mockReset();
  });

  it("salva cada área separadamente e reutiliza o material ao voltar para ela", async () => {
    buscarMock.mockImplementation(async ({ data }: { data: { area: AreaConcurso } }) =>
      material(data.area),
    );

    const saude = desenhar("saude");
    await waitFor(() =>
      expect(carregarMaterialArea("saude")?.material.provas[0]?.title).toBe("saude"),
    );
    saude.unmount();

    const militar = desenhar("militar");
    await waitFor(() =>
      expect(carregarMaterialArea("militar")?.material.provas[0]?.title).toBe("militar"),
    );
    militar.unmount();

    const saudeNovamente = desenhar("saude");
    await waitFor(() =>
      expect(carregarMaterialArea("saude")?.material.provas[0]?.title).toBe("saude"),
    );
    saudeNovamente.unmount();

    expect(buscarMock).toHaveBeenCalledTimes(2);
    expect(buscarMock).toHaveBeenNthCalledWith(1, { data: { area: "saude" } });
    expect(buscarMock).toHaveBeenNthCalledWith(2, { data: { area: "militar" } });
    expect(carregarMaterialArea("saude")?.material.provas[0]?.title).toBe("saude");
    expect(carregarMaterialArea("militar")?.material.provas[0]?.title).toBe("militar");
  });

  it("mostra um aviso quando o material não pode ser salvo no aparelho", async () => {
    buscarMock.mockResolvedValue(material("saude"));
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Espaço cheio");
    });
    const tela = desenhar("saude");

    await waitFor(() => {
      expect(
        tela.getByText(/Não foi possível salvar o material neste aparelho/),
      ).toBeInTheDocument();
    });
    tela.unmount();
  });
});
