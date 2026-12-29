import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { CalendarDays, Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { load, save } from "@/lib/storage";
import { streamAi, type Msg } from "@/lib/stream-ai";

function mensagensValidas(valor: unknown): Msg[] {
  if (!Array.isArray(valor)) return [];
  return valor.filter(
    (item): item is Msg =>
      Boolean(item) &&
      typeof item === "object" &&
      (item.role === "user" || item.role === "assistant") &&
      typeof item.content === "string",
  );
}

export function StudyAI({ concurso }: { concurso: string }) {
  const key = concurso.toLowerCase();
  const [horas, setHoras] = useState("3");
  const [data, setData] = useState("");
  const [obs, setObs] = useState("");
  const [plano, setPlano] = useState("");
  const [gerando, setGerando] = useState(false);
  const [erroPlano, setErroPlano] = useState("");
  const [avisoSalvamento, setAvisoSalvamento] = useState("");

  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erroChat, setErroChat] = useState("");
  const fimRef = useRef<HTMLDivElement>(null);
  const cancelarPlanoRef = useRef<AbortController | null>(null);
  const cancelarChatRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const planoSalvo = load<unknown>(`plano:${key}`, "");
    const chatSalvo = load<unknown>(`chat:${key}`, []);
    setPlano(typeof planoSalvo === "string" ? planoSalvo : "");
    setMsgs(
      mensagensValidas(chatSalvo)
        .slice(-30)
        .map((msg) => ({ ...msg, content: msg.content.slice(0, 6000) })),
    );
  }, [key]);

  useEffect(() => {
    return () => {
      cancelarPlanoRef.current?.abort();
      cancelarChatRef.current?.abort();
    };
  }, []);

  const gerarPlano = async () => {
    const numeroHoras = Number(horas);
    if (!Number.isFinite(numeroHoras) || numeroHoras < 1 || numeroHoras > 14) {
      setErroPlano("Escolha entre 1 e 14 horas de estudo por dia.");
      return;
    }

    const planoAnterior = plano;
    const controller = new AbortController();
    cancelarPlanoRef.current?.abort();
    cancelarPlanoRef.current = controller;
    setGerando(true);
    setErroPlano("");
    setPlano("");
    const hoje = new Date().toLocaleDateString("pt-BR");
    const pedido = `Crie um cronograma de estudos para o concurso "${concurso}".
Hoje é ${hoje}. Disponho de ${numeroHoras} horas por dia.${data ? ` A prova será em ${new Date(data + "T12:00").toLocaleDateString("pt-BR")}.` : " A data da prova ainda não foi definida."}
${obs ? `Observações: ${obs}` : ""}
Inclua: disciplinas típicas do edital desse concurso com peso estimado, uma tabela semanal (segunda a domingo) com matérias e tempo, estratégia de revisão e questões, e metas por fase até a prova. Seja objetivo.`;
    try {
      const full = await streamAi(
        [{ role: "user", content: pedido }],
        "Você é um mentor experiente em concursos públicos no Brasil. Responda em português, em markdown, com títulos curtos e tabelas.",
        setPlano,
        controller.signal,
      );
      if (!save(`plano:${key}`, full)) {
        setAvisoSalvamento(
          "O cronograma foi criado, mas não pôde ser salvo. Libere espaço neste aparelho.",
        );
      } else {
        setAvisoSalvamento("");
      }
    } catch (e) {
      if (!controller.signal.aborted) {
        setPlano(planoAnterior);
        setErroPlano((e as Error).message);
      }
    } finally {
      if (cancelarPlanoRef.current === controller) {
        setGerando(false);
        cancelarPlanoRef.current = null;
      }
    }
  };

  const enviar = async () => {
    const texto = input.trim();
    if (!texto || enviando) return;
    const nova: Msg[] = [...msgs, { role: "user", content: texto }];
    const controller = new AbortController();
    cancelarChatRef.current?.abort();
    cancelarChatRef.current = controller;
    setMsgs(nova);
    setInput("");
    setEnviando(true);
    setErroChat("");
    if (!save(`chat:${key}`, nova)) {
      setAvisoSalvamento(
        "Sua pergunta aparece aqui, mas não pôde ser salva. Libere espaço neste aparelho.",
      );
    } else {
      setAvisoSalvamento("");
    }
    try {
      const full = await streamAi(
        nova,
        `Você é um tutor para o concurso "${concurso}". Explique conteúdos, crie questões no estilo da banca quando pedido (com gabarito comentado), e tire dúvidas. Português, markdown, didático e conciso.${plano ? `\nCronograma atual do aluno (resumo):\n${plano.slice(0, 1200)}` : ""}`,
        (t) => setMsgs([...nova, { role: "assistant", content: t }]),
        controller.signal,
      );
      const fin: Msg[] = [...nova, { role: "assistant", content: full }];
      setMsgs(fin);
      if (!save(`chat:${key}`, fin)) {
        setAvisoSalvamento(
          "A conversa aparece aqui, mas não pôde ser salva. Libere espaço neste aparelho.",
        );
      } else {
        setAvisoSalvamento("");
      }
    } catch (e) {
      if (!controller.signal.aborted) {
        setMsgs(nova);
        setErroChat((e as Error).message);
      }
    } finally {
      if (cancelarChatRef.current === controller) {
        setEnviando(false);
        cancelarChatRef.current = null;
      }
    }
  };

  useEffect(() => {
    const frame = requestAnimationFrame(() => fimRef.current?.scrollIntoView({ block: "nearest" }));
    return () => cancelAnimationFrame(frame);
  }, [msgs]);

  return (
    <div className="mt-4 space-y-6">
      <section className="paper p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-5 w-5 text-primary" />
          <h2 className="text-xl font-semibold">Cronograma de estudos</h2>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <Label htmlFor="horas">Horas por dia</Label>
            <Input
              id="horas"
              type="number"
              min={1}
              max={14}
              value={horas}
              onChange={(e) => setHoras(e.target.value)}
              className="w-full min-w-0"
            />
          </div>
          <div className="min-w-0">
            <Label htmlFor="data">Data da prova</Label>
            <Input
              id="data"
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
              className="w-full min-w-0"
            />
          </div>
        </div>
        <div className="mt-3">
          <Label htmlFor="obs">Observações (opcional)</Label>
          <Input
            id="obs"
            value={obs}
            onChange={(e) => setObs(e.target.value)}
            maxLength={500}
            placeholder="Ex.: tenho dificuldade em matemática"
          />
        </div>
        <Button className="mt-4 w-full" onClick={gerarPlano} disabled={gerando}>
          {gerando
            ? "Montando cronograma…"
            : plano
              ? "Refazer cronograma"
              : "Gerar cronograma com IA"}
        </Button>
        {erroPlano && <p className="mt-3 text-sm text-destructive">{erroPlano}</p>}
        {avisoSalvamento && <p className="mt-3 text-sm text-destructive">{avisoSalvamento}</p>}
        {plano && (
          <div className="prose-study mt-4 max-w-full overflow-x-auto border-t border-border pt-4 text-sm break-words">
            <ReactMarkdown>{plano}</ReactMarkdown>
          </div>
        )}
      </section>

      <section className="paper p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Tutor IA</h2>
          {msgs.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              disabled={enviando}
              onClick={() => {
                setMsgs([]);
                save(`chat:${key}`, []);
              }}
            >
              <Trash2 className="h-3.5 w-3.5" /> Limpar
            </Button>
          )}
        </div>
        <div className="mt-3 max-h-[28rem] space-y-3 overflow-y-auto">
          {msgs.length === 0 && (
            <div className="flex flex-wrap gap-2">
              {[
                "Quais matérias mais caem?",
                "Me faça 5 questões de Português",
                "Explique atos administrativos",
              ].map((s) => (
                <button
                  key={s}
                  onClick={() => setInput(s)}
                  className="rounded-full border border-border px-3 py-1 text-sm text-muted-foreground hover:border-primary hover:text-primary"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
          {msgs.map((m, i) => (
            <div
              key={i}
              className={
                m.role === "user"
                  ? "ml-8 rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground break-words"
                  : "prose-study mr-4 max-w-full overflow-x-auto rounded-lg bg-muted px-3 py-2 text-sm break-words"
              }
            >
              {m.role === "user" ? m.content : <ReactMarkdown>{m.content}</ReactMarkdown>}
            </div>
          ))}
          {enviando && msgs[msgs.length - 1]?.role === "user" && (
            <p className="text-sm text-muted-foreground">Pensando…</p>
          )}
          {erroChat && <p className="text-sm text-destructive">{erroChat}</p>}
          <div ref={fimRef} />
        </div>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            enviar();
          }}
        >
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={1}
            maxLength={6000}
            aria-label="Pergunta para o tutor"
            placeholder="Pergunte qualquer coisa…"
            className="min-h-10 min-w-0 resize-none"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                enviar();
              }
            }}
          />
          <Button type="submit" disabled={enviando || !input.trim()} aria-label="Enviar">
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </section>
    </div>
  );
}
