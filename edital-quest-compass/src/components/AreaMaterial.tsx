import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BookmarkCheck, Check, ExternalLink, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AREAS,
  buscarMaterialArea,
  type AreaConcurso,
  type GrupoMaterial,
} from "@/lib/search.functions";
import {
  carregarMaterialArea,
  salvarEstudadosMaterialArea,
  salvarMaterialArea,
  type MaterialAreaSalvo,
} from "@/lib/material-storage";

const GRUPOS: { id: GrupoMaterial; rotulo: string }[] = [
  { id: "provas", rotulo: "Provas anteriores" },
  { id: "questoes", rotulo: "Questões resolvidas" },
  { id: "videos", rotulo: "Videoaulas" },
  { id: "apostilas", rotulo: "Apostilas e conteúdo" },
];

export function AreaMaterial({ area }: { area: AreaConcurso }) {
  const [salvo, setSalvo] = useState<MaterialAreaSalvo | null>(null);
  const [grupo, setGrupo] = useState<GrupoMaterial>("provas");
  const [erroSalvamento, setErroSalvamento] = useState("");
  const buscar = useServerFn(buscarMaterialArea);
  const mut = useMutation({
    mutationFn: (areaBuscada: AreaConcurso) => buscar({ data: { area: areaBuscada } }),
    onSuccess: (material, areaBuscada) => {
      try {
        const novo = salvarMaterialArea(areaBuscada, material);
        if (areaBuscada === area) {
          setSalvo(novo);
          setErroSalvamento("");
        }
      } catch (erro) {
        if (areaBuscada === area) setErroSalvamento((erro as Error).message);
      }
    },
  });

  useEffect(() => {
    const existente = carregarMaterialArea(area);
    setSalvo(existente);
    setGrupo("provas");
    setErroSalvamento("");
    if (!existente) mut.mutate(area);
    // A busca é feita só quando a área muda e ainda não tem material salvo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [area]);

  const alternar = (url: string) => {
    if (!salvo) return;
    const estudados = salvo.estudados.includes(url)
      ? salvo.estudados.filter((u) => u !== url)
      : [...salvo.estudados, url];
    try {
      const novo = salvarEstudadosMaterialArea(area, estudados);
      if (novo) {
        setSalvo(novo);
        setErroSalvamento("");
      }
    } catch (erro) {
      setErroSalvamento((erro as Error).message);
    }
  };

  const todos = salvo ? GRUPOS.flatMap((g) => salvo.material[g.id]) : [];
  const feitos = todos.filter((r) => salvo?.estudados.includes(r.url)).length;
  const itens = salvo?.material[grupo] ?? [];

  return (
    <section className="paper mt-5 p-4 sm:p-5" aria-labelledby="material-area-titulo">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            <BookmarkCheck className="h-3.5 w-3.5" /> Salvo para você
          </p>
          <h3 id="material-area-titulo" className="mt-1 text-xl font-semibold">
            Estude antes do edital: {AREAS[area].rotulo}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Material dos últimos concursos da área, guardado neste aparelho.
            {salvo && ` ${feitos} de ${todos.length} estudados.`}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => mut.mutate(area)}
          disabled={mut.isPending}
        >
          <RotateCw className={`h-4 w-4 ${mut.isPending ? "animate-spin" : ""}`} /> Atualizar
        </Button>
      </div>

      {salvo && todos.length > 0 && (
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full bg-primary"
            style={{ width: `${(feitos / todos.length) * 100}%` }}
          />
        </div>
      )}

      {(mut.error || erroSalvamento) && (
        <p className="mt-3 text-sm text-destructive">
          {erroSalvamento || (mut.error as Error).message}
        </p>
      )}

      {mut.isPending && !salvo && (
        <div className="mt-4 space-y-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
          <p className="text-center text-sm text-muted-foreground">
            Juntando provas, questões e aulas…
          </p>
        </div>
      )}

      {salvo && (
        <>
          <div className="mt-4 flex flex-wrap gap-2" role="tablist">
            {GRUPOS.map((g) => (
              <button
                key={g.id}
                role="tab"
                aria-selected={grupo === g.id}
                onClick={() => setGrupo(g.id)}
                className={`rounded-full border px-3 py-1 text-sm ${grupo === g.id ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary"}`}
              >
                {g.rotulo} ({salvo.material[g.id].length})
              </button>
            ))}
          </div>
          <ul className="mt-3 divide-y divide-border">
            {itens.length === 0 && (
              <li className="py-3 text-sm text-muted-foreground">Nada encontrado aqui.</li>
            )}
            {itens.map((r) => {
              const feito = salvo.estudados.includes(r.url);
              return (
                <li key={r.url} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-3">
                  <button
                    onClick={() => alternar(r.url)}
                    aria-label={feito ? "Marcar como não estudado" : "Marcar como estudado"}
                    className={`mt-0.5 flex h-5 w-5 items-center justify-center rounded border ${feito ? "border-primary bg-primary text-primary-foreground" : "border-input"}`}
                  >
                    {feito && <Check className="h-3.5 w-3.5" />}
                  </button>
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group min-w-0"
                  >
                    <span
                      className={`flex items-center gap-1 text-sm font-medium group-hover:text-primary ${feito ? "text-muted-foreground line-through" : ""}`}
                    >
                      <span className="truncate">{r.title}</span>{" "}
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </span>
                    {r.description && (
                      <span className="line-clamp-2 text-xs text-muted-foreground">
                        {r.description}
                      </span>
                    )}
                  </a>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">
            Salvo em {new Date(salvo.salvoEm).toLocaleDateString("pt-BR")}.
          </p>
        </>
      )}
    </section>
  );
}
