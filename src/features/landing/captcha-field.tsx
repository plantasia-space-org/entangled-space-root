import { type CSSProperties, useEffect, useRef, useState } from "react"
import type { AltchaWidgetElement } from "altcha/types/generic"

import { captchaChallengeUrl } from "@/features/landing/forms"

// The forms' captcha (PLA-782): ALTCHA proof of work, solved in the browser
// against a challenge mycelium signs and later checks, no outside host, no
// cookie. Same look and settings as plantasia.space's (PLA-776): a switch,
// "Not a bot, promise", no border, the shield on the right. It starts solving
// when the person first focuses the form, so it is usually done by submit.

declare module "react" {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      "altcha-widget": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        challenge?: string
        configuration?: string
        language?: string
        auto?: "off" | "onfocus" | "onload" | "onsubmit"
        display?: "standard" | "bar" | "floating" | "overlay" | "invisible"
        type?: "native" | "checkbox" | "switch"
      }
    }
  }
}

// Served from this site, not a CDN: the forms load nothing from another host.
const SHIELD_URL = "/images/captcha-shield.gif"

const CONFIGURATION = JSON.stringify({
  humanInteractionSignature: false,
  codeChallengeDisplay: "bottomsheet",
  hideFooter: true,
  hideLogo: true,
  setCookie: null,
})

const STRINGS = {
  label: "Not a bot, promise",
  verifying: "Verifying...",
  verified: "Verified",
  error: "Verification failed. Try again.",
  expired: "Verification expired. Try again.",
  verificationRequired: "Please confirm you're not a bot.",
  waitAlert: "Verifying... please wait.",
}

const THEME = {
  "--altcha-color-base": "var(--color-background)",
  "--altcha-color-base-content": "var(--color-foreground)",
  "--altcha-color-neutral": "var(--color-border)",
  "--altcha-color-error": "var(--color-destructive)",
  "--altcha-border-width": "0",
  "--altcha-max-width": "100%",
  width: "100%",
} as CSSProperties

type CaptchaFieldProps = {
  onToken: (token: string | null) => void
  // Bump after a submit: a solution is good for one submission only.
  resetKey: number
}

type StateChangeDetail = { state?: string; payload?: string | null }

export function CaptchaField({ onToken, resetKey }: CaptchaFieldProps) {
  const ref = useRef<AltchaWidgetElement | null>(null)
  const [ready, setReady] = useState(false)
  const onTokenRef = useRef(onToken)
  onTokenRef.current = onToken

  // The element registers itself on import and touches `window`.
  useEffect(() => {
    let cancelled = false
    import("altcha").then(() => {
      if (cancelled) return
      const i18n = globalThis.$altcha.i18n
      i18n.set("en", { ...i18n.get("en"), ...STRINGS })
      setReady(true)
    })
    return () => {
      cancelled = true
      // Closing the dialog unmounts the widget: its solution goes with it.
      onTokenRef.current(null)
    }
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!ready || !el) return
    const onStateChange = (event: Event) => {
      const { state, payload } =
        (event as CustomEvent<StateChangeDetail>).detail ?? {}
      if (state === "verified" && payload) {
        onTokenRef.current(payload)
      } else if (
        state === "error" ||
        state === "expired" ||
        state === "unverified"
      ) {
        onTokenRef.current(null)
      }
    }
    el.addEventListener("statechange", onStateChange)
    return () => el.removeEventListener("statechange", onStateChange)
  }, [ready])

  useEffect(() => {
    if (resetKey === 0) return
    ref.current?.reset?.()
    onTokenRef.current(null)
  }, [resetKey])

  return (
    // The widget's height (a 22px switch + 0.75rem padding) is kept before it
    // loads too, so the form does not move.
    <div className="flex min-h-[46px] w-full min-w-0 items-center gap-3">
      <div className="min-w-0 flex-1">
        {ready ? (
          <altcha-widget
            ref={ref}
            style={THEME}
            challenge={captchaChallengeUrl}
            configuration={CONFIGURATION}
            language="en"
            auto="onfocus"
            display="standard"
            type="switch"
          />
        ) : null}
      </div>
      <img
        src={SHIELD_URL}
        alt=""
        aria-hidden="true"
        width={40}
        height={40}
        className="size-10 shrink-0"
      />
    </div>
  )
}
