"use client";

import { useEffect, useState } from "react";
import { parseBold } from "@/lib/utils";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { publicApi, adminApi } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import { Publication } from "@/lib/types";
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
    Calendar,
    Users,
    FileText,
    Download,
    ExternalLink,
    Trash2,
    Pencil,
    BookOpen,
    Hash,
} from "lucide-react";
import { PublicationFormDialog } from "@/components/publication-form-dialog";
import { ActualiteFormDialog } from "@/components/actualite-form-dialog";
import { Newspaper, Sparkles } from "lucide-react";

interface PublicationDetailProps {
    publicationId: string;
}

export function PublicationDetail({ publicationId }: PublicationDetailProps) {
    const router = useRouter();
    const { token, isAdmin } = useAuth();
    const [publication, setPublication] = useState<Publication | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [pdfPreviewError, setPdfPreviewError] = useState(false);
    const [editDialogOpen, setEditDialogOpen] = useState(false);
    const [newsDialogOpen, setNewsDialogOpen] = useState(false);
    const [newsInitialValues, setNewsInitialValues] = useState<{ titre: string; contenu: string } | undefined>(undefined);
    const [isGeneratingNews, setIsGeneratingNews] = useState(false);
    const [newsGenError, setNewsGenError] = useState<string | null>(null);

    useEffect(() => {
        publicApi
            .getPublicationById(publicationId)
            .then((pub) => {
                if (!pub) setNotFound(true);
                else setPublication(pub);
            })
            .catch(() => setNotFound(true))
            .finally(() => setIsLoading(false));
    }, [publicationId]);

    async function handleGenerateNews() {
        if (!token || !publication) return;
        setNewsGenError(null);
        setIsGeneratingNews(true);
        try {
            const result = await adminApi.generateNewsArticle(publication.publicationId, token);
            setNewsInitialValues({ titre: result.headline, contenu: result.article });
            setNewsDialogOpen(true);
        } catch (err: unknown) {
            setNewsGenError(err instanceof Error ? err.message : "Erreur lors de la génération.");
        } finally {
            setIsGeneratingNews(false);
        }
    }

    async function handleDelete() {
        if (!token || !publication) return;
        setIsDeleting(true);
        try {
            await adminApi.deletePublication(publication.publicationId, token);
            router.push("/publications");
        } catch {
            setIsDeleting(false);
        }
    }

    if (isLoading) return <PublicationDetailSkeleton />;

    if (notFound) {
        return (
            <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
                <FileText className="h-14 w-14 text-neutral-300" />
                <h2 className="text-2xl font-semibold text-neutral-800 dark:text-neutral-200">
                    Publication introuvable
                </h2>
                <p className="text-neutral-500 max-w-sm">
                    Cette publication n&apos;existe pas ou a été supprimée.
                </p>
                <Button asChild variant="outline" className="mt-2">
                    <Link href="/publications">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Retour aux publications
                    </Link>
                </Button>
            </div>
        );
    }

    if (!publication) return null;

    const formattedDate = publication.datePublication
        ? new Date(publication.datePublication).toLocaleDateString("fr-FR", {
            year: "numeric",
            month: "long",
            day: "numeric",
        })
        : null;

    return (
        <div className="max-w-5xl mx-auto space-y-8">
            {/* Back + Admin actions */}
            <div className="flex items-center justify-between gap-4">
                <Button asChild variant="ghost" size="sm" className="text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 -ml-2">
                    <Link href="/publications">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Publications
                    </Link>
                </Button>

                {isAdmin && (
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            className="gap-2 border-violet-500/40 text-violet-600 hover:bg-violet-50 hover:text-violet-700 dark:text-violet-400 dark:hover:bg-violet-950/40 dark:border-violet-500/30"
                            disabled={isGeneratingNews}
                            onClick={handleGenerateNews}
                        >
                            {isGeneratingNews ? (
                                <>
                                    <span className="size-3.5 rounded-full border-2 border-violet-400/40 border-t-violet-500 animate-spin" />
                                    Génération…
                                </>
                            ) : (
                                <>
                                    <Sparkles className="h-4 w-4" />
                                    <Newspaper className="h-4 w-4" />
                                    Générer une actualité
                                </>
                            )}
                        </Button>
                        <Button variant="outline" size="sm" className="gap-2" onClick={() => setEditDialogOpen(true)}>
                            <Pencil className="h-4 w-4" />
                            Modifier
                        </Button>
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button
                                    variant="destructive"
                                    size="sm"
                                    className="gap-2"
                                    disabled={isDeleting}
                                >
                                    <Trash2 className="h-4 w-4" />
                                    Supprimer
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Supprimer la publication</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        Cette action est irréversible. La publication &ldquo;
                                        {publication.titre}&rdquo; sera définitivement supprimée.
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

            {/* Hero Section */}
            <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 overflow-hidden shadow-sm">
                <div className="bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-900/60 px-8 py-10 border-b border-neutral-200 dark:border-neutral-800">
                    <div className="flex items-start gap-4">
                        <div className="rounded-xl bg-white dark:bg-neutral-800 shadow-sm p-3 shrink-0 mt-1">
                            <BookOpen className="h-7 w-7 text-neutral-700 dark:text-neutral-300" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <h1 className="text-2xl sm:text-3xl font-bold leading-tight text-neutral-900 dark:text-neutral-100 mb-4">
                                {publication.titre}
                            </h1>
                            <div className="flex flex-wrap gap-4 text-sm text-neutral-500">
                                {formattedDate && (
                                    <span className="flex items-center gap-1.5">
                                        <Calendar className="h-4 w-4" />
                                        {formattedDate}
                                    </span>
                                )}
                                {publication.doi && (
                                    <span className="flex items-center gap-1.5 font-mono">
                                        <Hash className="h-4 w-4" />
                                        {publication.doi}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="px-8 py-6 space-y-6">
                    {/* Authors */}
                    {publication.authors.length > 0 && (
                        <div>
                            <div className="flex items-center gap-2 text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-3">
                                <Users className="h-3.5 w-3.5" />
                                Auteurs
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {publication.authors.map((a) => (
                                    <Link
                                        key={a.researcherId}
                                        href={`/chercheurs/${a.researcherId}`}
                                        className="inline-flex"
                                    >
                                        <Badge
                                            variant="secondary"
                                            className="px-3 py-1.5 text-sm bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 border-0 cursor-pointer hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                                        >
                                            {a.name}
                                        </Badge>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Abstract */}
                    {publication.resume && (
                        <>
                            <Separator />
                            <div>
                                <div className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-3">
                                    Résumé
                                </div>
                                <p className="text-neutral-700 dark:text-neutral-300 leading-relaxed text-[15px]">
                                    {parseBold(publication.resume).map((seg, i) =>
                                        seg.bold ? <strong key={i}>{seg.text}</strong> : seg.text
                                    )}
                                </p>
                            </div>
                        </>
                    )}

                    {/* PDF Actions */}
                    {publication.pdfUrl && (
                        <>
                            <Separator />
                            <div className="flex flex-col sm:flex-row gap-3">
                                <Button
                                    asChild
                                    className="gap-2 bg-neutral-900 hover:bg-neutral-700 dark:bg-neutral-100 dark:hover:bg-neutral-300 dark:text-neutral-900"
                                >
                                    <a href={publication.pdfUrl} download target="_blank" rel="noopener noreferrer">
                                        <Download className="h-4 w-4" />
                                        Télécharger le PDF
                                    </a>
                                </Button>
                                <Button asChild variant="outline" className="gap-2">
                                    <a href={publication.pdfUrl} target="_blank" rel="noopener noreferrer">
                                        <ExternalLink className="h-4 w-4" />
                                        Ouvrir dans un nouvel onglet
                                    </a>
                                </Button>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* PDF Preview */}
            {publication.pdfUrl && !pdfPreviewError && (
                <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 overflow-hidden shadow-sm">
                    <div className="px-6 py-4 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm font-medium text-neutral-700 dark:text-neutral-300">
                            <FileText className="h-4 w-4 text-neutral-400" />
                            Aperçu du document
                        </div>
                        <Button asChild variant="ghost" size="sm" className="gap-1.5 text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200">
                            <a href={publication.pdfUrl} target="_blank" rel="noopener noreferrer">
                                <ExternalLink className="h-3.5 w-3.5" />
                                Plein écran
                            </a>
                        </Button>
                    </div>
                    <div className="relative w-full bg-neutral-100 dark:bg-neutral-900" style={{ height: "75vh" }}>
                        <iframe
                            src={`${publication.pdfUrl}#toolbar=0&navpanes=0&scrollbar=1`}
                            className="w-full h-full"
                            title={publication.titre}
                            onError={() => setPdfPreviewError(true)}
                        />
                    </div>
                </div>
            )}

            {/* Fallback when PDF can't preview */}
            {publication.pdfUrl && pdfPreviewError && (
                <div className="rounded-2xl border border-dashed border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50 p-10 text-center space-y-3">
                    <FileText className="mx-auto h-10 w-10 text-neutral-300" />
                    <p className="text-neutral-500 text-sm">
                        L&apos;aperçu du PDF n&apos;est pas disponible dans ce navigateur.
                    </p>
                    <Button asChild variant="outline" className="gap-2">
                        <a href={publication.pdfUrl} target="_blank" rel="noopener noreferrer">
                            <Download className="h-4 w-4" />
                            Télécharger le document
                        </a>
                    </Button>
                </div>
            )}

            {publication && (
                <PublicationFormDialog
                    open={editDialogOpen}
                    onClose={() => setEditDialogOpen(false)}
                    onSaved={(saved) => setPublication(saved)}
                    existing={publication}
                />
            )}

            {newsGenError && (
                <div className="flex items-start gap-2 rounded-md bg-destructive/10 border border-destructive/20 px-3 py-2.5 max-w-5xl mx-auto">
                    <span className="text-destructive text-xs leading-relaxed">{newsGenError}</span>
                </div>
            )}

            <ActualiteFormDialog
                open={newsDialogOpen}
                onClose={() => { setNewsDialogOpen(false); setNewsInitialValues(undefined); }}
                onSaved={() => { setNewsDialogOpen(false); setNewsInitialValues(undefined); }}
                initialValues={newsInitialValues}
            />
        </div>
    );
}

function PublicationDetailSkeleton() {
    return (
        <div className="max-w-5xl mx-auto space-y-8">
            <Skeleton className="h-9 w-36" />
            <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
                <div className="px-8 py-10 bg-neutral-50 dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800 space-y-4">
                    <Skeleton className="h-8 w-3/4" />
                    <Skeleton className="h-8 w-1/2" />
                    <div className="flex gap-4">
                        <Skeleton className="h-5 w-32" />
                        <Skeleton className="h-5 w-24" />
                    </div>
                </div>
                <div className="px-8 py-6 space-y-4">
                    <div className="flex gap-2">
                        <Skeleton className="h-7 w-24 rounded-full" />
                        <Skeleton className="h-7 w-20 rounded-full" />
                    </div>
                    <Skeleton className="h-px w-full" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-5/6" />
                    <Skeleton className="h-4 w-4/6" />
                </div>
            </div>
            <Skeleton className="w-full rounded-2xl" style={{ height: "75vh" }} />
        </div>
    );
}
