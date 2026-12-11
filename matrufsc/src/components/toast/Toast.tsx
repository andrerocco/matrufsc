import type { JSXElement } from "solid-js";
import clsx from "clsx";
import { viewport } from "~/lib/media";

export const TOAST_BUTTON = "hit-area-2 flex h-9 cursor-pointer items-center px-3";

export default function Toast(props: {
    children: JSXElement;
    // Shown while the keyboard is up: sits above it, and lets taps through to what is behind.
    overKeyboard?: boolean;
}) {
    return (
        <div
            class={clsx(
                "pointer-events-none fixed inset-x-0 z-60 flex justify-center px-4 pb-[calc(1rem+env(safe-area-inset-bottom))]",
                props.overKeyboard ? "-translate-y-full" : "bottom-0",
            )}
            style={props.overKeyboard ? { top: `${viewport().top + viewport().height}px` } : undefined}
        >
            <div
                role="status"
                class={clsx(
                    "flex items-center rounded-md bg-neutral-800 pl-3 text-white",
                    !props.overKeyboard && "pointer-events-auto",
                )}
            >
                {props.children}
            </div>
        </div>
    );
}
