import { ActualiteDetail } from "@/components/actualite-detail";

interface Props {
    params: Promise<{ actualiteId: string }>;
}

export default async function ActualiteDetailPage({ params }: Props) {
    const { actualiteId } = await params;
    return (
        <div className="py-8">
            <ActualiteDetail actualiteId={actualiteId} />
        </div>
    );
}
