import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * Keeps a contact row on one line by shrinking its font until it fits. Below
 * `minScale` it would be too small to read, so it wraps instead: nothing on a CV
 * may ever be cut off.
 *
 * The size is written straight to the node, before paint. Held in state it would
 * render twice per measurement, and an export could catch the unfitted one.
 */
export function AutoFit({
    children,
    style,
    minScale = 0.65,
}: {
    children: ReactNode;
    style?: CSSProperties;
    minScale?: number;
}) {
    const outerRef = useRef<HTMLDivElement>(null);
    const innerRef = useRef<HTMLSpanElement>(null);

    // After every render, because the row's text and the page width both change it.
    useLayoutEffect(() => {
        const fit = () => {
            const outer = outerRef.current;
            const inner = innerRef.current;
            if (!outer || !inner) return;

            let scale = 1;
            inner.style.whiteSpace = "nowrap";
            inner.style.fontSize = "100%";
            // Separators have fixed margins that do not shrink with the font, so
            // one proportional step can land slightly wide.
            for (let pass = 0; pass < 4 && inner.scrollWidth > outer.clientWidth; pass++) {
                scale *= (outer.clientWidth / inner.scrollWidth) * 0.995;
                if (scale < minScale) {
                    scale = minScale;
                    inner.style.whiteSpace = "normal";
                }
                inner.style.fontSize = `${scale * 100}%`;
            }
        };
        fit();
        // A web font arriving late changes the width without a render.
        document.fonts.addEventListener("loadingdone", fit);
        return () => document.fonts.removeEventListener("loadingdone", fit);
    });

    return (
        <div ref={outerRef} style={style}>
            <span ref={innerRef} style={{ display: "inline-block", maxWidth: "none" }}>
                {children}
            </span>
        </div>
    );
}
