import type { JSONCursos, JSONDisciplina } from "~/data/schema";
import type { Materia } from "~/data/types";

// CAGR labels use the first turma's curso, even when the disciplina has turmas from several cursos.
function nomePartes(nome: string, turmas: { curso: string; status: string | null }[]) {
    const [{ curso, status }] = turmas;
    const shared = turmas.every((turma) => turma.status === status);
    return { nome: `${nome}${status && shared ? ` [${status}]` : ""}`, curso: `*${curso}` };
}

const nomeCompleto = (partes: { nome: string; curso: string }) => `${partes.nome} ${partes.curso}`;

export function disciplinaPartes([, nome, turmas]: JSONDisciplina, cursos: JSONCursos) {
    return nomePartes(
        nome,
        turmas.map((turma) => ({ curso: cursos[String(turma[9])], status: turma[10] })),
    );
}

export function disciplinaNome(disciplina: JSONDisciplina, cursos: JSONCursos): string {
    return nomeCompleto(disciplinaPartes(disciplina, cursos));
}

export function materiaNome(materia: Materia): string {
    return nomeCompleto(
        nomePartes(
            materia.nome,
            materia.turmas.map((turma) => ({ curso: turma.curso.nome, status: turma.status })),
        ),
    );
}
