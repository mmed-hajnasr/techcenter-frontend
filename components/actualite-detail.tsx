"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { publicApi, moderatorApi } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import { Actualite } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ActualiteFormDialog } from "@/components/actualite-form-dialog";

function ArrowLeftIcon() {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4">
            <path d="m12 19-7-7 7-7" /><path d="M19 12H5" />
        </svg>
    );
}

function CalendarIcon() {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4">
            <rect width="18" height="18" x="3" y="4" rx="2" ry="2" /><line x1="16" x2="16" y1="2" y2="6" /><line x1="8" x2="8" y1="2" y2="6" /><line x1="3" x2="21" y1="10" y2="10" />
        </svg>
    );
}

function PencilIcon() {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4">
            <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /><path d="m15 5 4 4" />
        </svg>
    );
}

function TrashIcon() {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4">
            <path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
        </svg>
    );
}

function ActualiteDetailSkeleton() {
    return (
        <div className="max-w-3xl mx-auto space-y-6">
            <Skeleton className="h-8 w-24" />
            <Skeleton className="w-full h-72 rounded-2xl" />
            <div className="space-y-4">
                <Skeleton className="h-10 w-3/4" />
                <Skeleton className="h-4 w-32" />
                <Separator />
                <div className="space-y-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-5/6" />
                    <Skeleton className="h-4 w-3/4" />
                </div>
            </div>
        </div>
    );
}

interface ActualiteDetailProps {
    actualiteId: string;
}

export function ActualiteDetail({ actualiteId }: ActualiteDetailProps) {
    const router = useRouter();
    const { token, isModerator } = useAuth();
    const [actualite, setActualite] = useState<Actualite | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [editOpen, setEditOpen] = useState(false);

    const canManage = isModerator;

    useEffect(() => {
        publicApi.getActualiteById(actualiteId)
            .then((a) => {
                if (!a) setNotFound(true);
                else setActualite(a);
            })
            .catch(() => setNotFound(true))
            .finally(() => setIsLoading(false));
    }, [actualiteId]);

    async function handleDelete() {
        if (!token || !actualite) return;
        setIsDeleting(true);
        try {
            await moderatorApi.deleteActualite(actualite.actualiteId, token);
            router.push("/actualites");
        } catch {
            setIsDeleting(false);
        }
    }

    if (isLoading) return <ActualiteDetailSkeleton />;

    if (notFound || !actualite) {
        return (
            <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
                <div className="size-14 rounded-full bg-muted flex items-center justify-center text-2xl">📰</div>
                <h2 className="text-2xl font-semibold">Actualité introuvable</h2>
                <p className="text-muted-foreground max-w-sm">
                    Cette actualité n&apos;existe pas ou a été supprimée.
                </p>
                <Button asChild variant="outline" className="mt-2">
                    <Link href="/actualites">
                        <ArrowLeftIcon />
                        Retour aux actualités
                    </Link>
                </Button>
            </div>
        );
    }

    const formattedDate = actualite.datePublication
        ? new Date(actualite.datePublication).toLocaleDateString("fr-FR", {
            year: "numeric",
            month: "long",
            day: "numeric",
        })
        : null;

    return (
        <div className="max-w-3xl mx-auto">
            {/* Back + actions */}
            <div className="flex items-center justify-between mb-6">
                <Button asChild variant="ghost" size="sm" className="gap-1.5 -ml-2 text-muted-foreground hover:text-foreground">
                    <Link href="/actualites">
                        <ArrowLeftIcon />
                        Actualités
                    </Link>
                </Button>

                {canManage && (
                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setEditOpen(true)}>
                            <PencilIcon />
                            Modifier
                        </Button>
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="destructive" size="sm" className="gap-1.5" disabled={isDeleting}>
                                    <TrashIcon />
                                    {isDeleting ? "Suppression…" : "Supprimer"}
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Supprimer cette actualité ?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        Cette action est irréversible. L&apos;actualité &ldquo;{actualite.titre}&rdquo; sera définitivement supprimée.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Annuler</AlertDialogCancel>
                                    <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                        Supprimer
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                )}
            </div>

            {/* Hero image */}
            {actualite.photoUrl && (
                <div className="w-full h-72 sm:h-96 rounded-2xl overflow-hidden mb-8 bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={actualite.photoUrl}
                        alt={actualite.titre}
                        className="w-full h-full object-cover"
                    />
                </div>
            )}

            {/* Meta */}
            <div className="flex flex-wrap items-center gap-3 mb-4">
                {actualite.estEnAvant && (
                    <Badge className="bg-primary/10 text-primary border-primary/20 text-[11px] font-bold tracking-wider uppercase">
                        À la une
                    </Badge>
                )}
                {formattedDate && (
                    <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <CalendarIcon />
                        <span>{formattedDate}</span>
                    </div>
                )}
            </div>

            {/* Title */}
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight mb-6">
                {actualite.titre}
            </h1>

            <Separator className="mb-8" />

            {/* Body */}
            <div className="prose prose-neutral dark:prose-invert max-w-none text-base leading-relaxed whitespace-pre-wrap text-foreground/90">
                {actualite.contenu}
            </div>

            {editOpen && (
                <ActualiteFormDialog
                    open={editOpen}
                    onClose={() => setEditOpen(false)}
                    onSaved={(updated) => { setActualite(updated); setEditOpen(false); }}
                    existing={actualite}
                />
            )}
        </div>
    );
}
