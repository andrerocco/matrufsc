// TEMP: alterna entre as paletas de src/context/plano/constants.ts.
import { PALETA_ATUAL, PALETA_NOMES } from "~/context/plano/constants";

export default function PaletaSwitcher() {
    const trocar = (passo: number) => {
        const i = PALETA_NOMES.indexOf(PALETA_ATUAL);
        const url = new URL(location.href);
        url.searchParams.set("paleta", PALETA_NOMES[(i + passo + PALETA_NOMES.length) % PALETA_NOMES.length]);
        location.replace(url);
    };

    return (
        <div class="fixed top-[calc(env(safe-area-inset-top)+0.5rem)] right-2 z-[1000] flex border border-neutral-500 bg-white text-xs select-none">
            <button type="button" class="px-2 py-1 hover:bg-neutral-100" onClick={() => trocar(-1)}>
                ◀
            </button>
            <span class="border-x border-neutral-500 px-2 py-1 font-mono">{PALETA_ATUAL}</span>
            <button type="button" class="px-2 py-1 hover:bg-neutral-100" onClick={() => trocar(1)}>
                ▶
            </button>
        </div>
    );
}
