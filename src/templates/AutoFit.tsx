import { useRef, useLayoutEffect, useState, type CSSProperties, type ReactNode } from "react";

/**
 * A wrapper that measures its single-line content and shrinks the font size
 * when it would overflow onto a second line. The content is rendered once at
 * the base size, measured, and if it overflows, the font-size is scaled down
 * proportionally (with a floor of `minScale × baseFontSize`).
 *
 * This keeps single-line contact rows in templates from wrapping onto two
 * lines — they just get a little smaller instead.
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
    const [scale, setScale] = useState(1);

    useLayoutEffect(() => {
        const outer = outerRef.current;
        const inner = innerRef.current;
        if (!outer || !inner) return;

        // Reset to full size so we measure the natural width.
        setScale(1);

        // Use requestAnimationFrame to measure after DOM paints at scale=1.
        const frame = requestAnimationFrame(() => {
            const containerWidth = outer.clientWidth;
            const contentWidth = inner.scrollWidth;

            if (contentWidth > containerWidth && containerWidth > 0) {
                const ratio = containerWidth / contentWidth;
                setScale(Math.max(minScale, ratio));
            } else {
                setScale(1);
            }
        });

        return () => cancelAnimationFrame(frame);
    });

    return (
        <div ref={outerRef} style={{ ...style, overflow: "hidden" }}>
            <span
                ref={innerRef}
                style={{
                    display: "inline-block",
                    whiteSpace: "nowrap",
                    fontSize: scale < 1 ? `${(scale * 100).toFixed(1)}%` : undefined,
                    transformOrigin: style?.textAlign === "center" ? "center top" : "left top",
                    width: scale < 1 ? `${(100 / scale).toFixed(1)}%` : undefined,
                    textAlign: style?.textAlign,
                }}
            >
                {children}
            </span>
        </div>
    );
}
