const RECENTES = "concursos-recentes";

export function getRecentes(): string[] {
  try {
    const valor: unknown = JSON.parse(localStorage.getItem(RECENTES) || "[]");
    if (!Array.isArray(valor)) return [];
    return valor.filter((item): item is string => typeof item === "string").slice(0, 6);
  } catch {
    return [];
  }
}

export function addRecente(nome: string) {
  const list = [nome, ...getRecentes().filter((n) => n.toLowerCase() !== nome.toLowerCase())].slice(0, 6);
  save(RECENTES, list);
}

export function load<T>(key: string, fallback: T): T {
  try {
    const valor = localStorage.getItem(key);
    return valor ? (JSON.parse(valor) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
