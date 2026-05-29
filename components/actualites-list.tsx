"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { publicApi, moderatorApi } from "@/lib/api";
import { Actualite } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ActualiteFormDialog } from "@/components/actualite-form-dialog";
import { useAuth } from "@/components/auth-provider";

function CalendarIcon() {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
            <rect width="18" height="18" x="3" y="4" rx="2" ry="2" /><line x1="16" x2="16" y1="2" y2="6" /><line x1="8" x2="8" y1="2" y2="6" /><line x1="3" x2="21" y1="10" y2="10" />
        </svg>
    );
}

function ActualiteCardSkeleton() {
    return (
        <div className="rounded-2xl border border-border/60 overflow-hidden bg-card">
            <Skeleton className="w-full h-48" />
            <div className="p-5 space-y-3">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-6 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
            </div>
        </div>
    );
}

export function ActualitesList() {
    const { isModerator, token } = useAuth();
    const [actualites, setActualites] = useState<Actualite[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [formOpen, setFormOpen] = useState(false);
    const [editTarget, setEditTarget] = useState<Actualite | undefined>(undefined);
    const [deleteTarget, setDeleteTarget] = useState<Actualite | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        publicApi.getActualites()
            .then(setActualites)
            .catch(console.error)
            .finally(() => setIsLoading(false));
    }, []);

    function handleSaved(saved: Actualite) {
        setActualites((prev) => {
            const idx = prev.findIndex((a) => a.actualiteId === saved.actualiteId);
            if (idx !== -1) {
                const next = [...prev];
                next[idx] = saved;
                return next;
            }
            return [saved, ...prev];
        });
    }

    async function handleDelete() {
        if (!deleteTarget || !token) return;
        setIsDeleting(true);
        try {
            await moderatorApi.deleteActualite(deleteTarget.actualiteId, token);
            setActualites((prev) => prev.filter((a) => a.actualiteId !== deleteTarget.actualiteId));
            setDeleteTarget(null);
        } catch (err) {
            console.error(err);
        } finally {
            setIsDeleting(false);
        }
    }

    if (isLoading) {
        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, i) => <ActualiteCardSkeleton key={i} />)}
            </div>
        );
    }

    if (actualites.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-24 gap-3 text-center">
                <div className="size-14 rounded-full bg-muted flex items-center justify-center text-2xl">📰</div>
                <p className="text-muted-foreground">Aucune actualité disponible pour le moment.</p>
                {isModerator && (
                    <Button onClick={() => { setEditTarget(undefined); setFormOpen(true); }}>
                        + Ajouter une actualité
                    </Button>
                )}
                {formOpen && (
                    <ActualiteFormDialog
                        open={formOpen}
                        onClose={() => setFormOpen(false)}
                        onSaved={handleSaved}
                        existing={editTarget}
                    />
                )}
            </div>
        );
    }

    return (
        <>
            {isModerator && (
                <div className="flex justify-end mb-4">
                    <Button onClick={() => { setEditTarget(undefined); setFormOpen(true); }}>
                        + Ajouter une actualité
                    </Button>
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {actualites.map((actualite) => {
                    const date = actualite.datePublication
                        ? new Date(actualite.datePublication).toLocaleDateString("fr-FR", {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                        })
                        : null;

                    return (
                        <div key={actualite.actualiteId} className="group rounded-2xl border border-border/60 overflow-hidden bg-card hover:shadow-lg hover:shadow-black/5 hover:border-border transition-all duration-300 flex flex-col">
                            <Link href={`/actualites/${actualite.actualiteId}`} className="flex flex-col flex-1">
                                {/* Image */}
                                <div className="relative w-full h-48 bg-muted overflow-hidden">
                                    {actualite.photoUrl ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                            src={actualite.photoUrl}
                                            alt={actualite.titre}
                                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-4xl bg-gradient-to-br from-muted to-muted/40">
                                            📰
                                        </div>
                                    )}
                                    {actualite.estEnAvant && (
                                        <div className="absolute top-3 left-3">
                                            <Badge className="bg-primary/90 text-primary-foreground text-[10px] font-bold tracking-wider uppercase px-2.5 py-0.5 shadow-sm">
                                                À la une
                                            </Badge>
                                        </div>
                                    )}
                                </div>

                                {/* Content */}
                                <div className="p-5 flex flex-col gap-2.5 flex-1">
                                    {date && (
                                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                            <CalendarIcon />
                                            <span>{date}</span>
                                        </div>
                                    )}
                                    <h3 className="font-semibold text-base leading-snug line-clamp-2 group-hover:text-primary transition-colors duration-150">
                                        {actualite.titre}
                                    </h3>
                                    <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed flex-1">
                                        {actualite.contenu}
                                    </p>
                                    <span className="text-xs font-medium text-primary mt-1 group-hover:underline">
                                        Lire la suite →
                                    </span>
                                </div>
                            </Link>

                            {isModerator && (
                                <div className="flex gap-2 px-5 pb-4">
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="flex-1"
                                        onClick={() => { setEditTarget(actualite); setFormOpen(true); }}
                                    >
                                        Modifier
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="destructive"
                                        className="flex-1"
                                        onClick={() => setDeleteTarget(actualite)}
                                    >
                                        Supprimer
                                    </Button>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {formOpen && (
                <ActualiteFormDialog
                    open={formOpen}
                    onClose={() => setFormOpen(false)}
                    onSaved={handleSaved}
                    existing={editTarget}
                />
            )}

            <AlertDialog open={!!deleteTarget} onOpenChange={(v) => { if (!v) setDeleteTarget(null); }}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Supprimer l&apos;actualité ?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Cette action est irréversible. L&apos;actualité &quot;{deleteTarget?.titre}&quot; sera définitivement supprimée.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting}>Annuler</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} disabled={isDeleting} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                            {isDeleting ? "Suppression…" : "Supprimer"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
