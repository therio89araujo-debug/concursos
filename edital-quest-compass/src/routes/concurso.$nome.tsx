import { createFileRoute, Link } from "@tanstack/react-router";
import { lazy, Suspense, useEffect } from "react";
import { ArrowLeft, FileText, PlayCircle, PenLine, ClipboardCheck, Sparkles, Newspaper } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ResultsList } from "@/components/ResultsList";
import { Skeleton } from "@/components/ui/skeleton";
import { addRecente } from "@/lib/storage";

const StudyAI = lazy(async () => {
  const modulo = await import("@/components/StudyAI");
  return { default: modulo.StudyAI };
});

export const Route = createFileRoute("/concurso/$nome")({
  head: ({ params }) => ({
    meta: [
      { title: `${params.nome} — notícias, editais e material | Aprovado` },
      { name: "description", content: `Notícias, editais, videoaulas, exercícios, simulados e cronograma de estudos com IA para o concurso ${params.nome}.` },
      { property: "og:title", content: `${params.nome}: notícias e material de estudo | Aprovado` },
      { property: "og:description", content: `Notícias e todo o material para estudar para ${params.nome} em um só lugar.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ConcursoPage,
});

const ABAS = [
  { id: "editais", label: "Editais", icon: FileText },
  { id: "noticias", label: "Notícias", icon: Newspaper },
  { id: "videos", label: "Aulas", icon: PlayCircle },
  { id: "exercicios", label: "Questões", icon: PenLine },
  { id: "simulados", label: "Simulados", icon: ClipboardCheck },
  { id: "ia", label: "IA", icon: Sparkles },
] as const;

function ConcursoPage() {
  const { nome } = Route.useParams();
  useEffect(() => addRecente(nome), [nome]);

  return (
    <main className="mx-auto max-w-3xl px-4 pb-16 pt-6">
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary">
        <ArrowLeft className="h-4 w-4" /> Concursos abertos
      </Link>
      <p className="mt-6 text-xs uppercase tracking-[0.2em] text-muted-foreground">Concurso</p>
      <h1 className="text-3xl font-semibold break-words sm:text-4xl">{nome}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Acompanhe as novidades e estude com os materiais encontrados na internet.
      </p>

      <Tabs defaultValue="editais" className="mt-6">
        <TabsList className="grid h-auto w-full grid-cols-3 gap-1 bg-secondary p-1 sm:grid-cols-6">
          {ABAS.map(({ id, label, icon: Icon }) => (
            <TabsTrigger key={id} value={id} className="flex items-center justify-center gap-1 py-2 text-xs sm:flex-col sm:gap-0.5">
              <Icon className="h-4 w-4" />
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="editais"><ResultsList concurso={nome} categoria="editais" /></TabsContent>
        <TabsContent value="noticias"><ResultsList concurso={nome} categoria="noticias" /></TabsContent>
        <TabsContent value="videos"><ResultsList concurso={nome} categoria="videos" /></TabsContent>
        <TabsContent value="exercicios"><ResultsList concurso={nome} categoria="exercicios" /></TabsContent>
        <TabsContent value="simulados"><ResultsList concurso={nome} categoria="simulados" /></TabsContent>
        <TabsContent value="ia">
          <Suspense fallback={<Skeleton className="mt-4 h-64 w-full" />}>
            <StudyAI key={nome} concurso={nome} />
          </Suspense>
        </TabsContent>
      </Tabs>
    </main>
  );
}
