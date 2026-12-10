import { describe, test } from "node:test";
import assert from "node:assert";
import { buildTokenOptions, searchTokenOptions, suggestTokenOptions } from "./tokenOptions";
import type { JSONTurma } from "~/data/schema";

const turma = (professores: string[]): JSONTurma => ["01208", 72, 40, 10, 0, 30, 0, [], professores, 208, null];

const tokenOptions = buildTokenOptions({
    cursos: {
        "208": "CIÊNCIAS DA COMPUTAÇÃO",
        "3": "QUÍMICA - Bacharelado [Campus Florianópolis]",
        "226": "QUÍMICA - Bacharelado",
    },
    disciplinas: [
        ["MTM3100", "Pré-Cálculo", [turma(["Maria", "Ana Lúcia"]), turma(["Maria"])]],
        ["INE5404", "Programação", [turma([])]],
        ["INE5417", "Engenharia de Software I", [turma(["Jean Martina"])]],
    ],
});

const names = (entries: { nome: string }[]) => entries.map((entry) => entry.nome);

describe("token options", () => {
    test("lists the cursos as the CAGR names them, each professor once and the departamentos of the codes", () => {
        assert.deepStrictEqual(
            tokenOptions.curso.map(({ id, nome }) => [id, nome]),
            [
                ["208", "CIÊNCIAS DA COMPUTAÇÃO"],
                ["226", "QUÍMICA - Bacharelado"],
                ["3", "QUÍMICA - Bacharelado [Campus Florianópolis]"],
            ],
        );
        assert.deepStrictEqual(names(tokenOptions.professor), ["Ana Lúcia", "Jean Martina", "Maria"]);
        assert.deepStrictEqual(names(tokenOptions.departamento), ["INE", "MTM"]);
        assert.deepStrictEqual(buildTokenOptions(undefined), { curso: [], professor: [], departamento: [] });
    });

    test("a value is found by the start of any of its words, in any order, without accents", () => {
        assert.deepStrictEqual(names(searchTokenOptions("comp cien", tokenOptions.curso)), ["CIÊNCIAS DA COMPUTAÇÃO"]);
        assert.deepStrictEqual(names(searchTokenOptions("lucia", tokenOptions.professor)), ["Ana Lúcia"]);
        assert.deepStrictEqual(searchTokenOptions("putacao", tokenOptions.curso), []);
        assert.strictEqual(searchTokenOptions(" ", tokenOptions.curso), tokenOptions.curso);
    });

    test("a suggestion follows the name word by word from its start, from three characters on", () => {
        assert.deepStrictEqual(names(suggestTokenOptions("ciencias da comp", tokenOptions.curso)), [
            "CIÊNCIAS DA COMPUTAÇÃO",
        ]);
        assert.deepStrictEqual(suggestTokenOptions("computacao", tokenOptions.curso), []);
        assert.deepStrictEqual(suggestTokenOptions("ci", tokenOptions.curso), []);
        assert.deepStrictEqual(suggestTokenOptions("ciencias da computacao e mais", tokenOptions.curso), []);
    });
});
