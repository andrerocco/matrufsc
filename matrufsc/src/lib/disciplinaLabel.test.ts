import { describe, test } from "node:test";
import assert from "node:assert";
import { formatDisciplinaLabel, formatMateriaLabel } from "./disciplinaLabel";
import { getDisciplinaFromJSON } from "~/data/parse";
import type { JSONDisciplina, JSONTurma } from "~/data/schema";

const CURSOS = { "208": "CIÊNCIAS DA COMPUTAÇÃO", "606": "ENGENHARIA NAVAL [Campus Joinville]" };

const turma = (id: string, curso: number, status: string | null = null): JSONTurma => [
    id,
    72,
    40,
    10,
    0,
    30,
    0,
    [],
    [],
    curso,
    status,
];

const labels = (turmas: JSONTurma[]) => {
    const disciplina: JSONDisciplina = ["MTM3110", "Cálculo 1", turmas];
    return [
        formatDisciplinaLabel(disciplina, CURSOS),
        formatMateriaLabel(getDisciplinaFromJSON(disciplina, "FLO", "20271", CURSOS)),
    ];
};

describe("disciplina labels", () => {
    test("the first turma's curso goes after the name, as the CAGR names it", () => {
        const label = "Cálculo 1 *ENGENHARIA NAVAL [Campus Joinville]";
        assert.deepStrictEqual(labels([turma("01606", 606), turma("01208", 208)]), [label, label]);
    });

    test("the status every turma shares goes before the curso, and a status of only some turmas stays off", () => {
        const cancelled = "Cálculo 1 [Cancelada] *CIÊNCIAS DA COMPUTAÇÃO";
        assert.deepStrictEqual(labels([turma("01208", 208, "Cancelada")]), [cancelled, cancelled]);
        assert.deepStrictEqual(
            labels([turma("01208", 208, "Cancelada"), turma("02208", 208)])[0],
            "Cálculo 1 *CIÊNCIAS DA COMPUTAÇÃO",
        );
    });
});
