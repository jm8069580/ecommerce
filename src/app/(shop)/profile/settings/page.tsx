"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Loader2, Save, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { useAuthStore } from "@/stores/auth-store"
import { api, type UserPreferences } from "@/lib/api"
import { strongPasswordSchema } from "@/lib/password-policy"

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "La contraseña actual es requerida"),
    newPassword: strongPasswordSchema,
    confirmPassword: strongPasswordSchema,
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  })

type ChangePasswordFormData = z.infer<typeof changePasswordSchema>

export default function SettingsPage() {
  const router = useRouter()
  const user = useAuthStore((state) => state.user)
  const init = useAuthStore((state) => state.init)
  const logout = useAuthStore((state) => state.logout)

  const [preferences, setPreferences] = useState<UserPreferences>({
    emailNotifications: true,
    promoNotifications: true,
    productNotifications: false,
    cartReminders: true,
    preferredLanguage: "es",
    preferredCurrency: "usd",
    searchHistory: true,
    publicProfile: false,
  })
  const [settingsSuccess, setSettingsSuccess] = useState<string | null>(null)
  const [settingsError, setSettingsError] = useState<string | null>(null)
  const [savingPrefs, setSavingPrefs] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [accountError, setAccountError] = useState<string | null>(null)

  // Una vez que el usuario edita una preferencia, un fetch tardio del
  // store (init/refetch de /auth/me) no debe revertir su cambio: solo se
  // sincroniza desde el store mientras el formulario esta intacto.
  const preferencesEditedRef = useRef(false)

  useEffect(() => {
    if (user?.preferences && !preferencesEditedRef.current) {
      // Sincroniza el store externo (usuario autenticado) con el estado
      // local del formulario al montar.
      setPreferences(user.preferences)
    }
  }, [user?.preferences])

  const updatePreference = <K extends keyof UserPreferences>(
    key: K,
    value: UserPreferences[K]
  ) => {
    preferencesEditedRef.current = true
    setPreferences((prev) => ({ ...prev, [key]: value }))
    setSettingsSuccess(null)
  }

  const handleSavePreferences = async () => {
    setSettingsSuccess(null)
    setSettingsError(null)
    setSavingPrefs(true)
    try {
      await api.patch<UserPreferences>("/auth/me/preferences", preferences)
      setSettingsSuccess("Preferencias guardadas correctamente")
      await init()
    } catch (err) {
      setSettingsError(
        err instanceof Error ? err.message : "No se pudieron guardar las preferencias"
      )
    } finally {
      setSavingPrefs(false)
    }
  }

  const handleDownloadData = async () => {
    setAccountError(null)
    setDownloading(true)
    try {
      const data = await api.get<unknown>("/auth/me/download")
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      })
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = "basictech-mis-datos.json"
      link.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setAccountError(
        err instanceof Error ? err.message : "No se pudieron descargar tus datos"
      )
    } finally {
      setDownloading(false)
    }
  }

  const handleDeleteAccount = async () => {
    setAccountError(null)
    setDeleting(true)
    try {
      await api.delete("/auth/me")
      await logout()
      router.push("/")
    } catch (err) {
      setAccountError(
        err instanceof Error ? err.message : "No se pudo eliminar la cuenta"
      )
      setDeleting(false)
    }
  }

  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const changePassword = useAuthStore((state) => state.changePassword)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
  })

  const onChangePassword = async (data: ChangePasswordFormData) => {
    setPasswordSuccess(null)
    setPasswordError(null)
    try {
      const message = await changePassword(data.currentPassword, data.newPassword)
      setPasswordSuccess(message)
      reset()
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : "No se pudo cambiar la contraseña"
      )
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Configuracion</h2>
        <p className="text-muted-foreground">
          Administra las preferencias de tu cuenta
        </p>
      </div>

      {/* Change Password */}
      <Card>
        <CardHeader>
          <CardTitle>Cambiar contraseña</CardTitle>
          <CardDescription>
            Actualiza la contraseña de tu cuenta
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit(onChangePassword)}>
          <CardContent className="space-y-4">
            {passwordError && (
              <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive">
                {passwordError}
              </div>
            )}
            {passwordSuccess && (
              <div className="rounded-md bg-green-500/15 p-3 text-sm text-green-700 dark:text-green-400">
                {passwordSuccess}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="currentPassword">Contraseña actual</Label>
              <Input
                id="currentPassword"
                type="password"
                placeholder="••••••••"
                {...register("currentPassword")}
              />
              {errors.currentPassword && (
                <p className="text-sm text-destructive">{errors.currentPassword.message}</p>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="newPassword">Nueva contraseña</Label>
                <Input
                  id="newPassword"
                  type="password"
                  placeholder="••••••••"
                  {...register("newPassword")}
                />
                {errors.newPassword && (
                  <p className="text-sm text-destructive">{errors.newPassword.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirmar contraseña</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="••••••••"
                  {...register("confirmPassword")}
                />
                {errors.confirmPassword && (
                  <p className="text-sm text-destructive">{errors.confirmPassword.message}</p>
                )}
              </div>
            </div>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Guardando...
                </>
              ) : (
                "Cambiar contraseña"
              )}
            </Button>
          </CardContent>
        </form>
      </Card>

      {/* Notifications */}
      <Card>
        <CardHeader>
          <CardTitle>Notificaciones</CardTitle>
          <CardDescription>
            Configura como quieres recibir notificaciones
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Notificaciones por email</p>
              <p className="text-sm text-muted-foreground">
                Recibe actualizaciones de tus pedidos por email
              </p>
            </div>
            <Switch
              checked={preferences.emailNotifications}
              onCheckedChange={(checked) =>
                updatePreference("emailNotifications", checked)
              }
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Ofertas y promociones</p>
              <p className="text-sm text-muted-foreground">
                Recibe ofertas exclusivas y descuentos
              </p>
            </div>
            <Switch
              checked={preferences.promoNotifications}
              onCheckedChange={(checked) =>
                updatePreference("promoNotifications", checked)
              }
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Novedades de productos</p>
              <p className="text-sm text-muted-foreground">
                Enterate de nuevos productos y lanzamientos
              </p>
            </div>
            <Switch
              checked={preferences.productNotifications}
              onCheckedChange={(checked) =>
                updatePreference("productNotifications", checked)
              }
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Recordatorios de carrito</p>
              <p className="text-sm text-muted-foreground">
                Recibe recordatorios de productos en tu carrito
              </p>
            </div>
            <Switch
              checked={preferences.cartReminders}
              onCheckedChange={(checked) =>
                updatePreference("cartReminders", checked)
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* Preferences */}
      <Card>
        <CardHeader>
          <CardTitle>Preferencias</CardTitle>
          <CardDescription>
            Personaliza tu experiencia de compra
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Idioma</Label>
              <Select
                value={preferences.preferredLanguage}
                onValueChange={(value) =>
                  updatePreference("preferredLanguage", value)
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="es">Espanol</SelectItem>
                  <SelectItem value="en">English</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Moneda</Label>
              <Select
                value={preferences.preferredCurrency}
                onValueChange={(value) =>
                  updatePreference("preferredCurrency", value)
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="usd">Dolares ($)</SelectItem>
                  <SelectItem value="pen">Soles (S/)</SelectItem>
                  <SelectItem value="eur">Euros (€)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Privacy */}
      <Card>
        <CardHeader>
          <CardTitle>Privacidad</CardTitle>
          <CardDescription>
            Administra tu privacidad y datos
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Historial de busqueda</p>
              <p className="text-sm text-muted-foreground">
                Guardar historial de busquedas para mejorar recomendaciones
              </p>
            </div>
            <Switch
              checked={preferences.searchHistory}
              onCheckedChange={(checked) =>
                updatePreference("searchHistory", checked)
              }
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Perfil publico</p>
              <p className="text-sm text-muted-foreground">
                Permitir que otros usuarios vean tu perfil
              </p>
            </div>
            <Switch
              checked={preferences.publicProfile}
              onCheckedChange={(checked) =>
                updatePreference("publicProfile", checked)
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="border-destructive/50">
        <CardHeader>
          <CardTitle className="text-destructive">Zona de Peligro</CardTitle>
          <CardDescription>
            Acciones irreversibles para tu cuenta
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {accountError && (
            <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive">
              {accountError}
            </div>
          )}
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Descargar mis datos</p>
              <p className="text-sm text-muted-foreground">
                Descarga una copia de todos tus datos
              </p>
            </div>
            <Button
              variant="outline"
              onClick={handleDownloadData}
              disabled={downloading}
            >
              {downloading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Descargando...
                </>
              ) : (
                "Descargar"
              )}
            </Button>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Eliminar cuenta</p>
              <p className="text-sm text-muted-foreground">
                Elimina permanentemente tu cuenta y todos tus datos
              </p>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive">
                  <Trash2 className="mr-2 h-4 w-4" />
                  Eliminar
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Estas seguro?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta accion no se puede deshacer. Se eliminara permanentemente tu
                    cuenta y todos los datos asociados.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    onClick={handleDeleteAccount}
                    disabled={deleting}
                  >
                    {deleting ? "Eliminando..." : "Eliminar cuenta"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="space-y-3">
        {settingsError && (
          <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive">
            {settingsError}
          </div>
        )}
        {settingsSuccess && (
          <div className="rounded-md bg-green-500/15 p-3 text-sm text-green-700 dark:text-green-400">
            {settingsSuccess}
          </div>
        )}
        <div className="flex justify-end">
          <Button onClick={handleSavePreferences} disabled={savingPrefs}>
            {savingPrefs ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            Guardar Cambios
          </Button>
        </div>
      </div>
    </div>
  )
}
