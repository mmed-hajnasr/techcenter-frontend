import { PublicationDetail } from "@/components/publication-detail";

interface Props {
  params: Promise<{ publicationId: string }>;
}

export default async function PublicationDetailPage({ params }: Props) {
  const { publicationId } = await params;
  return <PublicationDetail publicationId={publicationId} />;
}
