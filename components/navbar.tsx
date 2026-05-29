"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { useEffect, useState } from "react"

import { useAuth } from "@/components/auth-provider"
import { Button } from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const NAV_LINKS = [
    { href: "/", label: "Accueil", exact: true },
    { href: "/actualites", label: "Actualités", exact: false },
    { href: "/publications", label: "Publications", exact: false },
    { href: "/chercheurs", label: "Chercheurs", exact: false },
]

function SunIcon() {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2" /><path d="M12 20v2" />
            <path d="m4.93 4.93 1.41 1.41" /><path d="m17.66 17.66 1.41 1.41" />
            <path d="M2 12h2" /><path d="M20 12h2" />
            <path d="m6.34 17.66-1.41 1.41" /><path d="m19.07 4.93-1.41 1.41" />
        </svg>
    )
}

function MoonIcon() {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden="true">
            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
    )
}

function MenuIcon() {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-5">
            <line x1="4" y1="6" x2="20" y2="6" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="18" x2="20" y2="18" />
        </svg>
    )
}

function CloseIcon() {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-5">
            <path d="M18 6 6 18" /><path d="m6 6 12 12" />
        </svg>
    )
}

export function Navbar() {
    const router = useRouter()
    const pathname = usePathname()
    const { theme, setTheme } = useTheme()
    const { user, logout, isLoading, isAdmin } = useAuth()
    const [scrolled, setScrolled] = useState(false)
    const [mobileOpen, setMobileOpen] = useState(false)
    const [mounted, setMounted] = useState(false)

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 10)
        window.addEventListener("scroll", onScroll, { passive: true })
        return () => window.removeEventListener("scroll", onScroll)
    }, [])

    useEffect(() => { setMounted(true) }, [])

    // eslint-disable-next-line react-hooks/set-state-in-effect
    useEffect(() => { setMobileOpen(false) }, [pathname])

    function onLogout() {
        logout()
        router.push("/")
    }

    function isActive(href: string, exact: boolean) {
        return exact ? pathname === href : pathname.startsWith(href)
    }

    return (
        <header
            className={`sticky top-0 z-50 w-full transition-all duration-300 ${scrolled
                ? "bg-background/80 backdrop-blur-xl border-b border-border/60 shadow-sm"
                : "bg-background/60 backdrop-blur-md border-b border-transparent"
                }`}
        >
            <div className="container mx-auto flex h-16 items-center justify-between px-4">
                {/* Logo */}
                <Link
                    href="/"
                    className="group flex items-center gap-2 shrink-0"
                >
                    <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground text-xs font-bold tracking-tight transition-transform duration-200 group-hover:scale-110">
                        TC
                    </span>
                    <span className="text-sm font-semibold tracking-tight transition-colors group-hover:text-primary">
                        Techcenter
                    </span>
                </Link>

                {/* Desktop nav */}
                <nav className="hidden sm:flex items-center gap-0.5 rounded-full border border-border/60 bg-muted/40 px-1.5 py-1 backdrop-blur-sm">
                    {NAV_LINKS.map(({ href, label, exact }) => {
                        const active = isActive(href, exact)
                        return (
                            <Link
                                key={href}
                                href={href}
                                className={`relative text-sm px-4 py-1.5 rounded-full font-medium transition-all duration-200 ${active
                                    ? "text-foreground bg-background shadow-sm"
                                    : "text-muted-foreground hover:text-foreground hover:bg-background/60"
                                    }`}
                            >
                                {label}
                            </Link>
                        )
                    })}
                    {isAdmin && (
                        <Link
                            href="/domains"
                            className={`relative text-sm px-4 py-1.5 rounded-full font-medium transition-all duration-200 ${isActive("/domains", false)
                                ? "text-foreground bg-background shadow-sm"
                                : "text-muted-foreground hover:text-foreground hover:bg-background/60"
                                }`}
                        >
                            Domaines
                        </Link>
                    )}
                </nav>

                {/* Right controls */}
                <div className="flex items-center gap-1.5">
                    {/* Theme toggle */}
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Toggle theme"
                        className="rounded-full size-9"
                        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                    >
                        <span className="transition-transform duration-300" style={{ display: "contents" }}>
                            {mounted && (theme === "dark" ? <SunIcon /> : <MoonIcon />)}
                        </span>
                        <span className="sr-only">Toggle theme</span>
                    </Button>

                    {/* User menu */}
                    {isLoading ? (
                        <div className="h-8 w-20 rounded-full bg-muted animate-pulse" />
                    ) : user ? (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <button className="flex items-center gap-2 rounded-full border border-border/60 bg-muted/40 px-3 py-1.5 text-sm font-medium hover:bg-muted/80 transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring">
                                    <span className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                                        {user.username.charAt(0).toUpperCase()}
                                    </span>
                                    {user.username}
                                </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48 min-w-48">
                                <DropdownMenuLabel className="text-xs text-muted-foreground font-normal">{user.email}</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem asChild>
                                    <Link href="/settings">Paramètres</Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={onLogout} variant="destructive">
                                    Déconnexion
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    ) : (
                        <div className="hidden sm:flex items-center gap-1.5">
                            <Button asChild variant="ghost" size="sm" className="rounded-full">
                                <Link href="/login">Connexion</Link>
                            </Button>
                            <Button asChild size="sm" className="rounded-full">
                                <Link href="/signup">S&apos;inscrire</Link>
                            </Button>
                        </div>
                    )}

                    {/* Mobile menu toggle */}
                    <button
                        className="sm:hidden flex items-center justify-center size-9 rounded-full hover:bg-muted/60 transition-colors"
                        onClick={() => setMobileOpen((v) => !v)}
                        aria-label="Toggle menu"
                    >
                        {mobileOpen ? <CloseIcon /> : <MenuIcon />}
                    </button>
                </div>
            </div>

            {/* Mobile menu */}
            <div
                className={`sm:hidden overflow-hidden transition-all duration-300 ease-in-out ${mobileOpen ? "max-h-64 opacity-100" : "max-h-0 opacity-0"
                    }`}
            >
                <div className="container mx-auto px-4 pb-4 flex flex-col gap-1 border-t border-border/40 pt-3">
                    {NAV_LINKS.map(({ href, label, exact }) => {
                        const active = isActive(href, exact)
                        return (
                            <Link
                                key={href}
                                href={href}
                                className={`text-sm px-4 py-2.5 rounded-xl font-medium transition-all duration-150 ${active
                                    ? "bg-primary/10 text-primary"
                                    : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                                    }`}
                            >
                                {label}
                            </Link>
                        )
                    })}
                    {isAdmin && (
                        <Link
                            href="/domains"
                            className={`text-sm px-4 py-2.5 rounded-xl font-medium transition-all duration-150 ${isActive("/domains", false)
                                ? "bg-primary/10 text-primary"
                                : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                                }`}
                        >
                            Domaines
                        </Link>
                    )}
                    {!user && (
                        <div className="flex gap-2 pt-2">
                            <Button asChild variant="outline" size="sm" className="flex-1 rounded-xl">
                                <Link href="/login">Connexion</Link>
                            </Button>
                            <Button asChild size="sm" className="flex-1 rounded-xl">
                                <Link href="/signup">S&apos;inscrire</Link>
                            </Button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    )
}