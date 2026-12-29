import type { AreaConcurso, MaterialArea, Resultado } from "@/lib/search.functions";
import { load, save } from "@/lib/storage";

export type MaterialAreaSalvo = {
  material: MaterialArea;
  salvoEm: string;
  estudados: string[];
};

const chaveMaterialArea = (area: AreaConcurso) => `material-area-${area}`;

function resultadoValido(item: unknown): item is Resultado {
  if (!item || typeof item !== "object") return false;
  const resultado = item as Partial<Resultado>;
  return (
    typeof resultado.url === "string" &&
    typeof resultado.title === "string" &&
    typeof resultado.description === "string"
  );
}

function resultadosValidos(valor: unknown): Resultado[] {
  return Array.isArray(valor) ? valor.filter(resultadoValido) : [];
}

export function carregarMaterialArea(area: AreaConcurso): MaterialAreaSalvo | null {
  const salvo = load<unknown>(chaveMaterialArea(area), null);
  if (!salvo || typeof salvo !== "object") return null;
  const parcial = salvo as Partial<MaterialAreaSalvo>;
  if (!parcial.material || typeof parcial.material !== "object") return null;

  return {
    material: {
      provas: resultadosValidos(parcial.material.provas),
      questoes: resultadosValidos(parcial.material.questoes),
      videos: resultadosValidos(parcial.material.videos),
      apostilas: resultadosValidos(parcial.material.apostilas),
    },
    salvoEm:
      typeof parcial.salvoEm === "string" && !Number.isNaN(Date.parse(parcial.salvoEm))
        ? parcial.salvoEm
        : new Date().toISOString(),
    estudados: Array.isArray(parcial.estudados)
      ? parcial.estudados.filter((item): item is string => typeof item === "string")
      : [],
  };
}

export function salvarMaterialArea(area: AreaConcurso, material: MaterialArea): MaterialAreaSalvo {
  const anterior = carregarMaterialArea(area);
  const novo: MaterialAreaSalvo = {
    material,
    salvoEm: new Date().toISOString(),
    estudados: anterior?.estudados ?? [],
  };
  if (!save(chaveMaterialArea(area), novo)) {
    throw new Error(
      "Não foi possível salvar o material neste aparelho. Libere espaço e tente novamente.",
    );
  }
  return novo;
}

export function salvarEstudadosMaterialArea(
  area: AreaConcurso,
  estudados: string[],
): MaterialAreaSalvo | null {
  const salvo = carregarMaterialArea(area);
  if (!salvo) return null;
  const novo = { ...salvo, estudados };
  if (!save(chaveMaterialArea(area), novo)) {
    throw new Error(
      "Não foi possível salvar o material neste aparelho. Libere espaço e tente novamente.",
    );
  }
  return novo;
}
