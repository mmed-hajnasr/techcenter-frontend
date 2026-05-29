import { ActualitesCarousel } from "@/components/actualites-carousel";
import { PublicationsList } from "@/components/publications-list";

export default function Page() {
  return (
    <div className="w-full">
      <ActualitesCarousel />
      <div className="container mx-auto px-4 py-12">
        <h2 className="text-4xl font-bold mb-8 text-center bg-clip-text text-transparent bg-gradient-to-r from-neutral-900 to-neutral-500 dark:from-neutral-100 dark:to-neutral-500">
          Recherches & Publications
        </h2>
        <PublicationsList />
      </div>
    </div>
  );
}


