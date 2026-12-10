import type { JSONCursos, JSONDisciplina } from "~/data/schema";
import type { Materia } from "~/data/types";

// CAGR labels use the first turma's curso, even when the disciplina has turmas from several cursos.
function getLabelParts(name: string, turmas: { curso: string; status: string | null }[]) {
    const [{ curso, status }] = turmas;
    const shared = turmas.every((turma) => turma.status === status);
    return { name: `${name}${status && shared ? ` [${status}]` : ""}`, cursoLabel: `*${curso}` };
}

const joinLabelParts = (parts: { name: string; cursoLabel: string }) => `${parts.name} ${parts.cursoLabel}`;

export function getDisciplinaLabelParts([, name, turmas]: JSONDisciplina, cursos: JSONCursos) {
    return getLabelParts(
        name,
        turmas.map((turma) => ({ curso: cursos[String(turma[9])], status: turma[10] })),
    );
}

export function formatDisciplinaLabel(disciplina: JSONDisciplina, cursos: JSONCursos): string {
    return joinLabelParts(getDisciplinaLabelParts(disciplina, cursos));
}

export function formatMateriaLabel(materia: Materia): string {
    return joinLabelParts(
        getLabelParts(
            materia.nome,
            materia.turmas.map((turma) => ({ curso: turma.curso.nome, status: turma.status })),
        ),
    );
}
