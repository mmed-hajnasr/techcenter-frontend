"use client";

import { useState, useEffect } from "react";
import { publicApi, adminApi } from "@/lib/api";
import { Domain } from "@/lib/types";
import { useAuth } from "@/components/auth-provider";
import { DomainFormDialog } from "@/components/domain-form-dialog";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
} from "@/components/ui/card";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Pencil, Trash2, Plus } from "lucide-react";

export function DomainsList() {
    const { isAdmin } = useAuth();

    const [domains, setDomains] = useState<Domain[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingDomain, setEditingDomain] = useState<Domain | undefined>(undefined);

    const [deleteTarget, setDeleteTarget] = useState<Domain | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const { token } = useAuth();

    useEffect(() => {
        publicApi
            .getDomains()
            .then(setDomains)
            .catch((err: unknown) => {
                setError(err instanceof Error ? err.message : "Erreur de chargement.");
            })
            .finally(() => setLoading(false));
    }, []);

    if (!isAdmin) {
        return (
            <div className="text-center py-16 text-muted-foreground">
                Accès réservé aux administrateurs.
            </div>
        );
    }

    function openCreate() {
        setEditingDomain(undefined);
        setDialogOpen(true);
    }

    function openEdit(domain: Domain) {
        setEditingDomain(domain);
        setDialogOpen(true);
    }

    function handleSaved(saved: Domain) {
        setDomains((prev) => {
            const idx = prev.findIndex((d) => d.domainId === saved.domainId);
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
            await adminApi.deleteDomain(deleteTarget.domainId, token);
            setDomains((prev) => prev.filter((d) => d.domainId !== deleteTarget.domainId));
            setDeleteTarget(null);
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Erreur lors de la suppression.");
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold">Domaines</h1>
                <Button onClick={openCreate}>
                    <Plus className="mr-2 h-4 w-4" />
                    Ajouter un domaine
                </Button>
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            {loading ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <Skeleton key={i} className="h-32 rounded-lg" />
                    ))}
                </div>
            ) : domains.length === 0 ? (
                <p className="text-muted-foreground text-center py-16">Aucun domaine trouvé.</p>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {domains.map((domain) => (
                        <Card key={domain.domainId}>
                            <CardHeader className="pb-2">
                                <div className="flex items-start justify-between gap-2">
                                    <CardTitle className="text-base">{domain.name}</CardTitle>
                                    <div className="flex shrink-0 gap-1">
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            onClick={() => openEdit(domain)}
                                            aria-label="Modifier"
                                        >
                                            <Pencil className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            className="text-destructive hover:text-destructive"
                                            onClick={() => setDeleteTarget(domain)}
                                            aria-label="Supprimer"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            </CardHeader>
                            {domain.description && (
                                <CardContent>
                                    <CardDescription className="line-clamp-3">
                                        {domain.description}
                                    </CardDescription>
                                </CardContent>
                            )}
                        </Card>
                    ))}
                </div>
            )}

            <DomainFormDialog
                open={dialogOpen}
                onClose={() => setDialogOpen(false)}
                onSaved={handleSaved}
                existing={editingDomain}
            />

            <AlertDialog open={!!deleteTarget} onOpenChange={(v) => !v && setDeleteTarget(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Supprimer le domaine</AlertDialogTitle>
                        <AlertDialogDescription>
                            Voulez-vous vraiment supprimer le domaine &quot;{deleteTarget?.name}&quot; ? Cette
                            action est irréversible.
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
