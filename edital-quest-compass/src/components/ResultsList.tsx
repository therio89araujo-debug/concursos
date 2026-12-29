import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { buscarConteudo, type Categoria } from "@/lib/search.functions";

function youtubeId(url: string) {
  const m = url.match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/);
  return m?.[1];
}

export function ResultsList({ concurso, categoria }: { concurso: string; categoria: Categoria }) {
  const buscar = useServerFn(buscarConteudo);
  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["busca", concurso.toLowerCase(), categoria],
    queryFn: () => buscar({ data: { concurso, categoria } }),
    staleTime: 1000 * 60 * 30,
    gcTime: 1000 * 60 * 60,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });

  if (isLoading)
    return (
      <div className="mt-4 space-y-3">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24 w-full" />)}
        <p className="text-center text-sm text-muted-foreground">Buscando na internet…</p>
      </div>
    );

  if (error)
    return (
      <div className="paper mt-4 p-6 text-center">
        <p className="text-sm text-destructive">{(error as Error).message}</p>
        <Button variant="outline" className="mt-3" onClick={() => refetch()}>Tentar de novo</Button>
      </div>
    );

  if (!data?.length)
    return <p className="mt-6 text-center text-muted-foreground">Nada encontrado. Tente outro nome para o concurso.</p>;

  return (
    <div className="mt-4 space-y-3">
      <div className="flex justify-end">
        <Button variant="ghost" size="sm" onClick={() => refetch()} disabled={isFetching}>
          <RotateCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} /> Atualizar
        </Button>
      </div>
      {data.map((r) => {
        const yt = categoria === "videos" ? youtubeId(r.url) : undefined;
        let host = "";
        try { host = new URL(r.url).hostname.replace(/^www\./, ""); } catch { /* ignore */ }
        return (
          <a key={r.url} href={r.url} target="_blank" rel="noopener noreferrer"
             className="paper flex gap-3 p-4 transition-colors hover:border-primary">
            {yt && (
              <img src={`https://i.ytimg.com/vi/${yt}/mqdefault.jpg`} alt="" loading="lazy"
                   className="h-16 w-28 shrink-0 rounded object-cover" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">{host}</p>
              <h3 className="line-clamp-2 font-sans text-base font-semibold text-foreground">{r.title}</h3>
              {r.description && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{r.description}</p>}
            </div>
            <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" />
          </a>
        );
      })}
    </div>
  );
}
