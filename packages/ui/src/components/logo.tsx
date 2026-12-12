import { type ComponentProps } from "solid-js"

// LaunchCode's placeholder leaf, drawn in a 24-unit box. The viewBoxes keep the sizes the old marks were laid out with
// (Mark 16x20, Splash 80x100, Logo 234x42).
const LEAF = "M6.1 18.2C5.3 12.2 8.3 6.9 18.1 5.8C18.5 13.1 14.3 18.1 7 18.4Z"

const MIDRIB = "M5.6 19.4C8.9 15 12.2 11 16.5 7.4"

export const Mark = (props: { class?: string }) => {
  return (
    <svg
      data-component="logo-mark"
      classList={{ [props.class ?? ""]: !!props.class }}
      viewBox="3.9 2.6 16 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path data-slot="logo-logo-mark-o" d={LEAF} fill="var(--icon-strong-base)" />
      <path
        data-slot="logo-logo-mark-shadow"
        d={MIDRIB}
        stroke="var(--icon-weak-base)"
        stroke-width="0.9"
        stroke-linecap="round"
      />
    </svg>
  )
}

export const Splash = (props: Pick<ComponentProps<"svg">, "ref" | "class">) => {
  return (
    <svg
      ref={props.ref}
      data-component="logo-splash"
      classList={{ [props.class ?? ""]: !!props.class }}
      viewBox="3.9 2.6 16 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d={LEAF} fill="var(--icon-strong-base)" />
      <path d={MIDRIB} stroke="var(--icon-base)" stroke-width="0.9" stroke-linecap="round" />
    </svg>
  )
}

export const Logo = (props: { class?: string }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 234 42"
      fill="none"
      classList={{ [props.class ?? ""]: !!props.class }}
    >
      <svg x="0" y="0" width="42" height="42" viewBox="4 4 16 16">
        <path d={LEAF} fill="var(--icon-strong-base)" />
        <path d={MIDRIB} stroke="var(--icon-weak-base)" stroke-width="0.9" stroke-linecap="round" />
      </svg>
      <text
        x="50"
        y="32"
        font-size="30"
        font-weight="600"
        textLength="182"
        lengthAdjust="spacingAndGlyphs"
        fill="var(--icon-strong-base)"
      >
        LaunchCode
      </text>
    </svg>
  )
}
