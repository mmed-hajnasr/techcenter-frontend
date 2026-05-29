"use client"

import * as React from "react"

import {
    authApi,
    decodeJwtRole,
    type AuthResponse,
    type PasswordUpdatePayload,
    type ProfileUpdatePayload,
} from "@/lib/api"

const TOKEN_STORAGE_KEY = "techcenter-access-token"

type AuthContextValue = {
    user: AuthResponse | null
    token: string | null
    isAdmin: boolean
    isModerator: boolean
    isLoading: boolean
    login: (payload: { identifier: string; password: string }) => Promise<void>
    signup: (payload: {
        email: string
        username: string
        password: string
    }) => Promise<void>
    logout: () => void
    refreshUser: () => Promise<void>
    updateProfile: (payload: ProfileUpdatePayload) => Promise<void>
    updatePassword: (payload: PasswordUpdatePayload) => Promise<void>
}

const AuthContext = React.createContext<AuthContextValue | null>(null)

function getStoredToken() {
    if (typeof window === "undefined") {
        return null
    }

    return window.localStorage.getItem(TOKEN_STORAGE_KEY)
}

function setStoredToken(token: string | null) {
    if (typeof window === "undefined") {
        return
    }

    if (!token) {
        window.localStorage.removeItem(TOKEN_STORAGE_KEY)
        return
    }

    window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = React.useState<AuthResponse | null>(null)
    const [token, setToken] = React.useState<string | null>(null)
    const [isLoading, setIsLoading] = React.useState(true)

    const applyAuth = React.useCallback((response: AuthResponse, nextToken: string | null) => {
        setUser(response)
        setToken(nextToken)
        setStoredToken(nextToken)
    }, [])

    const clearAuth = React.useCallback(() => {
        setUser(null)
        setToken(null)
        setStoredToken(null)
    }, [])

    const refreshUser = React.useCallback(async () => {
        const currentToken = getStoredToken()
        if (!currentToken) {
            clearAuth()
            return
        }

        const me = await authApi.me(currentToken)
        applyAuth(me, currentToken)
    }, [applyAuth, clearAuth])

    React.useEffect(() => {
        async function bootstrap() {
            try {
                await refreshUser()
            } catch {
                clearAuth()
            } finally {
                setIsLoading(false)
            }
        }

        void bootstrap()
    }, [refreshUser, clearAuth])

    const login = React.useCallback(
        async (payload: { identifier: string; password: string }) => {
            const response = await authApi.login(payload)
            applyAuth(response, response.accessToken)
        },
        [applyAuth]
    )

    const signup = React.useCallback(
        async (payload: { email: string; username: string; password: string }) => {
            const response = await authApi.signup(payload)
            applyAuth(response, response.accessToken)
        },
        [applyAuth]
    )

    const logout = React.useCallback(() => {
        clearAuth()
    }, [clearAuth])

    const updateProfile = React.useCallback(
        async (payload: ProfileUpdatePayload) => {
            if (!token) {
                throw new Error("You must be logged in")
            }

            const response = await authApi.updateProfile(token, payload)
            setUser(response)
        },
        [token]
    )

    const updatePassword = React.useCallback(
        async (payload: PasswordUpdatePayload) => {
            if (!token) {
                throw new Error("You must be logged in")
            }

            await authApi.updatePassword(token, payload)
        },
        [token]
    )

    const value = React.useMemo(
        () => ({
            user,
            token,
            isAdmin: token ? decodeJwtRole(token) === "ADMIN" : false,
            isModerator: token ? ["ADMIN", "MODERATOR"].includes(decodeJwtRole(token) ?? "") : false,
            isLoading,
            login,
            signup,
            logout,
            refreshUser,
            updateProfile,
            updatePassword,
        }),
        [
            user,
            token,
            isLoading,
            login,
            signup,
            logout,
            refreshUser,
            updateProfile,
            updatePassword,
        ]
    )

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
    const context = React.useContext(AuthContext)
    if (!context) {
        throw new Error("useAuth must be used inside AuthProvider")
    }

    return context
}