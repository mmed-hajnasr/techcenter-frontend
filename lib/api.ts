import { Actualite, Publication, Domain, Researcher } from "./types";

const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ?? "http://localhost:8080"

type RequestOptions = {
    method?: "GET" | "POST" | "PUT" | "DELETE"
    token?: string | null
    body?: unknown
}

export type AuthResponse = {
    userId: string
    email: string
    username: string
    role: "ADMIN" | "MODERATOR" | "USER" | null
    createdAt: string
    accessToken: string | null
    expiresInSeconds: number
}

/** Decode JWT payload without a library to extract the role claim. */
export function decodeJwtRole(token: string): "ADMIN" | "MODERATOR" | "USER" | null {
    try {
        const payload = token.split(".")[1]
        const decoded = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")))
        // Spring Boot Security may store role as 'role', 'roles', or 'authorities'
        const raw: unknown = decoded.role ?? decoded.roles?.[0] ?? decoded.authorities?.[0]
        if (raw === "ADMIN" || raw === "MODERATOR" || raw === "USER") return raw
        // Spring Boot often prefixes with ROLE_
        if (typeof raw === "string") {
            const stripped = raw.replace(/^ROLE_/, "")
            if (stripped === "ADMIN" || stripped === "MODERATOR" || stripped === "USER") return stripped
        }
        return null
    } catch {
        return null
    }
}

export type ProfileUpdatePayload = {
    email: string
    username: string
}

export type PasswordUpdatePayload = {
    currentPassword: string
    newPassword: string
}

export type ApiErrorData = {
    error?: string
    message?: string
}

export class ApiError extends Error {
    status: number
    data: ApiErrorData | null

    constructor(status: number, data: ApiErrorData | null) {
        super(data?.message ?? `Request failed with status ${status}`)
        this.status = status
        this.data = data
    }
}

async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const headers: HeadersInit = {
        "Content-Type": "application/json",
    }

    if (options.token) {
        headers.Authorization = `Bearer ${options.token}`
    }

    const response = await fetch(`${API_BASE_URL}${path}`, {
        method: options.method ?? "GET",
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined,
    })

    if (!response.ok) {
        let data: ApiErrorData | null = null
        try {
            data = (await response.json()) as ApiErrorData
        } catch {
            data = null
        }
        throw new ApiError(response.status, data)
    }

    if (response.status === 204) {
        return {} as T
    }

    return (await response.json()) as T
}

export const authApi = {
    signup(payload: { email: string; username: string; password: string }) {
        return apiRequest<AuthResponse>("/signup", {
            method: "POST",
            body: payload,
        })
    },

    login(payload: { identifier: string; password: string }) {
        return apiRequest<AuthResponse>("/login", {
            method: "POST",
            body: payload,
        })
    },

    me(token: string) {
        return apiRequest<AuthResponse>("/user/me", {
            method: "GET",
            token,
        })
    },

    updateProfile(token: string, payload: ProfileUpdatePayload) {
        return apiRequest<AuthResponse>("/user/me/profile", {
            method: "PUT",
            token,
            body: payload,
        })
    },

    updatePassword(token: string, payload: PasswordUpdatePayload) {
        return apiRequest<void>("/user/me/password", {
            method: "PUT",
            token,
            body: payload,
        })
    },
}

export const publicApi = {
    getActualites() {
        return apiRequest<Actualite[]>("/user/actualites");
    },
    getActualiteById(id: string) {
        return apiRequest<Actualite[]>("/user/actualites").then(
            (list) => list.find((a) => a.actualiteId === id) ?? null
        );
    },
    getPublications() {
        return apiRequest<Publication[]>("/admin/publications");
    },
    getPublicationById(id: string) {
        return apiRequest<Publication[]>("/admin/publications").then(
            (list) => list.find((p) => p.publicationId === id) ?? null
        );
    },
    getDomains() {
        return apiRequest<Domain[]>("/admin/domains");
    },
    getResearchers() {
        return apiRequest<Researcher[]>("/admin/researchers");
    },
    getResearcherById(id: string) {
        return apiRequest<Researcher[]>("/admin/researchers").then(
            (list) => list.find((r) => r.researcherId === id) ?? null
        );
    },
}

export const moderatorApi = {
    createActualite(
        token: string,
        payload: { titre: string; contenu: string; datePublication?: string; estEnAvant?: boolean }
    ) {
        return apiRequest<Actualite>("/moderator/actualites", {
            method: "POST",
            token,
            body: payload,
        })
    },
    uploadActualitePhoto(id: string, token: string, photo: File) {
        const formData = new FormData()
        formData.append("photo", photo)
        return fetch(`${API_BASE_URL}/moderator/actualites/${id}/photo`, {
            method: "PUT",
            headers: { Authorization: `Bearer ${token}` },
            body: formData,
        }).then(async (res) => {
            if (!res.ok) {
                const data = await res.json().catch(() => null)
                throw new ApiError(res.status, data)
            }
            return res.json() as Promise<Actualite>
        })
    },
    deleteActualite(id: string, token: string) {
        return apiRequest<void>(`/moderator/actualites/${id}`, {
            method: "DELETE",
            token,
        })
    },
    updateActualite(
        id: string,
        token: string,
        payload: { titre: string; contenu: string; datePublication?: string; estEnAvant?: boolean }
    ) {
        return apiRequest<Actualite>(`/moderator/actualites/${id}`, {
            method: "PUT",
            token,
            body: payload,
        })
    },
}

export const adminApi = {
    deletePublication(id: string, token: string) {
        return apiRequest<void>(`/admin/publications/${id}`, {
            method: "DELETE",
            token,
        })
    },
    deleteResearcher(id: string, token: string) {
        return apiRequest<void>(`/admin/researchers/${id}`, {
            method: "DELETE",
            token,
        })
    },
    createDomain(token: string, payload: { name: string; description?: string }) {
        return apiRequest<Domain>("/admin/domains", {
            method: "POST",
            token,
            body: payload,
        })
    },
    updateDomain(id: string, token: string, payload: { name: string; description?: string }) {
        return apiRequest<Domain>(`/admin/domains/${id}`, {
            method: "PUT",
            token,
            body: payload,
        })
    },
    deleteDomain(id: string, token: string) {
        return apiRequest<void>(`/admin/domains/${id}`, {
            method: "DELETE",
            token,
        })
    },
    createResearcher(
        token: string,
        payload: { name: string; biographie?: string; domainIds: string[] }
    ) {
        return apiRequest<Researcher>("/admin/researchers", {
            method: "POST",
            token,
            body: payload,
        })
    },
    updateResearcher(
        id: string,
        token: string,
        payload: { name: string; biographie?: string; domainIds: string[] }
    ) {
        return apiRequest<Researcher>(`/admin/researchers/${id}`, {
            method: "PUT",
            token,
            body: payload,
        })
    },
    uploadResearcherPhoto(id: string, token: string, photo: File) {
        const formData = new FormData()
        formData.append("photo", photo)
        return fetch(`${API_BASE_URL}/admin/researchers/${id}/photo`, {
            method: "PUT",
            headers: { Authorization: `Bearer ${token}` },
            body: formData,
        }).then(async (res) => {
            if (!res.ok) {
                const data = await res.json().catch(() => null)
                throw new ApiError(res.status, data)
            }
            return res.json() as Promise<Researcher>
        })
    },
    createPublication(
        token: string,
        payload: { titre: string; resume?: string; doi?: string; datePublication?: string; researcherIds: string[] }
    ) {
        return apiRequest<Publication>("/admin/publications", {
            method: "POST",
            token,
            body: payload,
        })
    },
    updatePublication(
        id: string,
        token: string,
        payload: { titre: string; resume?: string; doi?: string; datePublication?: string; researcherIds: string[] }
    ) {
        return apiRequest<Publication>(`/admin/publications/${id}`, {
            method: "PUT",
            token,
            body: payload,
        })
    },
    generateNewsArticle(id: string, token: string) {
        return apiRequest<{ headline: string; article: string }>(
            `/admin/ai/publications/${id}/news-article`,
            { method: "POST", token }
        )
    },
    generatePublicationPaper(id: string, token: string) {
        return apiRequest<{ title: string; resume: string }>(
            `/admin/ai/publications/${id}/paper`,
            { method: "POST", token }
        )
    },
    generateResearcherBiography(id: string, token: string) {
        return apiRequest<{ name: string; biography: string; researchAreas: string[] }>(
            `/admin/ai/researchers/${id}/biography`,
            { method: "POST", token }
        )
    },
    uploadPublicationPdf(id: string, token: string, pdf: File) {
        const formData = new FormData()
        formData.append("pdf", pdf)
        return fetch(`${API_BASE_URL}/admin/publications/${id}/pdf`, {
            method: "PUT",
            headers: { Authorization: `Bearer ${token}` },
            body: formData,
        }).then(async (res) => {
            if (!res.ok) {
                const data = await res.json().catch(() => null)
                throw new ApiError(res.status, data)
            }
            return res.json() as Promise<Publication>
        })
    },
}