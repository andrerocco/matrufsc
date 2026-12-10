import type { JSONCampus } from "~/data/schema";
import { normalizeWords } from "./normalize";
import type { TokenKey } from "./searchLine";

export interface TokenOption {
    id: string;
    nome: string;
    words: string[];
}

export type TokenOptions = Record<TokenKey, TokenOption[]>;

const EMPTY_TOKEN_OPTIONS: TokenOptions = { curso: [], professor: [], departamento: [] };

// Every disciplina code is three letters, which name the departamento, followed by digits.
export const departamentoOf = (codigo: string) => codigo.slice(0, 3);

const tokenOption = (id: string, nome: string): TokenOption => ({ id, nome, words: normalizeWords(nome) });
const byName = (a: TokenOption, b: TokenOption) => a.nome.localeCompare(b.nome, "pt-BR");

export function buildTokenOptions(campus?: Pick<JSONCampus, "cursos" | "disciplinas">): TokenOptions {
    if (!campus) return EMPTY_TOKEN_OPTIONS;
    const professores = new Set<string>();
    const departamentos = new Set<string>();
    for (const [codigo, , turmas] of campus.disciplinas) {
        departamentos.add(departamentoOf(codigo));
        for (const turma of turmas) for (const nome of turma[8]) professores.add(nome);
    }
    return {
        curso: Object.entries(campus.cursos)
            .map(([id, nome]) => tokenOption(id, nome))
            .sort(byName),
        professor: [...professores].map((nome) => tokenOption(nome, nome)).sort(byName),
        departamento: [...departamentos].sort().map((code) => tokenOption(code, code)),
    };
}

export function searchTokenOptions(query: string, options: TokenOption[]): TokenOption[] {
    const words = normalizeWords(query);
    if (words.length === 0) return options;
    return options.filter((e) => words.every((w) => e.words.some((ew) => ew.startsWith(w))));
}

const SUGGESTION_MIN_CHARS = 3;

export function suggestTokenOptions(query: string, options: TokenOption[]): TokenOption[] {
    const words = normalizeWords(query);
    if (words.join("").length < SUGGESTION_MIN_CHARS) return [];
    return options.filter((e) => words.length <= e.words.length && words.every((w, i) => e.words[i].startsWith(w)));
}
