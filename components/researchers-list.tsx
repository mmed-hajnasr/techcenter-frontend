"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { publicApi, adminApi } from "@/lib/api";
import { Researcher, Domain } from "@/lib/types";
import { useAuth } from "@/components/auth-provider";
import { ResearcherFormDialog } from "@/components/researcher-form-dialog";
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
    Search,
    Users,
    Bookmark,
    X,
    Check,
    ChevronsUpDown,
    ArrowRight,
    UserCircle2,
    Plus,
    Pencil,
    Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";

export function ResearchersList() {
    const { isAdmin, token } = useAuth();
    const [researchers, setResearchers] = useState<Researcher[]>([]);
    const [domains, setDomains] = useState<Domain[]>([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedDomains, setSelectedDomains] = useState<Set<string>>(new Set());
    const [isLoading, setIsLoading] = useState(true);

    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingResearcher, setEditingResearcher] = useState<Researcher | undefined>(undefined);
    const [deleteTarget, setDeleteTarget] = useState<Researcher | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        Promise.all([publicApi.getResearchers(), publicApi.getDomains()])
            .then(([res, doms]) => {
                setResearchers(res);
                setDomains(doms);
            })
            .catch(console.error)
            .finally(() => setIsLoading(false));
    }, []);

    const toggleDomain = (id: string) => {
        const next = new Set(selectedDomains);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setSelectedDomains(next);
    };

    function handleSaved(saved: Researcher) {
        setResearchers((prev) => {
            const idx = prev.findIndex((r) => r.researcherId === saved.researcherId);
            if (idx >= 0) {
                const next = [...prev];
                next[idx] = saved;
                return next;
            }
            return [...prev, saved];
        });
    }

    async function handleDelete() {
        if (!deleteTarget || !token) return;
        setIsDeleting(true);
        try {
            await adminApi.deleteResearcher(deleteTarget.researcherId, token);
            setResearchers((prev) => prev.filter((r) => r.researcherId !== deleteTarget.researcherId));
            setDeleteTarget(null);
        } catch {
            // keep dialog open on error
        } finally {
            setIsDeleting(false);
        }
    }

    const filtered = researchers.filter((r) => {
        const matchesSearch =
            r.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (r.biographie && r.biographie.toLowerCase().includes(searchTerm.toLowerCase())) ||
            r.domains.some((d) => d.name.toLowerCase().includes(searchTerm.toLowerCase()));

        const matchesDomain =
            selectedDomains.size === 0 ||
            Array.from(selectedDomains).every((id) => r.domains.some((d) => d.domainId === id));

        return matchesSearch && matchesDomain;
    });

    if (isLoading) {
        return (
            <div className="w-full py-16 flex flex-col items-center justify-center gap-4">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-neutral-900 dark:border-neutral-100" />
                <p className="text-sm text-neutral-500">Chargement des chercheurs...</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-8">
            {/* Page header with optional admin action */}
            {isAdmin && (
                <div className="flex justify-end">
                    <Button onClick={() => { setEditingResearcher(undefined); setDialogOpen(true); }}>
                        <Plus className="mr-2 h-4 w-4" />
                        Ajouter un chercheur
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
                            placeholder="Rechercher par nom, domaine ou biographie…"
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
                </div>

                {selectedDomains.size > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                        {Array.from(selectedDomains).map((id) => {
                            const domain = domains.find((d) => d.domainId === id);
                            if (!domain) return null;
                            return (
                                <Badge
                                    key={id}
                                    variant="secondary"
                                    className="gap-1.5 pl-2.5 pr-1.5 py-1 text-xs font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 border-0"
                                >
                                    {domain.name}
                                    <button
                                        type="button"
                                        onClick={() => toggleDomain(id)}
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
                    {filtered.length} chercheur{filtered.length !== 1 ? "s" : ""}
                    {(searchTerm || selectedDomains.size > 0) && " trouvé" + (filtered.length !== 1 ? "s" : "")}
                </p>
            </div>

            {/* Empty state */}
            {filtered.length === 0 ? (
                <div className="text-center py-20 rounded-2xl border border-dashed border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/40">
                    <Users className="mx-auto h-12 w-12 text-neutral-300 mb-4" />
                    <h3 className="text-base font-medium text-neutral-700 dark:text-neutral-300">
                        Aucun chercheur trouvé
                    </h3>
                    <p className="text-sm text-neutral-400 mt-1 max-w-xs mx-auto">
                        Modifiez votre recherche ou retirez des filtres.
                    </p>
                </div>
            ) : (
                <div className="flex flex-col divide-y divide-neutral-100 dark:divide-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 overflow-hidden">
                    {filtered.map((r) => (
                        <ResearcherRow
                            key={r.researcherId}
                            researcher={r}
                            isAdmin={isAdmin}
                            onEdit={() => { setEditingResearcher(r); setDialogOpen(true); }}
                            onDelete={() => setDeleteTarget(r)}
                        />
                    ))}
                </div>
            )}

            <ResearcherFormDialog
                open={dialogOpen}
                onClose={() => setDialogOpen(false)}
                onSaved={handleSaved}
                existing={editingResearcher}
            />

            <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Supprimer le chercheur</AlertDialogTitle>
                        <AlertDialogDescription>
                            Voulez-vous vraiment supprimer &quot;{deleteTarget?.name}&quot; ? Cette action est irréversible.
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

function ResearcherRow({
    researcher,
    isAdmin,
    onEdit,
    onDelete,
}: {
    researcher: Researcher;
    isAdmin: boolean;
    onEdit: () => void;
    onDelete: () => void;
}) {
    return (
        <div className="relative group flex items-center gap-5 px-5 py-4 hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition-colors">
            <Link
                href={`/chercheurs/${researcher.researcherId}`}
                className="absolute inset-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring rounded-none"
                aria-label={researcher.name}
            />

            {/* Photo / avatar */}
            <div className="relative h-16 w-16 shrink-0 rounded-xl overflow-hidden bg-neutral-100 dark:bg-neutral-800 z-[1] pointer-events-none">
                {researcher.photoUrl ? (
                    <Image
                        src={researcher.photoUrl}
                        alt={researcher.name}
                        fill
                        unoptimized
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                        sizes="64px"
                    />
                ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                        <UserCircle2 className="h-8 w-8 text-neutral-300 dark:text-neutral-600" />
                    </div>
                )}
            </div>

            {/* Body */}
            <div className="flex-1 min-w-0 flex flex-col gap-1 pointer-events-none">
                <h3 className="font-semibold text-[15px] leading-snug text-neutral-900 dark:text-neutral-100 group-hover:text-neutral-700 dark:group-hover:text-neutral-300 transition-colors">
                    {researcher.name}
                </h3>
                {researcher.biographie ? (
                    <p className="text-sm text-neutral-500 dark:text-neutral-400 line-clamp-1 leading-relaxed">
                        {researcher.biographie}
                    </p>
                ) : (
                    <p className="text-sm italic text-neutral-400 dark:text-neutral-600">Aucune biographie.</p>
                )}
                {researcher.domains.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-1">
                        {researcher.domains.slice(0, 4).map((d) => (
                            <span
                                key={d.domainId}
                                className="text-[11px] font-medium text-neutral-600 dark:text-neutral-300 bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded-full"
                            >
                                {d.name}
                            </span>
                        ))}
                        {researcher.domains.length > 4 && (
                            <span className="text-[11px] text-neutral-400 font-medium self-center">
                                +{researcher.domains.length - 4}
                            </span>
                        )}
                    </div>
                )}
            </div>

            {/* Right side */}
            <div className="flex items-center gap-1 shrink-0 z-[1]">
                {isAdmin ? (
                    <>
                        <Button
                            size="icon"
                            variant="ghost"
                            className="size-8 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={(e) => { e.preventDefault(); onEdit(); }}
                            aria-label="Modifier"
                        >
                            <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                            size="icon"
                            variant="ghost"
                            className="size-8 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
                            onClick={(e) => { e.preventDefault(); onDelete(); }}
                            aria-label="Supprimer"
                        >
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
