import Drawer from "@corvu/drawer";
import clsx from "clsx";
import { createEffect, createSignal, onCleanup, type JSX } from "solid-js";
import { closeLayer, openLayer } from "./layerHistory";
import { viewport } from "~/lib/media";

const TOP_GAP = 12;
const MOMENTUM_MS = 250;
// A permanent transition also animates Corvu's first measurement and drags.
const EASE =
    "data-transitioning:duration-500 data-transitioning:ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:data-transitioning:duration-0";
export const WITH_SHEET = "duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:duration-0";

export interface SheetHandle {
    rest: () => void;
}

export default function Sheet(props: {
    open: boolean;
    onClose: () => void;
    label: string;
    rest?: number;
    // iOS requires the field to be mounted when the opening tap takes focus.
    keepMounted?: boolean;
    trapFocus?: boolean;
    bare?: boolean;
    header?: JSX.Element;
    children: JSX.Element;
    ref?: (handle: SheetHandle) => void;
}) {
    const [snap, setSnap] = createSignal<"closed" | "rest" | "full">("closed");
    const [content, setContent] = createSignal<HTMLElement>();
    props.ref?.({ rest: () => snap() === "full" && setSnap("rest") });

    createEffect(() => {
        if (!props.open) return;
        const close = () => props.onClose();
        openLayer(close);
        onCleanup(() => closeLayer(close));
    });

    const height = () => viewport().height - TOP_GAP;
    const restPoint = (): 1 | `${number}px` => (props.rest ? `${props.rest}px` : 1);
    let position: { translate: number } | undefined;

    return (
        <Drawer
            open={props.open}
            onOpenChange={(open) => !open && props.onClose()}
            snapPoints={props.rest ? [0, restPoint(), 1] : [0, 1]}
            defaultSnapPoint={restPoint()}
            activeSnapPoint={snap() === "closed" ? 0 : snap() === "rest" ? restPoint() : 1}
            onActiveSnapPointChange={(point) => setSnap(point === 0 ? "closed" : point === 1 ? "full" : "rest")}
            velocityFunction={(distance, time) => {
                const translate = position?.translate;
                return translate ? (translate + (distance / time) * MOMENTUM_MS) / translate : 1;
            }}
            preventScroll={props.open}
            noOutsidePointerEvents={props.open}
            trapFocus={props.trapFocus}
            // Corvu otherwise focuses the first button, which Enter or Space could activate.
            initialFocusEl={content()}
            preventScrollbarShift={false}
        >
            {(drawer) => {
                position = drawer;
                const shown = () => Math.min(1, (height() * drawer.openPercentage) / (props.rest ?? height()));
                const visible = () => props.open || drawer.isTransitioning;

                return (
                    <Drawer.Portal forceMount={props.keepMounted}>
                        <Drawer.Overlay
                            forceMount={props.keepMounted}
                            class={clsx(
                                "fixed inset-0 z-40",
                                !props.bare && "bg-black/30",
                                "data-transitioning:transition-opacity",
                                EASE,
                                !visible() && "invisible",
                            )}
                            style={{ opacity: shown() }}
                        />
                        <Drawer.Content
                            ref={setContent}
                            forceMount={props.keepMounted}
                            aria-label={props.label}
                            inert={!props.open}
                            class={clsx(
                                "fixed inset-x-0 z-50 mx-auto flex max-w-[calc(1000px-3rem)] flex-col rounded-t-[12px] border border-b-0 border-neutral-400 bg-neutral-100 outline-none sm:inset-x-6",
                                "pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] data-transitioning:transition-transform",
                                EASE,
                                !visible() && "invisible",
                            )}
                            style={{ top: `${viewport().top + TOP_GAP}px`, height: `${height()}px` }}
                        >
                            <div class="flex min-h-0 flex-1 flex-col overflow-hidden rounded-t-[11px]">
                                <div class="relative shrink-0">
                                    <div class="absolute top-[5px] left-1/2 h-1 w-9 -translate-x-1/2 rounded-full bg-neutral-400" />
                                    {props.header}
                                </div>
                                {props.children}
                                <div
                                    class="shrink-0"
                                    style={{
                                        height: `${Math.min(drawer.translate, height() - (props.rest ?? height()))}px`,
                                    }}
                                />
                            </div>
                            {/* Covers overscroll and transparent keyboard bars while the viewport catches up with the keyboard animation. */}
                            <div
                                aria-hidden="true"
                                class="absolute -inset-x-px top-full h-lvh border-x border-neutral-400 bg-neutral-100"
                            />
                        </Drawer.Content>
                    </Drawer.Portal>
                );
            }}
        </Drawer>
    );
}
