import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { ArrowRight, CalendarDays, ExternalLink, MapPin, RotateCw, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AreaMaterial } from "@/components/AreaMaterial";
import { AREAS, buscarConcursosAbertos, type AreaConcurso } from "@/lib/search.functions";

const UFS = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG",
  "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
];

export function OpenContests() {
  const [uf, setUf] = useState("BR");
  const [area, setArea] = useState<AreaConcurso>("todas");
  const buscar = useServerFn(buscarConcursosAbertos);
  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["concursos-abertos", uf, area],
    queryFn: () => buscar({ data: { uf, area } }),
    staleTime: 1000 * 60 * 20,
    gcTime: 1000 * 60 * 60,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });

  return (
    <section className="mt-12" aria-labelledby="concursos-abertos-titulo">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            <MapPin className="h-3.5 w-3.5" /> Oportunidades recentes
          </p>
          <h2 id="concursos-abertos-titulo" className="mt-2 text-2xl font-semibold sm:text-3xl">
            Concursos com editais abertos
          </h2>
        </div>
        <Button variant="ghost" size="sm" onClick={() => refetch()} disabled={isFetching} aria-label="Atualizar concursos">
          <RotateCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
        </Button>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        Fontes públicas com novidades sobre inscrições. Confirme datas e requisitos no edital oficial.
      </p>

      <div className="paper mt-5 grid grid-cols-1 gap-3 p-4 min-[380px]:grid-cols-2">
        <div>
          <label htmlFor="area" className="mb-1.5 block text-sm font-medium">Qual área você quer?</label>
          <select
            id="area"
            value={area}
            onChange={(e) => setArea(e.target.value as AreaConcurso)}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
          >
            {Object.entries(AREAS).map(([valor, info]) => (
              <option key={valor} value={valor}>{info.rotulo}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="uf" className="mb-1.5 block text-sm font-medium">Em qual local?</label>
          <select
            id="uf"
            value={uf}
            onChange={(e) => setUf(e.target.value)}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="BR">Todo o Brasil</option>
            {UFS.map((estado) => <option key={estado} value={estado}>{estado}</option>)}
          </select>
        </div>
      </div>

      {area !== "todas" && <AreaMaterial key={area} area={area} />}

      {isLoading && (
        <div className="mt-5 space-y-3">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-36 w-full" />)}
          <p className="text-center text-sm text-muted-foreground">Procurando editais abertos…</p>
        </div>
      )}

      {error && (
        <div className="paper mt-5 p-5 text-center">
          <p className="text-sm text-destructive">{(error as Error).message}</p>
          <Button variant="outline" className="mt-3" onClick={() => refetch()}>Tentar de novo</Button>
        </div>
      )}

      {!isLoading && !error && data?.length === 0 && (
        <p className="paper mt-5 p-5 text-center text-sm text-muted-foreground">
          Nenhum resultado recente para esta área e local. Tente outra combinação.
        </p>
      )}

      <div className="mt-5 space-y-3">
        {data?.map((resultado) => (
          <article key={`${resultado.nome}-${resultado.url}`} className="paper p-4 transition-colors hover:border-primary sm:p-5">
            <Link to="/concurso/$nome" params={{ nome: resultado.nome }} className="group block">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-xl font-semibold leading-snug group-hover:text-primary">{resultado.nome}</h3>
                <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" />
              </div>
              {resultado.resumo && (
                <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{resultado.resumo}</p>
              )}
              {(resultado.local || resultado.inscricoes || resultado.vagas) && (
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-secondary-foreground">
                  {resultado.local && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{resultado.local}</span>}
                  {resultado.vagas && <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" />{resultado.vagas}</span>}
                  {resultado.inscricoes && <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />{resultado.inscricoes}</span>}
                </div>
              )}
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary">
                Ver material de estudo <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
            <a
              href={resultado.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1 border-t border-border pt-3 text-xs text-muted-foreground hover:text-primary"
            >
              Fonte: {resultado.fonte || "abrir publicação"} <ExternalLink className="h-3 w-3" />
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}
