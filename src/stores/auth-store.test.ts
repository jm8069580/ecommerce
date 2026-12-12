import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  getAccessToken: vi.fn(),
  getMe: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  forgotPassword: vi.fn(),
  resetPassword: vi.fn(),
  changePassword: vi.fn(),
}))

vi.mock("@/lib/api", () => ({
  authStorage: { getAccessToken: mocks.getAccessToken },
  getMe: mocks.getMe,
  login: mocks.login,
  register: mocks.register,
  logout: mocks.logout,
  forgotPassword: mocks.forgotPassword,
  resetPassword: mocks.resetPassword,
  changePassword: mocks.changePassword,
}))

import { useAuthStore } from "./auth-store"
import type { AuthUser } from "@/lib/api"

const mockUser: AuthUser = {
  id: "user-1",
  name: "Juan Perez",
  email: "juan@example.com",
  phone: null,
  avatar: null,
  role: "customer",
  status: "ACTIVE",
}

describe("useAuthStore", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.setState({ user: null, status: "unauthenticated" })
  })

  it("init sin token queda unauthenticated y no llama a getMe", async () => {
    mocks.getAccessToken.mockReturnValue(null)

    await useAuthStore.getState().init()

    expect(useAuthStore.getState().status).toBe("unauthenticated")
    expect(mocks.getMe).not.toHaveBeenCalled()
  })

  it("init con token valido carga el usuario autenticado", async () => {
    mocks.getAccessToken.mockReturnValue("token-1")
    mocks.getMe.mockResolvedValue(mockUser)

    await useAuthStore.getState().init()

    const state = useAuthStore.getState()
    expect(state.status).toBe("authenticated")
    expect(state.user?.email).toBe("juan@example.com")
  })

  it("init con token invalido vuelve a unauthenticated", async () => {
    mocks.getAccessToken.mockReturnValue("token-malo")
    mocks.getMe.mockRejectedValue(new Error("401"))

    await useAuthStore.getState().init()

    expect(useAuthStore.getState().status).toBe("unauthenticated")
    expect(useAuthStore.getState().user).toBeNull()
  })

  it("login guarda el usuario y marca authenticated", async () => {
    mocks.login.mockResolvedValue({
      accessToken: "a",
      refreshToken: "r",
      user: mockUser,
    })

    await useAuthStore.getState().login("juan@example.com", "secreto")

    expect(mocks.login).toHaveBeenCalledWith("juan@example.com", "secreto")
    expect(useAuthStore.getState().status).toBe("authenticated")
    expect(useAuthStore.getState().user?.id).toBe("user-1")
  })

  it("login fallido propaga el error y no autentica", async () => {
    mocks.login.mockRejectedValue(new Error("Credenciales invalidas"))

    await expect(
      useAuthStore.getState().login("juan@example.com", "mal"),
    ).rejects.toThrow("Credenciales invalidas")
    expect(useAuthStore.getState().status).toBe("unauthenticated")
  })

  it("register guarda el usuario nuevo como authenticated", async () => {
    mocks.register.mockResolvedValue({
      accessToken: "a",
      refreshToken: "r",
      user: mockUser,
    })

    await useAuthStore.getState().register("Juan Perez", "juan@example.com", "secreto")

    expect(useAuthStore.getState().status).toBe("authenticated")
  })

  it("logout limpia la sesion", async () => {
    mocks.logout.mockResolvedValue(undefined)
    useAuthStore.setState({ user: mockUser, status: "authenticated" })

    await useAuthStore.getState().logout()

    expect(mocks.logout).toHaveBeenCalledTimes(1)
    expect(useAuthStore.getState().user).toBeNull()
    expect(useAuthStore.getState().status).toBe("unauthenticated")
  })

  it("forgotPassword, resetPassword y changePassword devuelven el mensaje", async () => {
    mocks.forgotPassword.mockResolvedValue({ message: "Revisa tu email" })
    mocks.resetPassword.mockResolvedValue({ message: "Contraseña actualizada" })
    mocks.changePassword.mockResolvedValue({ message: "Contraseña cambiada" })

    const store = useAuthStore.getState()
    await expect(store.forgotPassword("juan@example.com")).resolves.toBe(
      "Revisa tu email",
    )
    await expect(store.resetPassword("tok", "nueva123")).resolves.toBe(
      "Contraseña actualizada",
    )
    await expect(store.changePassword("vieja", "nueva123")).resolves.toBe(
      "Contraseña cambiada",
    )
  })
})
