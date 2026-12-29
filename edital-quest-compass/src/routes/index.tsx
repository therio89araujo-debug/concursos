import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Search, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OpenContests } from "@/components/OpenContests";
import { getRecentes } from "@/lib/storage";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Aprovado — concursos abertos e material de estudo" },
      {
        name: "description",
        content:
          "Encontre concursos com editais abertos, notícias, videoaulas, questões, simulados e cronograma de estudos com IA.",
      },
      { property: "og:title", content: "Aprovado — concursos abertos e material de estudo" },
      {
        property: "og:description",
        content: "Editais abertos, notícias e todo o material para estudar em um só lugar.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const SUGESTOES = ["INSS", "Banco do Brasil", "Polícia Federal", "Receita Federal", "TJ-SP"];

function Index() {
  const [q, setQ] = useState("");
  const [recentes, setRecentes] = useState<string[]>([]);
  const navigate = useNavigate();
  useEffect(() => setRecentes(getRecentes()), []);

  const ir = (nome: string) => {
    const n = nome.trim();
    if (n) navigate({ to: "/concurso/$nome", params: { nome: n } });
  };

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-5 py-8 sm:py-10">
      <div className="flex items-center gap-2 text-primary">
        <BookOpen className="h-5 w-5" />
        <span className="font-serif text-lg font-semibold">Aprovado</span>
      </div>
      <section className="mt-10 sm:mt-14">
        <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground">
          Seu caderno de estudos
        </p>
        <h1 className="mt-3 text-4xl font-semibold leading-tight sm:text-5xl">
          Qual concurso você vai <em className="text-primary">passar</em>?
        </h1>
        <p className="mt-4 text-muted-foreground">
          Encontre um concurso aberto ou pesquise pelo nome para ver notícias e todo o material de
          estudo.
        </p>
        <form
          className="mt-7 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            ir(q);
          }}
        >
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Ex.: INSS, PRF, TRT 2ª Região…"
            className="h-12 bg-card text-base"
            aria-label="Nome do concurso"
            maxLength={120}
          />
          <Button type="submit" size="lg" className="h-12" aria-label="Buscar">
            <Search className="h-4 w-4" />
            <span className="hidden sm:inline">Buscar</span>
          </Button>
        </form>
        <div className="mt-5 flex flex-wrap gap-2">
          {(recentes.length ? recentes : SUGESTOES).map((s) => (
            <Link
              key={s}
              to="/concurso/$nome"
              params={{ nome: s }}
              className="rounded-full border border-border bg-card px-3 py-1 text-sm text-secondary-foreground transition-colors hover:border-primary hover:text-primary"
            >
              {s}
            </Link>
          ))}
        </div>
        {recentes.length > 0 && (
          <p className="mt-2 text-xs text-muted-foreground">Pesquisados recentemente</p>
        )}
      </section>

      <OpenContests />
    </main>
  );
}
