"use client"

import { useRouter } from "next/navigation"
import * as React from "react"

import { useAuth } from "@/components/auth-provider"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { ApiError } from "@/lib/api"

export default function SettingsPage() {
    const router = useRouter()
    const { user, isLoading, updateProfile, updatePassword } = useAuth()

    const [email, setEmail] = React.useState(user?.email ?? "")
    const [username, setUsername] = React.useState(user?.username ?? "")
    const [currentPassword, setCurrentPassword] = React.useState("")
    const [newPassword, setNewPassword] = React.useState("")
    const [profileMessage, setProfileMessage] = React.useState<string | null>(null)
    const [passwordMessage, setPasswordMessage] = React.useState<string | null>(null)
    const [profileError, setProfileError] = React.useState<string | null>(null)
    const [passwordError, setPasswordError] = React.useState<string | null>(null)
    const [isProfileSubmitting, setIsProfileSubmitting] = React.useState(false)
    const [isPasswordSubmitting, setIsPasswordSubmitting] = React.useState(false)

    React.useEffect(() => {
        if (!isLoading && !user) {
            router.replace("/login")
            return
        }

    }, [isLoading, user, router])

    async function onProfileSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setProfileError(null)
        setProfileMessage(null)
        setIsProfileSubmitting(true)

        try {
            await updateProfile({ email, username })
            setProfileMessage("Profile updated")
        } catch (submitError) {
            if (submitError instanceof ApiError) {
                setProfileError(submitError.data?.message ?? "Could not update profile")
            } else {
                setProfileError("Something went wrong")
            }
        } finally {
            setIsProfileSubmitting(false)
        }
    }

    async function onPasswordSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()
        setPasswordError(null)
        setPasswordMessage(null)
        setIsPasswordSubmitting(true)

        try {
            await updatePassword({ currentPassword, newPassword })
            setPasswordMessage("Password updated")
            setCurrentPassword("")
            setNewPassword("")
        } catch (submitError) {
            if (submitError instanceof ApiError) {
                setPasswordError(submitError.data?.message ?? "Could not update password")
            } else {
                setPasswordError("Something went wrong")
            }
        } finally {
            setIsPasswordSubmitting(false)
        }
    }

    if (isLoading || !user) {
        return <p className="text-sm text-muted-foreground">Loading settings...</p>
    }

    return (
        <Card className="mx-auto max-w-xl">
            <CardHeader>
                <CardTitle>Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                <form onSubmit={onProfileSubmit} className="space-y-4">
                    <p className="text-sm font-medium">Profile</p>
                    <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            required
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="username">Username</Label>
                        <Input
                            id="username"
                            value={username}
                            onChange={(event) => setUsername(event.target.value)}
                            required
                        />
                    </div>
                    {profileError ? <p className="text-xs text-destructive">{profileError}</p> : null}
                    {profileMessage ? <p className="text-xs text-emerald-600">{profileMessage}</p> : null}
                    <Button type="submit" disabled={isProfileSubmitting}>
                        {isProfileSubmitting ? "Saving..." : "Save profile"}
                    </Button>
                </form>

                <Separator />

                <form onSubmit={onPasswordSubmit} className="space-y-4">
                    <p className="text-sm font-medium">Password</p>
                    <div className="space-y-2">
                        <Label htmlFor="currentPassword">Current password</Label>
                        <Input
                            id="currentPassword"
                            type="password"
                            value={currentPassword}
                            onChange={(event) => setCurrentPassword(event.target.value)}
                            required
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="newPassword">New password</Label>
                        <Input
                            id="newPassword"
                            type="password"
                            value={newPassword}
                            onChange={(event) => setNewPassword(event.target.value)}
                            required
                        />
                    </div>
                    {passwordError ? <p className="text-xs text-destructive">{passwordError}</p> : null}
                    {passwordMessage ? <p className="text-xs text-emerald-600">{passwordMessage}</p> : null}
                    <Button type="submit" disabled={isPasswordSubmitting}>
                        {isPasswordSubmitting ? "Updating..." : "Update password"}
                    </Button>
                </form>
            </CardContent>
        </Card>
    )
}