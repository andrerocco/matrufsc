import {
    createContext,
    createEffect,
    createSignal,
    onCleanup,
    onMount,
    useContext,
    type Accessor,
    type JSXElement,
} from "solid-js";
import { usePlano, type Plano } from "../plano/Plano.store";
import type { Materia } from "~/data/types";
import { createSearchParam } from "~/lib/createSearchParam";
import { campusDataQuery } from "~/lib/campusDataQuery";
import { getDisciplinaFromJSON } from "~/data/parse";
import type { JSONCampus, JSONDisciplina } from "~/data/schema";
import { parseMaterias, serializeMaterias, type MateriaOrigin, type URLMateria } from "./url-parser";
import { findCombinacao, hashCombinacao, isCombinacaoHash } from "./combinacao-hash";

const MATERIAS_URL_PARAM = "m";
const COMBINACAO_URL_PARAM = "c";
const COMBINACAO_WRITE_DELAY_MS = 1000;

let pendingWrite: (() => void) | undefined;

/** Writes the combinação still waiting on its delay, so the address reflects the grid right now. */
export function flushUrl() {
    pendingWrite?.();
}

const UrlStateContext = createContext<{
    loading: Accessor<boolean>;
    origin: MateriaOrigin | undefined;
    combinacaoLost: Accessor<boolean>;
    dismissCombinacaoLost: () => void;
}>();

export function UrlStateProvider(props: { children?: JSXElement }) {
    const { materias, setMaterias, planos, currentPlano, setPlanoIndex } = usePlano();

    const [urlMaterias, setUrlMaterias] = createSearchParam(MATERIAS_URL_PARAM);
    const [urlCombinacao, setUrlCombinacao] = createSearchParam(COMBINACAO_URL_PARAM);
    const [ready, setReady] = createSignal(false);
    const parsedMaterias = parseMaterias(urlMaterias());

    // Until the user changes the plano, the link stays in the URL even when part of it could not be read, so that
    // reloading the page tries it again.
    let restoredAs: string | undefined;

    // The combinação shown in place of the one the link stood for, until the plano moves on from it.
    const [standIn, setStandIn] = createSignal<Plano | null>(null);

    createEffect(() => {
        if (standIn() !== currentPlano()) setStandIn(null);
    });

    // Also runs when Back lands on an entry written before the latest changes, so the URL follows the plano.
    createEffect(() => {
        if (!ready()) return;

        const materiasString = serializeMaterias(materias) ?? "";
        if (materiasString === restoredAs && materiasString !== urlMaterias()) return;
        restoredAs = undefined;

        const plano = currentPlano();
        const combinacao = plano ? hashCombinacao(plano) : "";

        if (materiasString !== urlMaterias()) {
            setUrlMaterias(materiasString, { replace: true });
            if (combinacao !== urlCombinacao()) setUrlCombinacao(combinacao, { replace: true });
        } else if (combinacao !== urlCombinacao()) {
            // Stepping through the combinações with a key held down would pass Safari's limit of 100 history
            // writes per 30 seconds.
            const write = () => setUrlCombinacao(combinacao, { replace: true });
            const timeoutId = window.setTimeout(write, COMBINACAO_WRITE_DELAY_MS);
            pendingWrite = () => {
                window.clearTimeout(timeoutId);
                write();
            };
            onCleanup(() => {
                window.clearTimeout(timeoutId);
                pendingWrite = undefined;
            });
        }
    });

    function restoreCombinacao() {
        const hash = urlCombinacao();
        if (!isCombinacaoHash(hash) || planos().length === 0) return;

        const { index, unique } = findCombinacao(planos(), hash);
        if (index >= 0) setPlanoIndex(index);
        if (!unique) setStandIn(currentPlano());
    }

    onMount(async () => {
        if (!urlMaterias()) {
            setReady(true);
            return;
        }

        try {
            const remoteMaterias = await queryMaterias(parsedMaterias);
            setMaterias(remoteMaterias);
            restoreCombinacao();
        } catch (error) {
            console.error("Failed to hydrate materias from URL:", error);
        } finally {
            restoredAs = serializeMaterias(materias) ?? "";
            setReady(true);
        }
    });

    return (
        <UrlStateContext.Provider
            value={{
                loading: () => !ready(),
                origin: largestOrigin(parsedMaterias),
                combinacaoLost: () => standIn() !== null,
                dismissCombinacaoLost: () => setStandIn(null),
            }}
        >
            {props.children}
        </UrlStateContext.Provider>
    );
}

function largestOrigin(materias: readonly URLMateria[]): MateriaOrigin | undefined {
    let largest: MateriaQueryGroup | undefined;
    for (const group of materiasByQueryKey(materias)) {
        if (!largest || group.materias.length > largest.materias.length) largest = group;
    }
    return largest && { campus: largest.campus, semester: largest.semester };
}

type MateriaQueryGroup = {
    campus: URLMateria["campus"];
    semester: string;
    materias: URLMateria[];
};

async function queryMaterias(parsedUrlMaterias: readonly URLMateria[]): Promise<Materia[]> {
    const groups = materiasByQueryKey(parsedUrlMaterias);
    if (groups.length === 0) return [];

    // Fetch remote data for each unique campus-semester combination in the URL
    const sources = groups.map((group) => ({
        campus: group.campus,
        semester: group.semester,
    }));
    const results = await Promise.allSettled(
        sources.map(async (source) => [campusDataQuery.key(source), await campusDataQuery.fetch(source)] as const),
    );
    const campusDataByKey = new Map<string, { data: JSONCampus; disciplinaIndex: Map<string, JSONDisciplina> }>();
    for (const result of results) {
        if (result.status !== "fulfilled") continue; // TODO: Handle error
        const [key, data] = result.value;
        campusDataByKey.set(key, { data, disciplinaIndex: createDisciplinaIndex(data.disciplinas) });
    }

    // TODO: Store errors and display then to warn about invalid URL entries
    // Search each URL materia in the fetched data and reconstruct the Materia objects
    const materias: Materia[] = [];
    const visitedIds = new Set<string>();

    for (const materia of parsedUrlMaterias) {
        if (visitedIds.has(materia.id)) continue; // TODO: Checking `id` copies the behavior of addMateria, but can it be

        const sourceKey = campusDataQuery.key({ campus: materia.campus, semester: materia.semester });
        const campusData = campusDataByKey.get(sourceKey);
        if (!campusData) continue;

        const disciplina = campusData.disciplinaIndex.get(materia.id);
        if (!disciplina) continue;

        let parsedMateria: Materia;
        try {
            parsedMateria = getDisciplinaFromJSON(disciplina, materia.campus, materia.semester, campusData.data.cursos);
        } catch (error) {
            console.error(`Skipped materia ${materia.id} from the URL:`, error);
            continue;
        }
        parsedMateria.selected = materia.selected; // update selection state from URL

        // Update turma selection based on URL
        if (materia.unselectedTurmas.length > 0) {
            const unselectedTurmas = new Set(materia.unselectedTurmas);
            for (const turma of parsedMateria.turmas) {
                if (unselectedTurmas.has(turma.id)) turma.selected = false;
            }
        }

        materias.push(parsedMateria);
        visitedIds.add(parsedMateria.id);
    }

    return materias;
}

function materiasByQueryKey(materias: readonly URLMateria[]): MateriaQueryGroup[] {
    const map = new Map<string, MateriaQueryGroup>();

    for (const materia of materias) {
        const key = `${materia.campus}:${materia.semester}`;
        const group = map.get(key) ?? { campus: materia.campus, semester: materia.semester, materias: [] };
        group.materias.push(materia);
        map.set(key, group);
    }

    return [...map.values()];
}

function createDisciplinaIndex(disciplinas: JSONDisciplina[]) {
    const index = new Map<string, JSONDisciplina>();
    for (const disciplina of disciplinas) {
        index.set(disciplina[0], disciplina);
    }
    return index;
}

export function useUrlState() {
    const context = useContext(UrlStateContext);
    if (!context) throw new Error("useUrlState must be used within a UrlStateProvider");
    return context;
}
