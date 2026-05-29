"use client";

import { useState, useEffect, useRef } from "react";
import { adminApi, publicApi } from "@/lib/api";
import { Publication, Researcher } from "@/lib/types";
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
import { Sparkles, FileUp, X, Check, ChevronsUpDown, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
    open: boolean;
    onClose: () => void;
    onSaved: (publication: Publication) => void;
    existing?: Publication;
};

export function PublicationFormDialog({ open, onClose, onSaved, existing }: Props) {
    const { token } = useAuth();

    const [titre, setTitre] = useState(existing?.titre ?? "");
    const [resume, setResume] = useState(existing?.resume ?? "");
    const [doi, setDoi] = useState(existing?.doi ?? "");
    const [datePublication, setDatePublication] = useState(
        existing?.datePublication
            ? new Date(existing.datePublication).toISOString().slice(0, 16)
            : ""
    );
    const [selectedResearcherIds, setSelectedResearcherIds] = useState<string[]>(
        existing?.authors.map((a) => a.researcherId) ?? []
    );
    const [researchers, setResearchers] = useState<Researcher[]>([]);
    const [researcherPopoverOpen, setResearcherPopoverOpen] = useState(false);

    const [pdf, setPdf] = useState<File | null>(null);
    const [pdfName, setPdfName] = useState<string | null>(existing?.pdfUrl ? "PDF existant" : null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isGeneratingPaper, setIsGeneratingPaper] = useState(false);
    const [paperGenError, setPaperGenError] = useState<string | null>(null);

    useEffect(() => {
        publicApi.getResearchers().then(setResearchers).catch(() => { });
    }, []);

    useEffect(() => {
        if (open) {
            setTitre(existing?.titre ?? "");
            setResume(existing?.resume ?? "");
            setDoi(existing?.doi ?? "");
            setDatePublication(
                existing?.datePublication
                    ? new Date(existing.datePublication).toISOString().slice(0, 16)
                    : ""
            );
            setSelectedResearcherIds(existing?.authors.map((a) => a.researcherId) ?? []);
            setPdf(null);
            setPdfName(existing?.pdfUrl ? "PDF existant" : null);
            setError(null);
            setPaperGenError(null);
        }
    }, [open, existing]);

    function toggleResearcher(id: string) {
        setSelectedResearcherIds((prev) =>
            prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]
        );
    }

    async function handleGeneratePaper() {
        if (!token || !existing) return;
        setPaperGenError(null);
        setIsGeneratingPaper(true);
        try {
            const result = await adminApi.generatePublicationPaper(existing.publicationId, token);
            setTitre(result.title);
            setResume(result.resume);
        } catch (err: unknown) {
            setPaperGenError(err instanceof Error ? err.message : "Erreur lors de la génération.");
        } finally {
            setIsGeneratingPaper(false);
        }
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!token) return;
        setError(null);
        setIsSubmitting(true);
        try {
            const payload = {
                titre: titre.trim(),
                resume: resume.trim() || undefined,
                doi: doi.trim() || undefined,
                datePublication: datePublication ? new Date(datePublication).toISOString() : undefined,
                researcherIds: selectedResearcherIds,
            };

            let saved: Publication;
            if (existing) {
                saved = await adminApi.updatePublication(existing.publicationId, token, payload);
            } else {
                saved = await adminApi.createPublication(token, payload);
            }

            if (pdf) {
                saved = await adminApi.uploadPublicationPdf(saved.publicationId, token, pdf);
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
                                {existing ? "Modifier la publication" : "Nouvelle publication"}
                            </DialogTitle>
                        </div>
                        <p className="text-xs text-muted-foreground ml-[42px]">
                            {existing
                                ? "Mettez à jour les informations de cette publication."
                                : "Remplissez les informations pour créer une nouvelle publication."}
                        </p>
                    </DialogHeader>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="px-6 py-5 flex flex-col gap-5 max-h-[60vh] overflow-y-auto">
                        {/* AI generate from PDF — edit mode only */}
                        {existing && (
                            <div className="flex flex-col gap-2 rounded-lg border border-violet-500/25 bg-violet-50/50 dark:bg-violet-950/20 px-4 py-3">
                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex items-start gap-2">
                                        <Sparkles className="size-4 text-violet-500 shrink-0 mt-0.5" />
                                        <div>
                                            <p className="text-xs font-medium text-violet-700 dark:text-violet-300">Générer avec l&apos;IA</p>
                                            <p className="text-xs text-muted-foreground mt-0.5">
                                                Extrait automatiquement le titre et le résumé depuis le PDF de cette publication.
                                            </p>
                                        </div>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={isGeneratingPaper || isSubmitting}
                                        onClick={handleGeneratePaper}
                                        className="shrink-0 h-8 gap-1.5 text-xs border-violet-500/40 text-violet-600 hover:bg-violet-100 hover:text-violet-700 dark:text-violet-400 dark:hover:bg-violet-950/40 dark:border-violet-500/30"
                                    >
                                        {isGeneratingPaper ? (
                                            <>
                                                <span className="size-3 rounded-full border-2 border-violet-400/40 border-t-violet-500 animate-spin" />
                                                Analyse en cours…
                                            </>
                                        ) : (
                                            <>
                                                <Sparkles className="size-3" />
                                                Analyser le PDF
                                            </>
                                        )}
                                    </Button>
                                </div>
                                {paperGenError && (
                                    <div className="flex items-start gap-2 rounded-md bg-destructive/10 border border-destructive/20 px-3 py-2">
                                        <span className="text-destructive text-xs leading-relaxed">{paperGenError}</span>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Titre */}
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="pub-titre" className="text-sm font-medium">
                                Titre <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="pub-titre"
                                value={titre}
                                onChange={(e) => setTitre(e.target.value)}
                                placeholder="Titre de la publication"
                                required
                                minLength={2}
                                maxLength={255}
                                className="h-10"
                            />
                        </div>

                        {/* Résumé */}
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="pub-resume" className="text-sm font-medium">
                                Résumé <span className="text-muted-foreground font-normal">(optionnel)</span>
                            </Label>
                            <Textarea
                                id="pub-resume"
                                value={resume}
                                onChange={(e) => setResume(e.target.value)}
                                placeholder="Résumé de la publication…"
                                rows={4}
                                maxLength={4000}
                                className="resize-none"
                            />
                            <p className="text-xs text-muted-foreground text-right">{resume.length} / 4000</p>
                        </div>

                        {/* DOI + Date */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="pub-doi" className="text-sm font-medium">
                                    DOI <span className="text-muted-foreground font-normal">(optionnel)</span>
                                </Label>
                                <Input
                                    id="pub-doi"
                                    value={doi}
                                    onChange={(e) => setDoi(e.target.value)}
                                    placeholder="10.1000/xyz123"
                                    maxLength={255}
                                    className="h-10 font-mono text-sm"
                                />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="pub-date" className="text-sm font-medium">
                                    Date de publication
                                </Label>
                                <Input
                                    id="pub-date"
                                    type="datetime-local"
                                    value={datePublication}
                                    onChange={(e) => setDatePublication(e.target.value)}
                                    className="h-10"
                                />
                            </div>
                        </div>

                        {/* Authors */}
                        <div className="flex flex-col gap-1.5">
                            <Label className="text-sm font-medium">Auteurs</Label>
                            <Popover open={researcherPopoverOpen} onOpenChange={setResearcherPopoverOpen}>
                                <PopoverTrigger asChild>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        role="combobox"
                                        className="h-10 w-full justify-between font-normal text-muted-foreground"
                                    >
                                        {selectedResearcherIds.length > 0
                                            ? `${selectedResearcherIds.length} auteur${selectedResearcherIds.length > 1 ? "s" : ""} sélectionné${selectedResearcherIds.length > 1 ? "s" : ""}`
                                            : "Sélectionner des auteurs…"}
                                        <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-full p-0" align="start">
                                    <Command>
                                        <CommandInput placeholder="Rechercher un chercheur…" />
                                        <CommandList>
                                            <CommandEmpty>Aucun chercheur trouvé.</CommandEmpty>
                                            <CommandGroup className="max-h-48 overflow-auto">
                                                {researchers.map((r) => {
                                                    const selected = selectedResearcherIds.includes(r.researcherId);
                                                    return (
                                                        <CommandItem
                                                            key={r.researcherId}
                                                            onSelect={() => toggleResearcher(r.researcherId)}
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
                                                            {r.name}
                                                        </CommandItem>
                                                    );
                                                })}
                                            </CommandGroup>
                                        </CommandList>
                                    </Command>
                                </PopoverContent>
                            </Popover>

                            {selectedResearcherIds.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 mt-1">
                                    {selectedResearcherIds.map((id) => {
                                        const r = researchers.find((x) => x.researcherId === id);
                                        if (!r) return null;
                                        return (
                                            <Badge key={id} variant="secondary" className="gap-1 pl-2.5 pr-1.5 py-0.5 text-xs">
                                                {r.name}
                                                <button
                                                    type="button"
                                                    onClick={() => toggleResearcher(id)}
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

                        {/* PDF upload */}
                        <div className="flex flex-col gap-1.5">
                            <Label className="text-sm font-medium">
                                PDF <span className="text-muted-foreground font-normal">(optionnel)</span>
                            </Label>
                            {pdfName ? (
                                <div className="flex items-center gap-3 rounded-lg border border-border/60 bg-muted/20 px-4 py-3">
                                    <FileText className="size-5 text-muted-foreground shrink-0" />
                                    <span className="text-sm flex-1 truncate">{pdfName}</span>
                                    <div className="flex gap-1">
                                        <Button type="button" size="sm" variant="ghost" onClick={() => fileInputRef.current?.click()}>
                                            Changer
                                        </Button>
                                        <Button type="button" size="icon" variant="ghost" className="size-8 text-destructive hover:text-destructive" onClick={() => { setPdf(null); setPdfName(null); }}>
                                            <X className="size-4" />
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="flex flex-col items-center justify-center gap-2 h-20 rounded-lg border-2 border-dashed border-border/60 bg-muted/20 hover:bg-muted/40 hover:border-border transition-all duration-200 text-muted-foreground cursor-pointer"
                                >
                                    <FileUp className="size-5 opacity-50" />
                                    <span className="text-xs">Cliquez pour sélectionner un PDF</span>
                                </button>
                            )}
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="application/pdf"
                                className="hidden"
                                onChange={(e) => {
                                    const file = e.target.files?.[0] ?? null;
                                    setPdf(file);
                                    setPdfName(file ? file.name : null);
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
                        <Button type="submit" disabled={isSubmitting} className="rounded-lg min-w-32">
                            {isSubmitting
                                ? <span className="flex items-center gap-2"><span className="size-3.5 rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground animate-spin" />Enregistrement…</span>
                                : existing ? "Enregistrer les modifications" : "Créer la publication"}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
