"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { publicApi, adminApi } from "@/lib/api";
import { Publication, Domain, Researcher } from "@/lib/types";
import { useAuth } from "@/components/auth-provider";
import { PublicationFormDialog } from "@/components/publication-form-dialog";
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
import {
    Search, FileText, Calendar, Users, Bookmark, FileDown,
    X, Check, ChevronsUpDown, LayoutGrid, LayoutList, ArrowRight, Hash, Plus, Pencil, Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type ViewMode = "grid" | "list";

export function PublicationsList() {
    const { isAdmin, token } = useAuth();
    const [publications, setPublications] = useState<Publication[]>([]);
    const [domains, setDomains] = useState<Domain[]>([]);
    const [researchers, setResearchers] = useState<Researcher[]>([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedDomains, setSelectedDomains] = useState<Set<string>>(new Set());
    const [isLoading, setIsLoading] = useState(true);
    const [viewMode, setViewMode] = useState<ViewMode>("grid");

    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingPublication, setEditingPublication] = useState<Publication | undefined>(undefined);
    const [deleteTarget, setDeleteTarget] = useState<Publication | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        Promise.all([
            publicApi.getPublications(),
            publicApi.getDomains(),
            publicApi.getResearchers(),
        ])
            .then(([pubs, doms, res]) => {
                setPublications(pubs);
                setDomains(doms);
                setResearchers(res);
            })
            .catch(console.error)
            .finally(() => setIsLoading(false));
    }, []);

    const toggleDomain = (domainId: string) => {
        const next = new Set(selectedDomains);
        if (next.has(domainId)) next.delete(domainId);
        else next.add(domainId);
        setSelectedDomains(next);
    };

    function handleSaved(saved: Publication) {
        setPublications((prev) => {
            const idx = prev.findIndex((p) => p.publicationId === saved.publicationId);
            if (idx >= 0) { const next = [...prev]; next[idx] = saved; return next; }
            return [saved, ...prev];
        });
    }

    async function handleDelete() {
        if (!deleteTarget || !token) return;
        setIsDeleting(true);
        try {
            await adminApi.deletePublication(deleteTarget.publicationId, token);
            setPublications((prev) => prev.filter((p) => p.publicationId !== deleteTarget.publicationId));
            setDeleteTarget(null);
        } catch {
            // keep dialog open
        } finally {
            setIsDeleting(false);
        }
    }

    const filteredPublications = publications.filter((pub) => {
        const matchesSearch =
            pub.titre.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (pub.resume && pub.resume.toLowerCase().includes(searchTerm.toLowerCase())) ||
            pub.authors.some((a) => a.name.toLowerCase().includes(searchTerm.toLowerCase()));

        let matchesDomain = true;
        if (selectedDomains.size > 0) {
            const pubDomainIds = new Set<string>();
            pub.authors.forEach((author) => {
                const r = researchers.find((r) => r.researcherId === author.researcherId);
                r?.domains.forEach((d) => pubDomainIds.add(d.domainId));
            });
            matchesDomain = Array.from(selectedDomains).every((id) => pubDomainIds.has(id));
        }

        return matchesSearch && matchesDomain;
    });

    if (isLoading) {
        return (
            <div className="w-full py-16 flex flex-col items-center justify-center gap-4">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-neutral-900 dark:border-neutral-100" />
                <p className="text-sm text-neutral-500">Chargement des publications...</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-8">
            {isAdmin && (
                <div className="flex justify-end">
                    <Button onClick={() => { setEditingPublication(undefined); setDialogOpen(true); }}>
                        <Plus className="mr-2 h-4 w-4" />
                        Ajouter une publication
                    </Button>
                </div>
            )}

            {/* Toolbar */}
            <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400 pointer-events-none" />
                        <Input
                            type="text"
                            placeholder="Rechercher par titre, auteur ou mot-clé…"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-9 h-10 bg-white dark:bg-neutral-950 border-neutral-200 dark:border-neutral-800"
                        />
                    </div>

                    {domains.length > 0 && (
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button
                                    variant="outline"
                                    className={cn(
                                        "h-10 gap-2 border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 font-normal shrink-0",
                                        selectedDomains.size > 0 && "border-neutral-500 dark:border-neutral-500"
                                    )}
                                >
                                    <Bookmark className="h-4 w-4 text-neutral-500" />
                                    <span className="hidden sm:inline text-neutral-600 dark:text-neutral-300">
                                        {selectedDomains.size > 0
                                            ? `${selectedDomains.size} domaine${selectedDomains.size > 1 ? "s" : ""}`
                                            : "Domaines"}
                                    </span>
                                    <ChevronsUpDown className="h-3.5 w-3.5 opacity-50" />
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-72 p-0" align="end">
                                <Command>
                                    <CommandInput placeholder="Rechercher…" />
                                    <CommandList>
                                        <CommandEmpty>Aucun domaine trouvé.</CommandEmpty>
                                        <CommandGroup className="max-h-64 overflow-auto">
                                            {domains.map((domain) => {
                                                const sel = selectedDomains.has(domain.domainId);
                                                return (
                                                    <CommandItem
                                                        key={domain.domainId}
                                                        onSelect={() => toggleDomain(domain.domainId)}
                                                        className="gap-2 cursor-pointer"
                                                    >
                                                        <div className={cn(
                                                            "flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border transition-colors",
                                                            sel
                                                                ? "bg-neutral-900 border-neutral-900 text-white dark:bg-neutral-100 dark:border-neutral-100 dark:text-neutral-900"
                                                                : "border-neutral-300 opacity-50"
                                                        )}>
                                                            <Check className={cn("h-3 w-3", sel ? "opacity-100" : "opacity-0")} />
                                                        </div>
                                                        {domain.name}
                                                    </CommandItem>
                                                );
                                            })}
                                        </CommandGroup>
                                    </CommandList>
                                </Command>
                            </PopoverContent>
                        </Popover>
                    )}

                    {/* View toggle */}
                    <div className="flex items-center rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-0.5 shrink-0">
                        <button
                            onClick={() => setViewMode("grid")}
                            className={cn(
                                "rounded p-1.5 transition-colors",
                                viewMode === "grid"
                                    ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900"
                                    : "text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300"
                            )}
                            aria-label="Vue grille"
                        >
                            <LayoutGrid className="h-4 w-4" />
                        </button>
                        <button
                            onClick={() => setViewMode("list")}
                            className={cn(
                                "rounded p-1.5 transition-colors",
                                viewMode === "list"
                                    ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900"
                                    : "text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300"
                            )}
                            aria-label="Vue liste"
                        >
                            <LayoutList className="h-4 w-4" />
                        </button>
                    </div>
                </div>

                {/* Active domain badges */}
                {selectedDomains.size > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                        {Array.from(selectedDomains).map((domainId) => {
                            const domain = domains.find((d) => d.domainId === domainId);
                            if (!domain) return null;
                            return (
                                <Badge
                                    key={domainId}
                                    variant="secondary"
                                    className="gap-1.5 pl-2.5 pr-1.5 py-1 text-xs font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 border-0"
                                >
                                    {domain.name}
                                    <button
                                        type="button"
                                        onClick={() => toggleDomain(domainId)}
                                        className="rounded-full p-0.5 hover:bg-neutral-300 dark:hover:bg-neutral-600 transition-colors"
                                    >
                                        <X className="h-3 w-3" />
                                        <span className="sr-only">Retirer</span>
                                    </button>
                                </Badge>
                            );
                        })}
                        <button
                            onClick={() => setSelectedDomains(new Set())}
                            className="text-xs text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 underline underline-offset-2 transition-colors"
                        >
                            Tout effacer
                        </button>
                    </div>
                )}

                <p className="text-xs text-neutral-400">
                    {filteredPublications.length} publication{filteredPublications.length !== 1 ? "s" : ""}
                    {(searchTerm || selectedDomains.size > 0) && " trouvée" + (filteredPublications.length !== 1 ? "s" : "")}
                </p>
            </div>

            {/* Empty state */}
            {filteredPublications.length === 0 ? (
                <div className="text-center py-20 rounded-2xl border border-dashed border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/40">
                    <FileText className="mx-auto h-12 w-12 text-neutral-300 mb-4" />
                    <h3 className="text-base font-medium text-neutral-700 dark:text-neutral-300">
                        Aucune publication trouvée
                    </h3>
                    <p className="text-sm text-neutral-400 mt-1 max-w-xs mx-auto">
                        Modifiez votre recherche ou retirez des filtres.
                    </p>
                </div>
            ) : viewMode === "grid" ? (
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {filteredPublications.map((pub) => (
                        <PublicationCard
                            key={pub.publicationId}
                            pub={pub}
                            isAdmin={isAdmin}
                            onEdit={() => { setEditingPublication(pub); setDialogOpen(true); }}
                            onDelete={() => setDeleteTarget(pub)}
                        />
                    ))}
                </div>
            ) : (
                <div className="flex flex-col divide-y divide-neutral-100 dark:divide-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 overflow-hidden">
                    {filteredPublications.map((pub) => (
                        <PublicationRow
                            key={pub.publicationId}
                            pub={pub}
                            isAdmin={isAdmin}
                            onEdit={() => { setEditingPublication(pub); setDialogOpen(true); }}
                            onDelete={() => setDeleteTarget(pub)}
                        />
                    ))}
                </div>
            )}

            <PublicationFormDialog
                open={dialogOpen}
                onClose={() => setDialogOpen(false)}
                onSaved={handleSaved}
                existing={editingPublication}
            />

            <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Supprimer la publication</AlertDialogTitle>
                        <AlertDialogDescription>
                            Voulez-vous vraiment supprimer &quot;{deleteTarget?.titre}&quot; ? Cette action est irréversible.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Annuler</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete}
                            disabled={isDeleting}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {isDeleting ? "Suppression…" : "Supprimer"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}

/* ─── Card View ──────────────────────────────────────────────────────────── */

function PublicationCard({ pub, isAdmin, onEdit, onDelete }: { pub: Publication; isAdmin: boolean; onEdit: () => void; onDelete: () => void }) {
    const year = pub.datePublication ? new Date(pub.datePublication).getFullYear() : null;

    return (
        <div className="relative group flex flex-col rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 overflow-hidden hover:border-neutral-400 dark:hover:border-neutral-600 hover:shadow-md transition-all duration-200">
            <Link href={`/publications/${pub.publicationId}`} className="absolute inset-0 z-0 focus:outline-none" aria-label={pub.titre} />

            {/* Coloured top strip */}
            <div className="h-1 w-full bg-gradient-to-r from-neutral-300 via-neutral-400 to-neutral-200 dark:from-neutral-700 dark:via-neutral-600 dark:to-neutral-800 group-hover:from-neutral-500 group-hover:to-neutral-400 dark:group-hover:from-neutral-500 dark:group-hover:to-neutral-600 transition-all duration-300" />

            <div className="flex flex-col flex-1 p-5 gap-4">
                {/* Header row */}
                <div className="flex items-start justify-between gap-3">
                    <div className="rounded-lg bg-neutral-100 dark:bg-neutral-800/80 p-2.5 shrink-0 z-[1] pointer-events-none">
                        <FileText className="h-5 w-5 text-neutral-500 dark:text-neutral-400" />
                    </div>
                    <div className="flex items-center gap-2 ml-auto z-[1]">
                        {isAdmin && (
                            <>
                                <Button size="icon" variant="ghost" className="size-7 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => { e.preventDefault(); onEdit(); }} aria-label="Modifier">
                                    <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button size="icon" variant="ghost" className="size-7 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive" onClick={(e) => { e.preventDefault(); onDelete(); }} aria-label="Supprimer">
                                    <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                            </>
                        )}
                        {pub.pdfUrl && (
                            <span className="flex items-center gap-1 text-[11px] font-medium text-neutral-400 dark:text-neutral-500 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-full px-2 py-0.5">
                                <FileDown className="h-3 w-3" />
                                PDF
                            </span>
                        )}
                        {year && (
                            <span className="text-[11px] font-medium text-neutral-400 dark:text-neutral-500 tabular-nums">
                                {year}
                            </span>
                        )}
                    </div>
                </div>

                {/* Title + abstract */}
                <div className="flex-1 flex flex-col gap-2">
                    <h3 className="font-semibold text-[15px] leading-snug text-neutral-900 dark:text-neutral-100 line-clamp-2 group-hover:text-neutral-700 dark:group-hover:text-neutral-300 transition-colors">
                        {pub.titre}
                    </h3>
                    {pub.resume ? (
                        <p className="text-sm text-neutral-500 dark:text-neutral-400 line-clamp-3 leading-relaxed">
                            {pub.resume}
                        </p>
                    ) : (
                        <p className="text-sm italic text-neutral-400 dark:text-neutral-600">Aucun résumé disponible.</p>
                    )}
                </div>

                {/* Footer */}
                <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-end justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5 flex-1 min-w-0 z-[1]">
                        {pub.authors.slice(0, 3).map((a) => (
                            <Link
                                key={a.researcherId}
                                href={`/chercheurs/${a.researcherId}`}
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-600 dark:text-neutral-300 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 px-2 py-0.5 rounded-full transition-colors"
                            >
                                <Users className="h-2.5 w-2.5 opacity-60" />
                                {a.name}
                            </Link>
                        ))}
                        {pub.authors.length > 3 && (
                            <span className="text-[11px] text-neutral-400 font-medium self-center">
                                +{pub.authors.length - 3}
                            </span>
                        )}
                    </div>
                    <ArrowRight className="h-4 w-4 text-neutral-300 group-hover:text-neutral-600 dark:group-hover:text-neutral-400 shrink-0 transition-all group-hover:translate-x-0.5 pointer-events-none" />
                </div>
            </div>
        </div>
    );
}

/* ─── List Row View ──────────────────────────────────────────────────────── */

function PublicationRow({ pub, isAdmin, onEdit, onDelete }: { pub: Publication; isAdmin: boolean; onEdit: () => void; onDelete: () => void }) {
    const formattedDate = pub.datePublication
        ? new Date(pub.datePublication).toLocaleDateString("fr-FR", {
            year: "numeric",
            month: "short",
            day: "numeric",
        })
        : null;

    return (
        <div className="relative group flex items-start gap-4 px-5 py-4 hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition-colors">
            <Link href={`/publications/${pub.publicationId}`} className="absolute inset-0 z-0 focus:outline-none" aria-label={pub.titre} />
            <div className="rounded-lg bg-neutral-100 dark:bg-neutral-800 p-2.5 shrink-0 mt-0.5 z-[1] pointer-events-none">
                <FileText className="h-4 w-4 text-neutral-500 dark:text-neutral-400" />
            </div>

            <div className="flex-1 min-w-0 flex flex-col gap-1.5 z-[1] pointer-events-none">
                <h3 className="font-semibold text-[15px] leading-snug text-neutral-900 dark:text-neutral-100 line-clamp-1 group-hover:text-neutral-700 dark:group-hover:text-neutral-300 transition-colors">
                    {pub.titre}
                </h3>
                {pub.resume && (
                    <p className="text-sm text-neutral-500 dark:text-neutral-400 line-clamp-2 leading-relaxed">
                        {pub.resume}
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
                    {pub.authors.length > 0 && (
                        <span className="flex items-center gap-1 text-xs text-neutral-400">
                            <Users className="h-3 w-3" />
                            {pub.authors.map((a, i) => (
                                <span key={a.researcherId}>
                                    <Link
                                        href={`/chercheurs/${a.researcherId}`}
                                        onClick={(e) => e.stopPropagation()}
                                        className="hover:text-neutral-700 dark:hover:text-neutral-300 hover:underline transition-colors"
                                    >
                                        {a.name}
                                    </Link>
                                    {i < pub.authors.length - 1 && ", "}
                                </span>
                            ))}
                        </span>
                    )}
                </div>
            </div>

            <div className="flex items-center gap-1 shrink-0 self-center z-[1]">
                {pub.pdfUrl && (
                    <span className="hidden sm:flex items-center gap-1 text-[11px] font-medium text-neutral-400 bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-full px-2 py-0.5 pointer-events-none">
                        <FileDown className="h-3 w-3" />
                        PDF
                    </span>
                )}
                {isAdmin ? (
                    <>
                        <Button size="icon" variant="ghost" className="size-8 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => { e.preventDefault(); onEdit(); }} aria-label="Modifier">
                            <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="icon" variant="ghost" className="size-8 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive" onClick={(e) => { e.preventDefault(); onDelete(); }} aria-label="Supprimer">
                            <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                    </>
                ) : (
                    <ArrowRight className="h-4 w-4 text-neutral-300 group-hover:text-neutral-500 dark:group-hover:text-neutral-400 transition-all group-hover:translate-x-0.5 pointer-events-none" />
                )}
            </div>
        </div>
    );
}
