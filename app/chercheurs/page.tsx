import { ResearchersList } from "@/components/researchers-list";

export default function ChercheurPage() {
    return (
        <div className="py-4">
            <div className="mb-10 text-center">
                <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-neutral-900 to-neutral-500 dark:from-neutral-100 dark:to-neutral-500">
                    Chercheurs
                </h1>
                <p className="mt-3 text-neutral-500 dark:text-neutral-400 text-base max-w-xl mx-auto">
                    Découvrez les chercheurs du Techcenter et leurs domaines de spécialisation.
                </p>
            </div>
            <ResearchersList />
        </div>
    );
}
