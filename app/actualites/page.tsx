import { ActualitesList } from "@/components/actualites-list";

export default function ActualitesPage() {
    return (
        <div className="py-4">
            <div className="mb-10 text-center">
                <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-neutral-900 to-neutral-500 dark:from-neutral-100 dark:to-neutral-500">
                    Actualités
                </h1>
                <p className="mt-3 text-muted-foreground text-base max-w-xl mx-auto">
                    Restez informé des dernières nouvelles et annonces du Techcenter.
                </p>
            </div>
            <ActualitesList />
        </div>
    );
}
