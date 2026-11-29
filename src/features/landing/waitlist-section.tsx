import type { RefObject } from "react"

import { Button } from "@/components/ui/button"

import { CaptchaField } from "@/features/landing/captcha-field"
import type { FormStatus } from "@/features/landing/forms"
import { getStatusMessage } from "@/features/landing/forms"
import { HoneypotField } from "@/features/landing/honeypot-field"

type WaitlistSectionProps = {
  email: string
  status: FormStatus
  trapRef: RefObject<HTMLInputElement | null>
  captchaResetKey: number
  onCaptchaToken: (token: string | null) => void
  onEmailChange: (value: string) => void
  onInteract: () => void
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void
}

export function WaitlistSection({
  email,
  status,
  trapRef,
  captchaResetKey,
  onCaptchaToken,
  onEmailChange,
  onInteract,
  onSubmit,
}: WaitlistSectionProps) {
  const isSuccess = status.type === "success"

  return (
    <section
      id="waitlist"
      className="scroll-mt-24 border-t border-border bg-muted/35"
    >
      <div className="mx-auto w-full max-w-6xl px-6 py-20 sm:px-8 sm:py-28 lg:py-36">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-[0.72rem] font-medium tracking-[0.28em] text-muted-foreground uppercase">
            Stay in the loop
          </p>
          <h2 className="mt-6 text-3xl leading-tight font-medium tracking-[-0.03em] text-foreground sm:text-4xl lg:text-5xl">
            Join the waitlist
          </h2>
          {isSuccess ? (
            <div className="mx-auto mt-10 max-w-xl border border-border bg-background px-6 py-6 sm:px-8">
              <p className="text-lg font-medium tracking-[-0.02em] text-foreground sm:text-xl">
                You&apos;re on the list.
              </p>
            </div>
          ) : (
            <form
              className="relative mx-auto mt-10 flex max-w-xl flex-col gap-3"
              onSubmit={onSubmit}
              onFocusCapture={onInteract}
              onInputCapture={onInteract}
            >
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="email"
                  name="email"
                  placeholder="your@email.com"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => onEmailChange(event.target.value)}
                  className="min-w-0 flex-1 border border-border bg-background px-5 py-3 text-base text-foreground transition-colors outline-none placeholder:text-muted-foreground focus:border-foreground sm:h-11"
                />
                <Button
                  type="submit"
                  className="px-6 sm:h-11"
                  disabled={status.type === "submitting"}
                >
                  {status.type === "submitting" ? "Submitting..." : "Notify me"}
                </Button>
              </div>
              <CaptchaField
                onToken={onCaptchaToken}
                resetKey={captchaResetKey}
              />
              {/* Last, so `space-y` and `gap` rules never treat it as the
                  first child and shift the visible fields. */}
              <HoneypotField id="waitlist-subject" inputRef={trapRef} />
            </form>
          )}

          <p
            className={`mt-4 text-sm ${
              status.type === "error"
                ? "text-destructive"
                : "text-muted-foreground"
            }`}
            aria-live="polite"
          >
            {status.type === "idle"
              ? "Unsubscribe any time."
              : status.type === "success"
                ? "We’ll keep you updated by email."
                : getStatusMessage(status, "Submitting...")}
          </p>
        </div>
      </div>
    </section>
  )
}
