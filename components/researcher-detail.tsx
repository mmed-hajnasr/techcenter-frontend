"use client";

import { useEffect, useState } from "react";
import { parseBold } from "@/lib/utils";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { publicApi, adminApi } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import { Researcher, Publication } from "@/lib/types";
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
import {
    ArrowLeft,
    BookOpen,
    Calendar,
    FileText,
    UserCircle2,
    Pencil,
    Trash2,
    ArrowRight,
    FileDown,
    Hash,
} from "lucide-react";
import { ResearcherFormDialog } from "@/components/researcher-form-dialog";

interface ResearcherDetailProps {
    researcherId: string;
}

export function ResearcherDetail({ researcherId }: ResearcherDetailProps) {
    const router = useRouter();
    const { token, isAdmin } = useAuth();
    const [researcher, setResearcher] = useState<Researcher | null>(null);
    const [publications, setPublications] = useState<Publication[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [editDialogOpen, setEditDialogOpen] = useState(false);

    useEffect(() => {
        Promise.all([
            publicApi.getResearcherById(researcherId),
            publicApi.getPublications(),
        ])
            .then(([res, pubs]) => {
                if (!res) { setNotFound(true); return; }
                setResearcher(res);
                setPublications(
                    pubs.filter((p) => p.authors.some((a) => a.researcherId === researcherId))
                );
            })
            .catch(() => setNotFound(true))
            .finally(() => setIsLoading(false));
    }, [researcherId]);

    async function handleDelete() {
        if (!token || !researcher) return;
        setIsDeleting(true);
        try {
            await adminApi.deleteResearcher(researcher.researcherId, token);
            router.push("/chercheurs");
        } catch {
            setIsDeleting(false);
        }
    }

    if (isLoading) return <ResearcherDetailSkeleton />;

    if (notFound) {
        return (
            <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
                <UserCircle2 className="h-14 w-14 text-neutral-300" />
                <h2 className="text-2xl font-semibold text-neutral-800 dark:text-neutral-200">
                    Chercheur introuvable
                </h2>
                <p className="text-neutral-500 max-w-sm">
                    Ce chercheur n&apos;existe pas ou a été supprimé.
                </p>
                <Button asChild variant="outline" className="mt-2">
                    <Link href="/chercheurs">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Retour aux chercheurs
                    </Link>
                </Button>
            </div>
        );
    }

    if (!researcher) return null;

    const joinedDate = researcher.createdAt
        ? new Date(researcher.createdAt).toLocaleDateString("fr-FR", {
            year: "numeric",
            month: "long",
        })
        : null;

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            {/* Back + Admin actions */}
            <div className="flex items-center justify-between gap-4">
                <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 -ml-2"
                >
                    <Link href="/chercheurs">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Chercheurs
                    </Link>
                </Button>

                {isAdmin && (
                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" className="gap-2" onClick={() => setEditDialogOpen(true)}>
                            <Pencil className="h-4 w-4" />
                            Modifier
                        </Button>
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="destructive" size="sm" className="gap-2" disabled={isDeleting}>
                                    <Trash2 className="h-4 w-4" />
                                    Supprimer
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Supprimer le chercheur</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        Cette action est irréversible. Le chercheur &ldquo;{researcher.name}&rdquo; sera définitivement supprimé.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Annuler</AlertDialogCancel>
                                    <AlertDialogAction
                                        onClick={handleDelete}
                                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                    >
                                        Supprimer
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                )}
            </div>

            {/* Profile card */}
            <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 overflow-hidden shadow-sm">
                {/* Cover + avatar */}
                <div className="relative h-36 bg-gradient-to-br from-neutral-100 to-neutral-200 dark:from-neutral-800 dark:to-neutral-900">
                    <div className="absolute -bottom-12 left-8">
                        <div className="relative h-24 w-24 rounded-2xl border-4 border-white dark:border-neutral-950 overflow-hidden bg-neutral-100 dark:bg-neutral-800 shadow-md">
                            {researcher.photoUrl ? (
                                <Image
                                    src={researcher.photoUrl}
                                    alt={researcher.name}
                                    fill
                                    unoptimized
                                    className="object-cover"
                                    sizes="96px"
                                />
                            ) : (
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <UserCircle2 className="h-12 w-12 text-neutral-300 dark:text-neutral-600" />
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="pt-16 px-8 pb-8 space-y-5">
                    <div>
                        <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                            {researcher.name}
                        </h1>
                        {joinedDate && (
                            <p className="flex items-center gap-1.5 text-sm text-neutral-400 mt-1">
                                <Calendar className="h-3.5 w-3.5" />
                                Membre depuis {joinedDate}
                            </p>
                        )}
                    </div>

                    {/* Domains */}
                    {researcher.domains.length > 0 && (
                        <div>
                            <div className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                                <BookOpen className="h-3.5 w-3.5" />
                                Domaines de recherche
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {researcher.domains.map((d) => (
                                    <Badge
                                        key={d.domainId}
                                        variant="secondary"
                                        className="px-3 py-1.5 text-sm bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 border-0"
                                    >
                                        {d.name}
                                    </Badge>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Bio */}
                    {researcher.biographie && (
                        <>
                            <Separator />
                            <div>
                                <div className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-2.5">
                                    Biographie
                                </div>
                                <p className="text-neutral-700 dark:text-neutral-300 leading-relaxed text-[15px]">
                                    {parseBold(researcher.biographie).map((seg, i) =>
                                        seg.bold ? <strong key={i}>{seg.text}</strong> : seg.text
                                    )}
                                </p>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Publications */}
            {publications.length > 0 && (
                <div className="space-y-4">
                    <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                        <FileText className="h-5 w-5 text-neutral-400" />
                        Publications ({publications.length})
                    </h2>
                    <div className="flex flex-col divide-y divide-neutral-100 dark:divide-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 overflow-hidden">
                        {publications.map((pub) => (
                            <ResearcherPublicationRow key={pub.publicationId} pub={pub} />
                        ))}
                    </div>
                </div>
            )}

            {researcher && (
                <ResearcherFormDialog
                    open={editDialogOpen}
                    onClose={() => setEditDialogOpen(false)}
                    onSaved={(saved) => setResearcher(saved)}
                    existing={researcher}
                />
            )}
        </div>
    );
}

function ResearcherPublicationRow({ pub }: { pub: Publication }) {
    const formattedDate = pub.datePublication
        ? new Date(pub.datePublication).toLocaleDateString("fr-FR", {
            year: "numeric",
            month: "short",
            day: "numeric",
        })
        : null;

    return (
        <Link
            href={`/publications/${pub.publicationId}`}
            className="group flex items-start gap-4 px-5 py-4 hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition-colors focus:outline-none focus-visible:bg-neutral-50 dark:focus-visible:bg-neutral-900/50"
        >
            <div className="rounded-lg bg-neutral-100 dark:bg-neutral-800 p-2.5 shrink-0 mt-0.5">
                <FileText className="h-4 w-4 text-neutral-500 dark:text-neutral-400" />
            </div>

            <div className="flex-1 min-w-0 flex flex-col gap-1">
                <h3 className="font-semibold text-[15px] leading-snug text-neutral-900 dark:text-neutral-100 line-clamp-1 group-hover:text-neutral-700 dark:group-hover:text-neutral-300 transition-colors">
                    {pub.titre}
                </h3>
                {pub.resume && (
                    <p className="text-sm text-neutral-500 dark:text-neutral-400 line-clamp-1 leading-relaxed">
                        {parseBold(pub.resume).map((seg, i) =>
                            seg.bold ? <strong key={i}>{seg.text}</strong> : seg.text
                        )}
                    </p>
                )}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-0.5">
                    {formattedDate && (
                        <span className="flex items-center gap-1 text-xs text-neutral-400">
                            <Calendar className="h-3 w-3" />
                            {formattedDate}
                        </span>
                    )}
                    {pub.doi && (
                        <span className="flex items-center gap-1 text-xs text-neutral-400 font-mono">
                            <Hash className="h-3 w-3" />
                            {pub.doi}
                        </span>
                    )}
                </div>
            </div>

            <div className="flex items-center gap-3 shrink-0 self-center">
                {pub.pdfUrl && (
                    <span className="hidden sm:flex items-center gap-1 text-[11px] font-medium text-neutral-400 bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-full px-2 py-0.5">
                        <FileDown className="h-3 w-3" />
                        PDF
                    </span>
                )}
                <ArrowRight className="h-4 w-4 text-neutral-300 group-hover:text-neutral-500 dark:group-hover:text-neutral-400 transition-all group-hover:translate-x-0.5" />
            </div>
        </Link>
    );
}

function ResearcherDetailSkeleton() {
    return (
        <div className="max-w-4xl mx-auto space-y-8">
            <Skeleton className="h-9 w-36" />
            <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
                <Skeleton className="h-36 w-full rounded-none" />
                <div className="pt-16 px-8 pb-8 space-y-5">
                    <div className="space-y-2">
                        <Skeleton className="h-7 w-48" />
                        <Skeleton className="h-4 w-36" />
                    </div>
                    <div className="flex gap-2">
                        <Skeleton className="h-8 w-28 rounded-full" />
                        <Skeleton className="h-8 w-24 rounded-full" />
                    </div>
                    <Skeleton className="h-px w-full" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-5/6" />
                    <Skeleton className="h-4 w-3/4" />
                </div>
            </div>
        </div>
    );
}
