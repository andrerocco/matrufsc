import { createEffect, createSignal, onCleanup, Show } from "solid-js";
import X from "lucide-solid/icons/x";
import Toast, { TOAST_BUTTON } from "~/components/toast/Toast";

const NOTICE_MS = 20000;

export default function NewSemesterToast(props: { planSemester?: string; newest?: string }) {
    const [closed, setClosed] = createSignal(false);
    const shown = () => {
        const plan = props.planSemester;
        const newest = props.newest;
        return !closed() && !!plan && !!newest && newest > plan;
    };

    createEffect(() => {
        if (!shown()) return;
        const timeoutId = window.setTimeout(() => setClosed(true), NOTICE_MS);
        onCleanup(() => window.clearTimeout(timeoutId));
    });

    return (
        <Show when={shown()}>
            <Toast>
                <span class="py-1.5">Você está vendo matérias de um semestre anterior</span>
                <button class={TOAST_BUTTON} aria-label="Fechar" onClick={() => setClosed(true)}>
                    <X size="1.1em" strokeWidth={1.75} aria-hidden="true" />
                </button>
            </Toast>
        </Show>
    );
}
