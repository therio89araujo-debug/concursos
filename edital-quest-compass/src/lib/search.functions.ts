import { createServerFn } from "@tanstack/react-start";

export type Categoria = "editais" | "videos" | "exercicios" | "simulados" | "noticias";
export type Resultado = { url: string; title: string; description: string };
export type ConcursoAberto = {
  nome: string;
  resumo: string;
  url: string;
  fonte: string;
  local: string;
  inscricoes: string;
  vagas: string;
};

export const AREAS = {
  todas: { rotulo: "Todas as áreas", termo: "" },
  saude: { rotulo: "Saúde", termo: "saúde enfermagem medicina" },
  militar: { rotulo: "Militar", termo: "militar forças armadas exército marinha aeronáutica" },
  policial: { rotulo: "Policial", termo: "policial polícia guarda municipal segurança pública" },
  educacao: { rotulo: "Educação", termo: "educação professor pedagogia" },
  administrativa: { rotulo: "Administrativa", termo: "administrativa administrativo escritório" },
  fiscal: { rotulo: "Fiscal", termo: "fiscal tributária receita" },
  juridica: { rotulo: "Jurídica", termo: "jurídica direito tribunal" },
  bancaria: { rotulo: "Bancária", termo: "bancária banco" },
  tecnologia: { rotulo: "Tecnologia", termo: "tecnologia TI informática" },
} as const;
export type AreaConcurso = keyof typeof AREAS;

const QUERIES: Record<Categoria, (c: string) => { query: string; tbs?: string }> = {
  editais: (c) => ({ query: `edital concurso ${c} publicado inscrições`, tbs: "qdr:y" }),
  videos: (c) => ({ query: `videoaula concurso ${c} site:youtube.com` }),
  exercicios: (c) => ({ query: `questões de concurso ${c} exercícios com gabarito` }),
  simulados: (c) => ({ query: `simulado online grátis concurso ${c}` }),
  noticias: (c) => ({
    query: `concurso ${c} notícias edital inscrições banca prova`,
    tbs: "qdr:y",
  }),
};

export function consultaDeBusca(categoria: Categoria, concurso: string) {
  return QUERIES[categoria](concurso);
}

export function consultaConcursosAbertos(uf: string, area: AreaConcurso = "todas") {
  const termoArea = AREAS[area].termo;
  return {
    query: `concurso "inscrições abertas" edital vagas${termoArea ? ` ${termoArea}` : ""}${uf === "BR" ? "" : ` ${uf}`}`,
    tbs: "qdr:m",
  };
}

export function nomeDoConcurso(titulo: string) {
  const semSite = titulo.split(/\s+[|–—]\s+/)[0]?.trim() || titulo;
  const principal = semSite.split(/\s+:\s+/)[0]?.trim() || semSite;
  return principal.slice(0, 100);
}

const TEMPO_LIMITE_BUSCA_MS = 25_000;

async function pesquisarWeb(query: string, limit: number, tbs?: string): Promise<Resultado[]> {
  const lovable = process.env["LOVABLE_API_KEY"];
  const fc = process.env["FIRECRAWL_API_KEY"];
  if (!lovable || !fc) throw new Error("Busca não configurada.");

  let res: Response;
  try {
    res = await fetch("https://connector-gateway.lovable.dev/firecrawl/v2/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${lovable}`,
        "X-Connection-Api-Key": fc,
      },
      body: JSON.stringify({
        query,
        limit,
        country: "BR",
        lang: "pt",
        ...(tbs ? { tbs } : {}),
      }),
      signal: AbortSignal.timeout(TEMPO_LIMITE_BUSCA_MS),
    });
  } catch (erro) {
    const nome = erro instanceof Error ? erro.name : "";
    if (nome === "TimeoutError" || nome === "AbortError") {
      throw new Error("A busca demorou mais que o esperado. Tente novamente.");
    }
    throw new Error("Não foi possível conectar à busca. Tente novamente em instantes.");
  }
  if (!res.ok) {
    const t = await res.text();
    if (res.status === 402)
      throw new Error(
        "A busca está pausada: os créditos da conta acabaram. Adicione créditos e tente de novo.",
      );
    if (res.status === 403 && t.includes("Credit limit reached")) {
      throw new Error(
        "A busca está pausada pelo limite de créditos da conta. Ajuste o limite e tente de novo.",
      );
    }
    if (res.status === 429)
      throw new Error("Muitas buscas ao mesmo tempo. Aguarde um instante e tente de novo.");
    console.error(`Firecrawl [${res.status}]: ${t}`);
    throw new Error(`Falha na busca (${res.status}). Tente novamente em instantes.`);
  }
  let json: { data?: { web?: Resultado[] } };
  try {
    json = (await res.json()) as { data?: { web?: Resultado[] } };
  } catch {
    throw new Error("A busca retornou uma resposta inválida. Tente novamente.");
  }
  const vistos = new Set<string>();
  return (json.data?.web ?? []).flatMap((r) => {
    if (typeof r.url !== "string" || vistos.has(r.url)) return [];
    try {
      const url = new URL(r.url);
      if (url.protocol !== "https:" && url.protocol !== "http:") return [];
    } catch {
      return [];
    }
    vistos.add(r.url);
    return [
      {
        url: r.url,
        title: r.title || r.url,
        description: r.description || "",
      },
    ];
  });
}

type ItemExtraido = {
  nome?: unknown;
  resumo?: unknown;
  local?: unknown;
  inscricoes?: unknown;
  vagas?: unknown;
};

function texto(valor: unknown, limite: number) {
  return typeof valor === "string" ? valor.trim().slice(0, limite) : "";
}

async function extrairConcursos(
  fonte: Resultado,
  uf: string,
  area: AreaConcurso,
): Promise<ConcursoAberto[]> {
  const lovable = process.env["LOVABLE_API_KEY"];
  const fc = process.env["FIRECRAWL_API_KEY"];
  if (!lovable || !fc) throw new Error("Busca não configurada.");
  const areaEscolhida = AREAS[area].rotulo;

  const res = await fetch("https://connector-gateway.lovable.dev/firecrawl/v2/scrape", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${lovable}`,
      "X-Connection-Api-Key": fc,
    },
    body: JSON.stringify({
      url: fonte.url,
      onlyMainContent: true,
      formats: [
        {
          type: "json",
          prompt: `Extraia somente concursos públicos específicos que este texto afirma estarem com inscrições abertas agora${uf === "BR" ? "" : ` para o estado ${uf}`}${area === "todas" ? "" : ` na área ${areaEscolhida}`}. Não inclua concursos apenas autorizados, previstos ou com inscrições encerradas. Não inclua listas genéricas como se fossem um concurso. Use português. Se um dado não estiver no texto, deixe texto vazio. No resumo, cite órgão e cargo ou área quando disponíveis.`,
          schema: {
            type: "object",
            properties: {
              concursos: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    nome: { type: "string" },
                    resumo: { type: "string" },
                    local: { type: "string" },
                    inscricoes: { type: "string" },
                    vagas: { type: "string" },
                  },
                },
              },
            },
          },
        },
      ],
    }),
    signal: AbortSignal.timeout(TEMPO_LIMITE_BUSCA_MS),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Extração [${res.status}]: ${t}`);
  }
  const json = (await res.json()) as { data?: { json?: { concursos?: ItemExtraido[] } } };
  let host = "";
  try {
    host = new URL(fonte.url).hostname.replace(/^www\./, "");
  } catch {
    /* mantém vazio */
  }
  return (json.data?.json?.concursos ?? []).flatMap((item) => {
    const nome = texto(item.nome, 100);
    if (!nome) return [];
    return [
      {
        nome,
        resumo: texto(item.resumo, 280),
        url: fonte.url,
        fonte: host,
        local: texto(item.local, 60),
        inscricoes: texto(item.inscricoes, 80),
        vagas: texto(item.vagas, 50),
      },
    ];
  });
}

function fallbackConcursos(resultados: Resultado[]): ConcursoAberto[] {
  return resultados.flatMap((resultado) => {
    const nome = nomeDoConcurso(resultado.title);
    if (
      /^(concursos?|editais)\s+(abertos|públicos|com|2026)/i.test(nome) ||
      /^\d+\s+concursos?/i.test(nome)
    )
      return [];
    let host = "";
    try {
      host = new URL(resultado.url).hostname.replace(/^www\./, "");
    } catch {
      /* mantém vazio */
    }
    return [
      {
        nome,
        resumo: resultado.description.replace(/[#*]/g, "").slice(0, 280),
        url: resultado.url,
        fonte: host,
        local: "",
        inscricoes: "",
        vagas: "",
      },
    ];
  });
}

export const buscarConteudo = createServerFn({ method: "POST" })
  .inputValidator((input: { concurso: string; categoria: Categoria }) => {
    const concurso = String(input.concurso ?? "")
      .trim()
      .slice(0, 120);
    if (!concurso) throw new Error("Informe o concurso.");
    if (!(input.categoria in QUERIES)) throw new Error("Categoria inválida.");
    return { concurso, categoria: input.categoria };
  })
  .handler(async ({ data }): Promise<Resultado[]> => {
    const q = consultaDeBusca(data.categoria, data.concurso);
    return pesquisarWeb(q.query, data.categoria === "noticias" ? 12 : 10, q.tbs);
  });

export const buscarConcursosAbertos = createServerFn({ method: "POST" })
  .inputValidator((input: { uf?: string; area?: string }) => {
    const uf = String(input?.uf ?? "BR").toUpperCase();
    const area = String(input?.area ?? "todas");
    if (
      !/^(BR|AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)$/.test(
        uf,
      )
    ) {
      throw new Error("Estado inválido.");
    }
    if (!(area in AREAS)) throw new Error("Área inválida.");
    return { uf, area: area as AreaConcurso };
  })
  .handler(async ({ data }): Promise<ConcursoAberto[]> => {
    const q = consultaConcursosAbertos(data.uf, data.area);
    const fontes = await pesquisarWeb(q.query, 6, q.tbs);
    const extraidas = await Promise.all(
      fontes.slice(0, 3).map(async (fonte) => {
        try {
          return await extrairConcursos(fonte, data.uf, data.area);
        } catch (erro) {
          console.error(`Falha ao extrair concursos de ${fonte.url}:`, erro);
          return [];
        }
      }),
    );
    const encontrados = extraidas.flat();
    const lista = encontrados.length ? encontrados : fallbackConcursos(fontes);
    const vistos = new Set<string>();
    return lista
      .filter((item) => {
        const chave = item.nome.toLocaleLowerCase("pt-BR");
        if (vistos.has(chave)) return false;
        vistos.add(chave);
        return true;
      })
      .slice(0, 12);
  });

export type GrupoMaterial = "provas" | "questoes" | "videos" | "apostilas";
export type MaterialArea = Record<GrupoMaterial, Resultado[]>;

export function consultasMaterialArea(area: AreaConcurso): Record<GrupoMaterial, string> {
  const t = AREAS[area].termo;
  return {
    provas: `provas anteriores concurso ${t} com gabarito pdf`,
    questoes: `questões resolvidas últimos concursos ${t}`,
    videos: `videoaula concurso ${t} conteúdo cobrado site:youtube.com`,
    apostilas: `apostila grátis conteúdo programático concursos ${t}`,
  };
}

export async function pesquisarMaterialArea(area: AreaConcurso): Promise<MaterialArea> {
  const q = consultasMaterialArea(area);
  const [provas, questoes, videos, apostilas] = await Promise.all([
    pesquisarWeb(q.provas, 8),
    pesquisarWeb(q.questoes, 8),
    pesquisarWeb(q.videos, 8),
    pesquisarWeb(q.apostilas, 8),
  ]);
  return { provas, questoes, videos, apostilas };
}

export const buscarMaterialArea = createServerFn({ method: "POST" })
  .inputValidator((input: { area: string }) => {
    const area = String(input?.area ?? "");
    if (!(area in AREAS) || area === "todas") throw new Error("Escolha uma área.");
    return { area: area as AreaConcurso };
  })
  .handler(async ({ data }): Promise<MaterialArea> => pesquisarMaterialArea(data.area));
