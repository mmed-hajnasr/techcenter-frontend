"use client";

import { useState, useEffect, useRef } from "react";
import { adminApi, publicApi } from "@/lib/api";
import { Researcher, Domain } from "@/lib/types";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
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
import { UserCircle2, ImageIcon, X, Check, ChevronsUpDown, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
    open: boolean;
    onClose: () => void;
    onSaved: (researcher: Researcher) => void;
    existing?: Researcher;
};

export function ResearcherFormDialog({ open, onClose, onSaved, existing }: Props) {
    const { token } = useAuth();

    const [name, setName] = useState(existing?.name ?? "");
    const [biographie, setBiographie] = useState(existing?.biographie ?? "");
    const [selectedDomainIds, setSelectedDomainIds] = useState<string[]>(
        existing?.domains.map((d) => d.domainId) ?? []
    );
    const [domains, setDomains] = useState<Domain[]>([]);
    const [domainPopoverOpen, setDomainPopoverOpen] = useState(false);

    const [photo, setPhoto] = useState<File | null>(null);
    const [photoPreview, setPhotoPreview] = useState<string | null>(existing?.photoUrl ?? null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isGeneratingBio, setIsGeneratingBio] = useState(false);
    const [bioGenError, setBioGenError] = useState<string | null>(null);

    useEffect(() => {
        publicApi.getDomains().then(setDomains).catch(() => { });
    }, []);

    useEffect(() => {
        if (open) {
            setName(existing?.name ?? "");
            setBiographie(existing?.biographie ?? "");
            setSelectedDomainIds(existing?.domains.map((d) => d.domainId) ?? []);
            setPhoto(null);
            setPhotoPreview(existing?.photoUrl ?? null);
            setError(null);
            setBioGenError(null);
        }
    }, [open, existing]);

    function toggleDomain(id: string) {
        setSelectedDomainIds((prev) =>
            prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]
        );
    }

    async function handleGenerateBio() {
        if (!token || !existing) return;
        setBioGenError(null);
        setIsGeneratingBio(true);
        try {
            const result = await adminApi.generateResearcherBiography(existing.researcherId, token);
            setBiographie(result.biography);
        } catch (err: unknown) {
            setBioGenError(err instanceof Error ? err.message : "Erreur lors de la génération.");
        } finally {
            setIsGeneratingBio(false);
        }
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!token) return;
        setError(null);
        setIsSubmitting(true);
        try {
            const payload = {
                name: name.trim(),
                biographie: biographie.trim() || undefined,
                domainIds: selectedDomainIds,
            };

            let saved: Researcher;
            if (existing) {
                saved = await adminApi.updateResearcher(existing.researcherId, token, payload);
            } else {
                saved = await adminApi.createResearcher(token, payload);
            }

            if (photo) {
                saved = await adminApi.uploadResearcherPhoto(saved.researcherId, token, photo);
            }

            onSaved(saved);
            onClose();
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Une erreur est survenue.");
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
            <DialogContent className="max-w-xl p-0 overflow-hidden gap-0">
                {/* Header */}
                <div className="relative bg-gradient-to-br from-primary/10 via-primary/5 to-transparent px-6 pt-6 pb-5 border-b border-border/50">
                    <DialogHeader>
                        <div className="flex items-center gap-2.5 mb-0.5">
                            <span className="flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                                <Sparkles className="size-4" />
                            </span>
                            <DialogTitle className="text-lg font-semibold">
                                {existing ? "Modifier le chercheur" : "Nouveau chercheur"}
                            </DialogTitle>
                        </div>
                        <p className="text-xs text-muted-foreground ml-[42px]">
                            {existing
                                ? "Mettez à jour les informations de ce chercheur."
                                : "Remplissez les informations pour créer un nouveau chercheur."}
                        </p>
                    </DialogHeader>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="px-6 py-5 flex flex-col gap-5 max-h-[60vh] overflow-y-auto">
                        {/* Photo */}
                        <div className="flex items-start gap-4">
                            <div className="shrink-0">
                                {photoPreview ? (
                                    <div className="relative group size-20 rounded-xl overflow-hidden border border-border/60 bg-muted/30">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img src={photoPreview} alt="Aperçu" className="w-full h-full object-cover" />
                                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                                            <Button type="button" size="icon" variant="secondary" className="size-7" onClick={() => fileInputRef.current?.click()}>
                                                <ImageIcon className="size-3" />
                                            </Button>
                                            <Button type="button" size="icon" variant="destructive" className="size-7" onClick={() => { setPhoto(null); setPhotoPreview(null); }}>
                                                <X className="size-3" />
                                            </Button>
                                        </div>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        className="flex flex-col items-center justify-center size-20 rounded-xl border-2 border-dashed border-border/60 bg-muted/20 hover:bg-muted/40 hover:border-border transition-all duration-200 text-muted-foreground cursor-pointer"
                                    >
                                        <UserCircle2 className="size-7 opacity-40" />
                                        <span className="text-[10px] mt-1 opacity-60">Photo</span>
                                    </button>
                                )}
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0] ?? null;
                                        setPhoto(file);
                                        if (file) setPhotoPreview(URL.createObjectURL(file));
                                    }}
                                />
                            </div>

                            {/* Name */}
                            <div className="flex-1 flex flex-col gap-1.5 pt-0.5">
                                <Label htmlFor="researcher-name" className="text-sm font-medium">
                                    Nom <span className="text-destructive">*</span>
                                </Label>
                                <Input
                                    id="researcher-name"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Nom complet du chercheur"
                                    required
                                    minLength={3}
                                    maxLength={255}
                                    className="h-10"
                                />
                            </div>
                        </div>

                        {/* Biographie */}
                        <div className="flex flex-col gap-1.5">
                            <div className="flex items-center justify-between gap-2">
                                <Label htmlFor="researcher-bio" className="text-sm font-medium">
                                    Biographie <span className="text-muted-foreground font-normal">(optionnelle)</span>
                                </Label>
                                {existing && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={isGeneratingBio || isSubmitting}
                                        onClick={handleGenerateBio}
                                        className="h-7 gap-1.5 text-xs border-violet-500/40 text-violet-600 hover:bg-violet-50 hover:text-violet-700 dark:text-violet-400 dark:hover:bg-violet-950/40 dark:border-violet-500/30"
                                    >
                                        {isGeneratingBio ? (
                                            <>
                                                <span className="size-3 rounded-full border-2 border-violet-400/40 border-t-violet-500 animate-spin" />
                                                Génération…
                                            </>
                                        ) : (
                                            <>
                                                <Sparkles className="size-3" />
                                                Générer avec l&apos;IA
                                            </>
                                        )}
                                    </Button>
                                )}
                            </div>
                            {existing && (
                                <p className="text-xs text-muted-foreground flex items-center gap-1">
                                    <Sparkles className="size-3 text-violet-500 shrink-0" />
                                    L&apos;IA génère une biographie à partir des publications de ce chercheur.
                                </p>
                            )}
                            {bioGenError && (
                                <div className="flex items-start gap-2 rounded-md bg-destructive/10 border border-destructive/20 px-3 py-2">
                                    <span className="text-destructive text-xs leading-relaxed">{bioGenError}</span>
                                </div>
                            )}
                            <Textarea
                                id="researcher-bio"
                                value={biographie}
                                onChange={(e) => setBiographie(e.target.value)}
                                placeholder="Courte description du chercheur…"
                                rows={4}
                                maxLength={4000}
                                className="resize-none"
                            />
                            <p className="text-xs text-muted-foreground text-right">{biographie.length} / 4000</p>
                        </div>

                        {/* Domains */}
                        <div className="flex flex-col gap-1.5">
                            <Label className="text-sm font-medium">Domaines de recherche</Label>
                            <Popover open={domainPopoverOpen} onOpenChange={setDomainPopoverOpen}>
                                <PopoverTrigger asChild>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        role="combobox"
                                        className="h-10 w-full justify-between font-normal text-muted-foreground"
                                    >
                                        {selectedDomainIds.length > 0
                                            ? `${selectedDomainIds.length} domaine${selectedDomainIds.length > 1 ? "s" : ""} sélectionné${selectedDomainIds.length > 1 ? "s" : ""}`
                                            : "Sélectionner des domaines…"}
                                        <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-full p-0" align="start">
                                    <Command>
                                        <CommandInput placeholder="Rechercher un domaine…" />
                                        <CommandList>
                                            <CommandEmpty>Aucun domaine trouvé.</CommandEmpty>
                                            <CommandGroup className="max-h-48 overflow-auto">
                                                {domains.map((d) => {
                                                    const selected = selectedDomainIds.includes(d.domainId);
                                                    return (
                                                        <CommandItem
                                                            key={d.domainId}
                                                            onSelect={() => toggleDomain(d.domainId)}
                                                            className="gap-2 cursor-pointer"
                                                        >
                                                            <div className={cn(
                                                                "flex size-4 shrink-0 items-center justify-center rounded-sm border transition-colors",
                                                                selected
                                                                    ? "bg-primary border-primary text-primary-foreground"
                                                                    : "border-muted-foreground/30 opacity-50"
                                                            )}>
                                                                <Check className={cn("size-3", selected ? "opacity-100" : "opacity-0")} />
                                                            </div>
                                                            {d.name}
                                                        </CommandItem>
                                                    );
                                                })}
                                            </CommandGroup>
                                        </CommandList>
                                    </Command>
                                </PopoverContent>
                            </Popover>

                            {selectedDomainIds.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 mt-1">
                                    {selectedDomainIds.map((id) => {
                                        const d = domains.find((x) => x.domainId === id);
                                        if (!d) return null;
                                        return (
                                            <Badge key={id} variant="secondary" className="gap-1 pl-2.5 pr-1.5 py-0.5 text-xs">
                                                {d.name}
                                                <button
                                                    type="button"
                                                    onClick={() => toggleDomain(id)}
                                                    className="rounded-full p-0.5 hover:bg-muted transition-colors"
                                                >
                                                    <X className="size-3" />
                                                </button>
                                            </Badge>
                                        );
                                    })}
                                </div>
                            )}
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
                        <Button type="submit" disabled={isSubmitting} className="rounded-lg min-w-32">
                            {isSubmitting
                                ? <span className="flex items-center gap-2"><span className="size-3.5 rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground animate-spin" />Enregistrement…</span>
                                : existing ? "Enregistrer les modifications" : "Créer le chercheur"}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
