import { ResearcherDetail } from "@/components/researcher-detail";

interface Props {
    params: Promise<{ researcherId: string }>;
}

export default async function ResearcherDetailPage({ params }: Props) {
    const { researcherId } = await params;
    return <ResearcherDetail researcherId={researcherId} />;
}
