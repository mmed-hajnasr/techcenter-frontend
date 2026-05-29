"use client";

import { useState, useEffect, useRef } from "react";
import { moderatorApi } from "@/lib/api";
import { Actualite } from "@/lib/types";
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
} from "@/components/ui/dialog";
import { CalendarDays, FileImage, Sparkles, X, ImageIcon } from "lucide-react";

type Props = {
    open: boolean;
    onClose: () => void;
    onSaved: (actualite: Actualite) => void;
    /** Pass an existing actualite to edit, or undefined to create */
    existing?: Actualite;
    /** Pre-fill titre/contenu when creating (e.g. from AI generation) */
    initialValues?: { titre: string; contenu: string };
};

export function ActualiteFormDialog({ open, onClose, onSaved, existing, initialValues }: Props) {
    const { token } = useAuth();

    const [titre, setTitre] = useState(existing?.titre ?? initialValues?.titre ?? "");
    const [contenu, setContenu] = useState(existing?.contenu ?? initialValues?.contenu ?? "");
    const [datePublication, setDatePublication] = useState(
        existing?.datePublication
            ? new Date(existing.datePublication).toISOString().slice(0, 16)
            : ""
    );
    const [estEnAvant, setEstEnAvant] = useState(existing?.estEnAvant ?? false);
    const [photo, setPhoto] = useState<File | null>(null);
    const [photoPreview, setPhotoPreview] = useState<string | null>(existing?.photoUrl ?? null);
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!open) return;
        setTitre(existing?.titre ?? initialValues?.titre ?? "");
        setContenu(existing?.contenu ?? initialValues?.contenu ?? "");
        setDatePublication(
            existing?.datePublication
                ? new Date(existing.datePublication).toISOString().slice(0, 16)
                : new Date().toISOString().slice(0, 16)
        );
        setEstEnAvant(existing?.estEnAvant ?? false);
        setPhotoPreview(existing?.photoUrl ?? null);
        setPhoto(null);
        setError(null);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!token) return;

        setError(null);
        setIsSubmitting(true);

        try {
            const payload = {
                titre: titre.trim(),
                contenu: contenu.trim(),
                datePublication: datePublication ? new Date(datePublication).toISOString() : undefined,
                estEnAvant,
            };

            let saved: Actualite;

            if (existing) {
                saved = await moderatorApi.updateActualite(existing.actualiteId, token, payload);
            } else {
                saved = await moderatorApi.createActualite(token, payload);
            }

            if (photo) {
                saved = await moderatorApi.uploadActualitePhoto(saved.actualiteId, token, photo);
            }

            onSaved(saved);
            onClose();
        } catch (err: unknown) {
            const msg =
                err instanceof Error ? err.message : "Une erreur est survenue.";
            setError(msg);
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
            <DialogContent className="max-w-xl p-0 overflow-hidden gap-0">
                {/* Header band */}
                <div className="relative bg-gradient-to-br from-primary/10 via-primary/5 to-transparent px-6 pt-6 pb-5 border-b border-border/50">
                    <DialogHeader>
                        <div className="flex items-center gap-2.5 mb-0.5">
                            <span className="flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                                <Sparkles className="size-4" />
                            </span>
                            <DialogTitle className="text-lg font-semibold">
                                {existing ? "Modifier l'actualité" : "Nouvelle actualité"}
                            </DialogTitle>
                        </div>
                        <p className="text-xs text-muted-foreground ml-[42px]">
                            {existing
                                ? "Mettez à jour les informations de cette actualité."
                                : "Remplissez les informations pour publier une nouvelle actualité."}
                        </p>
                    </DialogHeader>
                </div>

                <form onSubmit={handleSubmit} className="flex flex-col gap-0">
                    <div className="px-6 py-5 flex flex-col gap-5">
                        {/* Titre */}
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="titre" className="text-sm font-medium">
                                Titre <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="titre"
                                value={titre}
                                onChange={(e) => setTitre(e.target.value)}
                                placeholder="Titre de l'actualité"
                                required
                                minLength={2}
                                maxLength={255}
                                className="h-10"
                            />
                        </div>

                        {/* Contenu */}
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="contenu" className="text-sm font-medium">
                                Contenu <span className="text-destructive">*</span>
                            </Label>
                            <Textarea
                                id="contenu"
                                value={contenu}
                                onChange={(e) => setContenu(e.target.value)}
                                placeholder="Rédigez le contenu de l'actualité…"
                                rows={5}
                                required
                                maxLength={4000}
                                className="resize-none"
                            />
                            <p className="text-xs text-muted-foreground text-right">
                                {contenu.length} / 4000
                            </p>
                        </div>

                        {/* Date + À la une */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="datePublication" className="text-sm font-medium flex items-center gap-1.5">
                                    <CalendarDays className="size-3.5 text-muted-foreground" />
                                    Date de publication
                                </Label>
                                <Input
                                    id="datePublication"
                                    type="datetime-local"
                                    value={datePublication}
                                    onChange={(e) => setDatePublication(e.target.value)}
                                    className="h-10"
                                />
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <Label className="text-sm font-medium">Mise en avant</Label>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={estEnAvant}
                                    onClick={() => setEstEnAvant((v) => !v)}
                                    className={`mt-1 relative inline-flex h-10 w-full items-center gap-2.5 rounded-md border px-3 text-sm font-medium transition-all duration-200 cursor-pointer select-none
                                        ${estEnAvant
                                            ? "border-primary/40 bg-primary/8 text-primary"
                                            : "border-border bg-muted/40 text-muted-foreground hover:bg-muted/70"}`}
                                >
                                    <span className={`flex size-4 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-200 ${estEnAvant ? "border-primary bg-primary" : "border-muted-foreground/40"}`}>
                                        {estEnAvant && <span className="size-1.5 rounded-full bg-primary-foreground" />}
                                    </span>
                                    {estEnAvant ? "À la une ✦" : "Pas à la une"}
                                </button>
                            </div>
                        </div>

                        {/* Photo upload */}
                        <div className="flex flex-col gap-1.5">
                            <Label className="text-sm font-medium flex items-center gap-1.5">
                                <FileImage className="size-3.5 text-muted-foreground" />
                                Photo <span className="text-muted-foreground font-normal">(optionnelle)</span>
                            </Label>

                            {photoPreview ? (
                                <div className="relative group rounded-lg overflow-hidden border border-border/60 bg-muted/30">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={photoPreview}
                                        alt="Aperçu"
                                        className="w-full h-36 object-cover"
                                    />
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="secondary"
                                            onClick={() => fileInputRef.current?.click()}
                                        >
                                            Changer
                                        </Button>
                                        <Button
                                            type="button"
                                            size="icon"
                                            variant="destructive"
                                            className="size-8"
                                            onClick={() => { setPhoto(null); setPhotoPreview(null); }}
                                        >
                                            <X className="size-4" />
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="flex flex-col items-center justify-center gap-2 h-24 rounded-lg border-2 border-dashed border-border/60 bg-muted/20 hover:bg-muted/40 hover:border-border transition-all duration-200 text-muted-foreground cursor-pointer"
                                >
                                    <ImageIcon className="size-6 opacity-50" />
                                    <span className="text-xs">Cliquez pour sélectionner une image</span>
                                </button>
                            )}

                            <input
                                ref={fileInputRef}
                                id="photo"
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                    const file = e.target.files?.[0] ?? null;
                                    setPhoto(file);
                                    if (file) {
                                        setPhotoPreview(URL.createObjectURL(file));
                                    }
                                }}
                            />
                        </div>

                        {error && (
                            <div className="flex items-start gap-2 rounded-md bg-destructive/10 border border-destructive/20 px-3 py-2.5">
                                <span className="text-destructive text-xs leading-relaxed">{error}</span>
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-border/50 bg-muted/20">
                        <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting} className="rounded-lg">
                            Annuler
                        </Button>
                        <Button type="submit" disabled={isSubmitting} className="rounded-lg min-w-28">
                            {isSubmitting
                                ? <span className="flex items-center gap-2"><span className="size-3.5 rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground animate-spin" />Enregistrement…</span>
                                : existing ? "Enregistrer les modifications" : "Publier l'actualité"}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
