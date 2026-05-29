export interface Actualite {
    actualiteId: string;
    titre: string;
    contenu: string;
    datePublication: string;
    estEnAvant: boolean;
    moderateurId: string;
    photoUrl: string | null;
}

export interface Publication {
    publicationId: string;
    titre: string;
    resume: string;
    doi: string | null;
    datePublication: string;
    authors: {
        researcherId: string;
        name: string;
    }[];
    pdfUrl: string | null;
}

export interface Domain {
    domainId: string;
    name: string;
    description: string;
}

export interface Researcher {
    researcherId: string;
    name: string;
    biographie: string;
    domains: Domain[];
    createdAt: string;
    photoUrl: string | null;
}
