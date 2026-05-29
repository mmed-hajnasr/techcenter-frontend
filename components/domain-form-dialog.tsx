"use client";

import { useState, useEffect } from "react";
import { adminApi } from "@/lib/api";
import { Domain } from "@/lib/types";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";

type Props = {
    open: boolean;
    onClose: () => void;
    onSaved: (domain: Domain) => void;
    existing?: Domain;
};

export function DomainFormDialog({ open, onClose, onSaved, existing }: Props) {
    const { token } = useAuth();

    const [name, setName] = useState(existing?.name ?? "");
    const [description, setDescription] = useState(existing?.description ?? "");
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (open) {
            setName(existing?.name ?? "");
            setDescription(existing?.description ?? "");
            setError(null);
        }
    }, [open, existing]);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!token) return;

        setError(null);
        setIsSubmitting(true);

        try {
            const payload = {
                name: name.trim(),
                description: description.trim() || undefined,
            };

            let saved: Domain;
            if (existing) {
                saved = await adminApi.updateDomain(existing.domainId, token, payload);
            } else {
                saved = await adminApi.createDomain(token, payload);
            }

            onSaved(saved);
            onClose();
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : "Une erreur est survenue.";
            setError(msg);
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{existing ? "Modifier le domaine" : "Ajouter un domaine"}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1">
                        <Label htmlFor="domain-name">Nom</Label>
                        <Input
                            id="domain-name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                            minLength={2}
                            maxLength={255}
                        />
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="domain-description">Description</Label>
                        <Textarea
                            id="domain-description"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            maxLength={4000}
                            rows={4}
                        />
                    </div>
                    {error && <p className="text-sm text-destructive">{error}</p>}
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose}>
                            Annuler
                        </Button>
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting ? "Enregistrement…" : "Enregistrer"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
