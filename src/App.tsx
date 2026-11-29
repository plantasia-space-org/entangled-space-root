import { useEffect, useRef, useState } from "react"
import type { FormEvent } from "react"
import { ArrowUpRight, Menu, Moon, Sun, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useTheme } from "@/components/theme-provider"
import entSpaceBlackLogo from "@/assets/ENT-SPACE-LOGO-BLACK-BACKGROUND.svg"
import entSpaceWhiteLogo from "@/assets/ENT-SPACE-LOGO-WHITE-BACKGROUND.svg"
import { ContactDialog } from "@/features/landing/contact-dialog"
import { DesignPropertiesSection } from "@/features/landing/design-properties-section"
import { FooterLinksSection } from "@/features/landing/footer-links-section"
import { HeroSection } from "@/features/landing/hero-section"
import { OpeningThesisSection } from "@/features/landing/opening-thesis-section"
import { OverviewVideoSection } from "@/features/landing/overview-video-section"
import { ProtocolSection } from "@/features/landing/protocol-section"
import { SnailFactorIntroSection } from "@/features/landing/snail-factor-intro-section"
import { UseCasesSection } from "@/features/landing/use-cases-section"
import { WaitlistSection } from "@/features/landing/waitlist-section"
import { WhatItIsSection } from "@/features/landing/what-it-is-section"
import { WhitePaperPage } from "@/features/white-paper/white-paper-page"
import {
  capitalReturnsNote,
  designHighlights,
  formulaBreakdown,
  implementationRows,
  introduction,
  snailFactorCopy,
  whatItIs,
} from "@/features/landing/content"
import {
  buildFormCheck,
  emailPattern,
  formPaths,
  postFormJson,
  type FormStatus,
} from "@/features/landing/forms"
import { SnailKeyboardSection } from "@/features/snail-synth/snail-keyboard-section"
import { SnailVisualizationSection } from "@/features/snail-visualization/snail-visualization-section"

const navigationSections = [
  { id: "thesis", label: "Thesis" },
  { id: "snail-factor", label: "Snail Factor" },
  { id: "protocol", label: "Protocol" },
  { id: "why-oscillate", label: "Why Oscillate" },
  { id: "use-cases", label: "Use Cases" },
  { id: "roadmap", label: "Roadmap" },
  { id: "white-paper", label: "White Paper", href: "/white-paper" },
] as const

type NavigationSectionId = (typeof navigationSections)[number]["id"]
type NavigationPageItem = Extract<
  (typeof navigationSections)[number],
  { href: string }
>

const navigationSectionIds = new Set<string>(
  navigationSections.map(({ id }) => id)
)

// In-page anchors vs. links to a separate page (e.g. the white paper).
const inPageNavItems = navigationSections.filter(
  (section) => !("href" in section)
)
const pageNavItems = navigationSections.filter(
  (section): section is NavigationPageItem => "href" in section
)

const captchaRequiredMessage = "Please confirm you're not a bot."

export function App() {
  const { resolvedTheme, setTheme } = useTheme()
  const isDark = resolvedTheme === "dark"
  const headerLogo = isDark ? entSpaceBlackLogo : entSpaceWhiteLogo
  const [activeSnailStep, setActiveSnailStep] = useState(0)
  const [isSnailDrawerOpen, setIsSnailDrawerOpen] = useState(false)
  const [activeSection, setActiveSection] = useState<NavigationSectionId>(
    navigationSections[0].id
  )
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false)
  const [isContactOpen, setIsContactOpen] = useState(false)
  const [waitlistEmail, setWaitlistEmail] = useState("")
  // The honeypot is read straight off the DOM node, not held in state, so that
  // a script setting `input.value` directly is still caught. See
  // honeypot-field.tsx.
  const waitlistTrapRef = useRef<HTMLInputElement>(null)
  const waitlistInteracted = useRef(false)
  // The captcha solution, one per submission (PLA-782).
  const waitlistCaptcha = useRef<string | null>(null)
  const [waitlistCaptchaReset, setWaitlistCaptchaReset] = useState(0)
  const [waitlistStatus, setWaitlistStatus] = useState<FormStatus>({
    type: "idle",
  })
  const [contactName, setContactName] = useState("")
  const [contactEmail, setContactEmail] = useState("")
  const [contactMessage, setContactMessage] = useState("")
  const contactTrapRef = useRef<HTMLInputElement>(null)
  const contactInteracted = useRef(false)
  const contactCaptcha = useRef<string | null>(null)
  const [contactCaptchaReset, setContactCaptchaReset] = useState(0)
  const [contactStatus, setContactStatus] = useState<FormStatus>({
    type: "idle",
  })
  const isWhitePaperRoute =
    window.location.pathname.replace(/\/$/, "") === "/white-paper"

  useEffect(() => {
    const sectionElements = navigationSections
      .map(({ id }) => document.getElementById(id))
      .filter((element): element is HTMLElement => Boolean(element))

    if (sectionElements.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntries = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)

        const mostVisibleEntry = visibleEntries[0]

        const nextSectionId = mostVisibleEntry?.target.id

        if (nextSectionId && navigationSectionIds.has(nextSectionId)) {
          setActiveSection(nextSectionId as NavigationSectionId)
        }
      },
      {
        rootMargin: "-22% 0px -58% 0px",
        threshold: [0.08, 0.18, 0.32, 0.48],
      }
    )

    sectionElements.forEach((element) => observer.observe(element))

    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!isMobileNavOpen) return

    const closeOnHashChange = () => setIsMobileNavOpen(false)
    window.addEventListener("hashchange", closeOnHashChange)

    return () => window.removeEventListener("hashchange", closeOnHashChange)
  }, [isMobileNavOpen])

  useEffect(() => {
    const syncContactDialog = () => {
      const params = new URLSearchParams(window.location.search)
      const contactValue = params.get("contact")
      const shouldOpen =
        contactValue === "" ||
        contactValue === "1" ||
        contactValue === "true" ||
        contactValue === "open"

      setIsContactOpen(shouldOpen)
    }

    syncContactDialog()
    window.addEventListener("popstate", syncContactDialog)

    return () => window.removeEventListener("popstate", syncContactDialog)
  }, [])

  const setContactOpen = (open: boolean) => {
    setIsContactOpen(open)

    const params = new URLSearchParams(window.location.search)

    if (open) {
      params.set("contact", "1")
    } else {
      params.delete("contact")
    }

    const query = params.toString()
    const nextUrl = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`
    window.history.replaceState({}, "", nextUrl)
  }

  const handleWaitlistSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const email = waitlistEmail.trim()

    if (!emailPattern.test(email)) {
      setWaitlistStatus({
        type: "error",
        message: "Please enter a valid email address.",
      })
      return
    }

    if (!waitlistCaptcha.current) {
      setWaitlistStatus({ type: "error", message: captchaRequiredMessage })
      return
    }

    setWaitlistStatus({ type: "submitting" })

    try {
      await postFormJson(formPaths.waitingList, {
        locale: "en",
        source: {
          app: "entangled-space-web",
          route: "/en/waiting-list",
        },
        contact: {
          email,
        },
        check: buildFormCheck(
          waitlistTrapRef.current?.value ?? "",
          waitlistInteracted.current
        ),
        captchaToken: waitlistCaptcha.current,
      })

      setWaitlistEmail("")
      if (waitlistTrapRef.current) waitlistTrapRef.current.value = ""
      setWaitlistStatus({
        type: "success",
        message: "You’re on the list.",
      })
    } catch (error) {
      setWaitlistStatus({
        type: "error",
        message:
          error instanceof Error ? error.message : "Unable to submit form",
      })
    } finally {
      // Spent either way: the server claims a solution on first use.
      waitlistCaptcha.current = null
      setWaitlistCaptchaReset((n) => n + 1)
    }
  }

  const handleContactSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const name = contactName.trim()
    const email = contactEmail.trim()
    const message = contactMessage.trim()

    if (!name) {
      setContactStatus({ type: "error", message: "Name is required." })
      return
    }

    if (!emailPattern.test(email)) {
      setContactStatus({
        type: "error",
        message: "Please enter a valid email address.",
      })
      return
    }

    if (!message) {
      setContactStatus({ type: "error", message: "Message is required." })
      return
    }

    if (!contactCaptcha.current) {
      setContactStatus({ type: "error", message: captchaRequiredMessage })
      return
    }

    setContactStatus({ type: "submitting" })

    try {
      await postFormJson(formPaths.contact, {
        locale: "en",
        source: {
          app: "entangled-space-web",
          route: "/en/contact",
        },
        contact: {
          name,
          email,
        },
        form: {
          message,
        },
        check: buildFormCheck(
          contactTrapRef.current?.value ?? "",
          contactInteracted.current
        ),
        captchaToken: contactCaptcha.current,
      })

      setContactName("")
      setContactEmail("")
      setContactMessage("")
      if (contactTrapRef.current) contactTrapRef.current.value = ""
      setContactStatus({
        type: "success",
        message: "Message received.",
      })
    } catch (error) {
      setContactStatus({
        type: "error",
        message:
          error instanceof Error ? error.message : "Unable to submit form",
      })
    } finally {
      contactCaptcha.current = null
      setContactCaptchaReset((n) => n + 1)
    }
  }

  if (isWhitePaperRoute) {
    return <WhitePaperPage />
  }

  return (
    <>
      <main className="min-h-screen bg-background pb-24 text-foreground sm:pb-28">
        <header className="sticky top-0 z-50 border-b border-border bg-background/96 backdrop-blur supports-[backdrop-filter]:bg-background/82">
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-5 px-6 py-4 sm:px-8">
            <a
              href="#home"
              className="flex items-center gap-3 transition-opacity hover:opacity-75"
              aria-label="Entangled Space home"
            >
              <img
                src={headerLogo}
                alt=""
                className="size-7 rounded-[4px] border border-border"
                aria-hidden="true"
              />
              <span className="text-[0.7rem] font-medium tracking-[0.24em] text-muted-foreground uppercase">
                Entangled Space
              </span>
            </a>
            <nav
              className="hidden items-center gap-1 lg:flex"
              aria-label="Primary navigation"
            >
              {inPageNavItems.map(({ id, label }) => {
                const isActive = activeSection === id

                return (
                  <a
                    key={id}
                    href={`#${id}`}
                    className={`px-2.5 py-2 text-[0.68rem] font-medium tracking-[0.14em] uppercase underline-offset-[6px] transition-colors ${
                      isActive
                        ? "text-foreground underline decoration-1"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                    aria-current={isActive ? "location" : undefined}
                  >
                    {label}
                  </a>
                )
              })}
              {pageNavItems.map(({ id, label, href }) => (
                <a
                  key={id}
                  href={href}
                  className="ml-2 border-l border-border py-2 pr-2.5 pl-4 text-[0.68rem] font-medium tracking-[0.14em] text-muted-foreground uppercase transition-colors hover:text-foreground"
                >
                  {label}
                </a>
              ))}
            </nav>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Toggle theme"
                onClick={() => setTheme(isDark ? "light" : "dark")}
              >
                {isDark ? (
                  <Sun className="size-4" />
                ) : (
                  <Moon className="size-4" />
                )}
              </Button>
              <Button
                variant="outline"
                size="icon-sm"
                className="lg:hidden"
                aria-label={
                  isMobileNavOpen ? "Close navigation" : "Open navigation"
                }
                aria-expanded={isMobileNavOpen}
                aria-controls="mobile-navigation"
                onClick={() => setIsMobileNavOpen((open) => !open)}
              >
                {isMobileNavOpen ? (
                  <X className="size-4" />
                ) : (
                  <Menu className="size-4" />
                )}
              </Button>
            </div>
          </div>
          {isMobileNavOpen && (
            <nav
              id="mobile-navigation"
              className="border-t border-border bg-white lg:hidden dark:bg-background"
              aria-label="Primary navigation"
            >
              <div className="mx-auto grid w-full max-w-6xl grid-cols-2 px-6 sm:px-8">
                {navigationSections.map((section) => {
                  const { id, label } = section
                  const isPage = "href" in section
                  const href = isPage ? section.href : `#${id}`
                  const isActive = activeSection === id

                  return (
                    <a
                      key={id}
                      href={href}
                      className={`flex items-center justify-between gap-2 border-b border-border bg-white px-4 py-3 text-sm font-medium underline-offset-[6px] odd:border-r dark:bg-background ${
                        isActive
                          ? "text-foreground underline decoration-1"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                      aria-current={isActive ? "location" : undefined}
                      onClick={() => setIsMobileNavOpen(false)}
                    >
                      <span>{label}</span>
                      {isPage && (
                        <ArrowUpRight
                          className="size-3.5 shrink-0 text-muted-foreground/70"
                          aria-hidden="true"
                        />
                      )}
                    </a>
                  )
                })}
              </div>
            </nav>
          )}
        </header>
        <HeroSection />
        <OverviewVideoSection />
        <OpeningThesisSection paragraphs={introduction} />
        <SnailFactorIntroSection paragraphs={snailFactorCopy} />
        <SnailVisualizationSection
          activeStep={activeSnailStep}
          onExplore={() => setIsSnailDrawerOpen(true)}
        />
        <ProtocolSection
          formulaBreakdown={formulaBreakdown}
          capitalReturnsNote={capitalReturnsNote}
        />
        <DesignPropertiesSection highlights={designHighlights} />
        <UseCasesSection implementationRows={implementationRows} />
        <WhatItIsSection items={whatItIs} />
        <WaitlistSection
          email={waitlistEmail}
          status={waitlistStatus}
          trapRef={waitlistTrapRef}
          captchaResetKey={waitlistCaptchaReset}
          onCaptchaToken={(token) => {
            waitlistCaptcha.current = token
          }}
          onInteract={() => {
            waitlistInteracted.current = true
          }}
          onEmailChange={(value) => {
            setWaitlistEmail(value)
            if (waitlistStatus.type !== "idle") {
              setWaitlistStatus({ type: "idle" })
            }
          }}
          onSubmit={handleWaitlistSubmit}
        />
        <FooterLinksSection onContactClick={() => setContactOpen(true)} />
      </main>
      <ContactDialog
        open={isContactOpen}
        onOpenChange={setContactOpen}
        name={contactName}
        email={contactEmail}
        message={contactMessage}
        trapRef={contactTrapRef}
        captchaResetKey={contactCaptchaReset}
        onCaptchaToken={(token) => {
          contactCaptcha.current = token
        }}
        status={contactStatus}
        onInteract={() => {
          contactInteracted.current = true
        }}
        onNameChange={(value) => {
          setContactName(value)
          if (contactStatus.type !== "idle") {
            setContactStatus({ type: "idle" })
          }
        }}
        onEmailChange={(value) => {
          setContactEmail(value)
          if (contactStatus.type !== "idle") {
            setContactStatus({ type: "idle" })
          }
        }}
        onMessageChange={(value) => {
          setContactMessage(value)
          if (contactStatus.type !== "idle") {
            setContactStatus({ type: "idle" })
          }
        }}
        onSubmit={handleContactSubmit}
      />
      <SnailKeyboardSection
        open={isSnailDrawerOpen}
        onOpenChange={setIsSnailDrawerOpen}
        onStepChange={setActiveSnailStep}
      />
    </>
  )
}

export default App
