"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Autoplay from "embla-carousel-autoplay";
import { publicApi } from "@/lib/api";
import { Actualite } from "@/lib/types";
import { Carousel, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import type { CarouselApi } from "@/components/ui/carousel";

function ChevronLeft() {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="size-5">
            <path d="m15 18-6-6 6-6" />
        </svg>
    );
}

function ChevronRight() {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="size-5">
            <path d="m9 18 6-6-6-6" />
        </svg>
    );
}

export function ActualitesCarousel() {
    const [actualites, setActualites] = useState<Actualite[]>([]);
    const [api, setApi] = useState<CarouselApi>();
    const [current, setCurrent] = useState(0);
    const [isHovered, setIsHovered] = useState(false);
    const plugin = useMemo(() => Autoplay({ delay: 5000, stopOnInteraction: false }), []);

    useEffect(() => {
        publicApi.getActualites()
            .then(data => setActualites(data))
            .catch(console.error);
    }, []);

    useEffect(() => {
        if (!api) return;
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setCurrent(api.selectedScrollSnap());
        api.on("select", () => setCurrent(api.selectedScrollSnap()));
    }, [api]);

    const scrollTo = useCallback((i: number) => api?.scrollTo(i), [api]);
    const scrollPrev = useCallback(() => api?.scrollPrev(), [api]);
    const scrollNext = useCallback(() => api?.scrollNext(), [api]);

    const featured = actualites.filter(a => a.estEnAvant);

    if (featured.length === 0) {
        return (
            <div className="w-full h-[60vh] bg-gradient-to-br from-muted/60 to-muted animate-pulse flex flex-col items-center justify-center gap-3">
                <div className="size-10 rounded-full border-2 border-muted-foreground/20 border-t-muted-foreground/60 animate-spin" />
                <span className="text-sm text-muted-foreground">Chargement des actualités…</span>
            </div>
        );
    }

    return (
        <div
            className="w-full relative overflow-hidden"
            onMouseEnter={() => { setIsHovered(true); plugin.stop(); }}
            onMouseLeave={() => { setIsHovered(false); plugin.reset(); }}
        >
            <Carousel
                setApi={setApi}
                plugins={[plugin]}
                opts={{ loop: true }}
                className="w-full"
            >
                <CarouselContent className="m-0">
                    {featured.map((actualite) => (
                        <CarouselItem key={actualite.actualiteId} className="p-0">
                            <Link
                                href={`/actualites/${actualite.actualiteId}`}
                                className="block relative w-full h-[60vh] min-h-[420px] flex items-end bg-black overflow-hidden group/slide focus:outline-none"
                            >
                                {/* Background image with parallax-like scale on hover */}
                                {actualite.photoUrl && (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={actualite.photoUrl}
                                        alt={actualite.titre}
                                        className={`absolute inset-0 w-full h-full object-cover transition-transform duration-[1200ms] ease-out ${isHovered ? "scale-105" : "scale-100"
                                            }`}
                                    />
                                )}

                                {/* Multi-layer gradient for depth */}
                                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
                                <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-transparent" />

                                {/* Content */}
                                <div className="relative z-10 w-full max-w-5xl mx-auto px-6 lg:px-10 pb-16 sm:pb-20">
                                    {/* Title */}
                                    <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-4 tracking-tight leading-[1.1] max-w-3xl [text-shadow:0_2px_20px_rgba(0,0,0,0.4)]">
                                        {actualite.titre}
                                    </h2>

                                    {/* Description */}
                                    <p className="text-sm sm:text-base text-white/70 max-w-xl leading-relaxed line-clamp-2">
                                        {actualite.contenu}
                                    </p>
                                </div>
                            </Link>
                        </CarouselItem>
                    ))}
                </CarouselContent>
            </Carousel>

            {/* Navigation arrows */}
            <button
                onClick={scrollPrev}
                aria-label="Précédent"
                className="absolute left-4 lg:left-8 top-1/2 -translate-y-1/2 z-20 flex items-center justify-center size-11 rounded-full bg-white/10 hover:bg-white/25 border border-white/20 text-white backdrop-blur-md transition-all duration-200 hover:scale-110 active:scale-95"
            >
                <ChevronLeft />
            </button>
            <button
                onClick={scrollNext}
                aria-label="Suivant"
                className="absolute right-4 lg:right-8 top-1/2 -translate-y-1/2 z-20 flex items-center justify-center size-11 rounded-full bg-white/10 hover:bg-white/25 border border-white/20 text-white backdrop-blur-md transition-all duration-200 hover:scale-110 active:scale-95"
            >
                <ChevronRight />
            </button>

            {/* Dots indicator */}
            <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
                {featured.map((_, i) => (
                    <button
                        key={i}
                        onClick={() => scrollTo(i)}
                        aria-label={`Aller à la diapositive ${i + 1}`}
                        className={`rounded-full border border-white/30 transition-all duration-300 ${i === current
                            ? "w-6 h-2 bg-white"
                            : "w-2 h-2 bg-white/40 hover:bg-white/70"
                            }`}
                    />
                ))}
            </div>

            {/* Progress bar */}
            {featured.length > 1 && (
                <div className="absolute bottom-0 left-0 right-0 z-20 h-0.5 bg-white/10">
                    <div
                        className="h-full bg-white/60 transition-all duration-300"
                        style={{ width: `${((current + 1) / featured.length) * 100}%` }}
                    />
                </div>
            )}
        </div>
    );
}


