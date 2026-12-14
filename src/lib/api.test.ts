import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"
import {
  ApiError,
  api,
  authStorage,
  changePassword,
  forgotPassword,
  getMe,
  login,
  logout,
  register,
  resetPassword,
  type AuthResponse,
} from "./api"

const fetchMock = vi.fn()

function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get: (name: string) =>
        name.toLowerCase() === "content-type" ? "application/json" : null,
    },
    json: async () => body,
  } as unknown as Response
}

function authResponse(
  accessToken = "access-1",
  refreshToken = "refresh-1",
): AuthResponse {
  return {
    accessToken,
    refreshToken,
    user: {
      id: "user-1",
      name: "Juan Perez",
      email: "juan@example.com",
      phone: null,
      avatar: null,
      role: "customer",
      status: "ACTIVE",
    },
  }
}

describe("authStorage", () => {
  beforeEach(() => {
    authStorage.clear()
    localStorage.clear()
  })

  it("persiste tokens y usuario, y lee el usuario parseado", () => {
    authStorage.setAuth(authResponse())

    expect(authStorage.getAccessToken()).toBe("access-1")
    expect(authStorage.getRefreshToken()).toBe("refresh-1")
    expect(authStorage.getUser()?.email).toBe("juan@example.com")
    expect(document.cookie).toContain("auth_token=access-1")
  })

  it("devuelve null si el usuario guardado no es JSON valido", () => {
    localStorage.setItem("bts_user", "{roto")

    expect(authStorage.getUser()).toBeNull()
  })

  it("clear elimina tokens, usuario y cookies de sesion", () => {
    authStorage.setAuth(authResponse())
    authStorage.clear()

    expect(authStorage.getAccessToken()).toBeNull()
    expect(authStorage.getRefreshToken()).toBeNull()
    expect(authStorage.getUser()).toBeNull()
    expect(document.cookie).not.toContain("auth_token=access-1")
  })
})

describe("api (cliente HTTP)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    authStorage.clear()
    localStorage.clear()
    fetchMock.mockReset()
    vi.stubGlobal("fetch", fetchMock)
  })

  afterAll(() => {
    vi.unstubAllGlobals()
  })

  it("adjunta el Authorization y devuelve el JSON parseado", async () => {
    authStorage.setAuth(authResponse())
    fetchMock.mockResolvedValue(jsonResponse(200, { hola: "mundo" }))

    const result = await api.get<{ hola: string }>("/products")

    expect(result.hola).toBe("mundo")
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain("/products")
    expect((init.headers as Record<string, string>).Authorization).toBe(
      "Bearer access-1",
    )
  })

  it("lanza ApiError con el mensaje del backend", async () => {
    fetchMock.mockResolvedValue(jsonResponse(404, { message: "No encontrado" }))

    await expect(api.get("/products/x")).rejects.toMatchObject({
      status: 404,
      message: "No encontrado",
    })
    await expect(api.get("/products/x")).rejects.toBeInstanceOf(ApiError)
  })

  it("une los mensajes de validacion cuando vienen como arreglo", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(400, { message: ["El email es requerido", "Invalido"] }),
    )

    await expect(api.post("/auth/register", {})).rejects.toMatchObject({
      message: "El email es requerido, Invalido",
    })
  })

  it("ante un 401 refresca el token y reintenta con el nuevo access token", async () => {
    authStorage.setAuth(authResponse("access-viejo", "refresh-1"))
    const queue = [
      jsonResponse(401, { message: "Unauthorized" }),
      jsonResponse(200, { secreto: 42 }),
    ]
    fetchMock.mockImplementation(async (url: string) => {
      if (url.includes("/auth/refresh")) {
        return jsonResponse(200, authResponse("access-nuevo", "refresh-2"))
      }
      return queue.shift()
    })

    const result = await api.get<{ secreto: number }>("/auth/me")

    expect(result.secreto).toBe(42)
    expect(authStorage.getAccessToken()).toBe("access-nuevo")
    const retryInit = fetchMock.mock.calls[2][1] as RequestInit
    expect((retryInit.headers as Record<string, string>).Authorization).toBe(
      "Bearer access-nuevo",
    )
  })

  it("refreshes concurrentes comparten una sola llamada de refresh (single-flight)", async () => {
    authStorage.setAuth(authResponse("access-viejo", "refresh-1"))
    const queue = [
      jsonResponse(401, { message: "Unauthorized" }),
      jsonResponse(401, { message: "Unauthorized" }),
      jsonResponse(200, { n: 1 }),
      jsonResponse(200, { n: 2 }),
    ]
    fetchMock.mockImplementation(async (url: string) => {
      if (url.includes("/auth/refresh")) {
        return jsonResponse(200, authResponse("access-nuevo", "refresh-2"))
      }
      return queue.shift()
    })

    const [a, b] = await Promise.all([
      api.get<{ n: number }>("/a"),
      api.get<{ n: number }>("/b"),
    ])

    expect(a.n).toBe(1)
    expect(b.n).toBe(2)
    const refreshCalls = fetchMock.mock.calls.filter(([url]) =>
      String(url).includes("/auth/refresh"),
    )
    expect(refreshCalls).toHaveLength(1)
  })

  it("si el refresh falla limpia la sesion y notifica unauthorized", async () => {
    authStorage.setAuth(authResponse("access-viejo", "refresh-malo"))
    const dispatchSpy = vi.spyOn(window, "dispatchEvent")
    fetchMock.mockImplementation(async (url: string) => {
      if (url.includes("/auth/refresh")) {
        return jsonResponse(401, { message: "refresh invalido" })
      }
      return jsonResponse(401, { message: "Unauthorized" })
    })

    await expect(api.get("/auth/me")).rejects.toMatchObject({
      status: 401,
      message: "Unauthorized",
    })
    expect(authStorage.getAccessToken()).toBeNull()
    const eventTypes = dispatchSpy.mock.calls.map(
      ([event]) => (event as Event).type,
    )
    expect(eventTypes).toContain("bts:unauthorized")
  })

  it("un 401 en login no intenta refresh", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(401, { message: "Credenciales invalidas" }),
    )

    await expect(login("juan@example.com", "mal")).rejects.toMatchObject({
      status: 401,
      message: "Credenciales invalidas",
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it("login exitoso guarda la sesion", async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, authResponse()))

    await login("juan@example.com", "secreto")

    expect(authStorage.getAccessToken()).toBe("access-1")
    expect(authStorage.getUser()?.email).toBe("juan@example.com")
  })

  it("usa data.error cuando el backend no manda message", async () => {
    fetchMock.mockResolvedValue(jsonResponse(400, { error: "Datos invalidos" }))

    await expect(api.get("/products")).rejects.toMatchObject({
      status: 400,
      message: "Datos invalidos",
    })
  })

  it("cae al mensaje generico si el cuerpo de error no es JSON", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 500,
      headers: {
        get: (name: string) =>
          name.toLowerCase() === "content-type" ? "text/plain" : null,
      },
      json: async () => {
        throw new Error("not json")
      },
    } as unknown as Response)

    await expect(api.get("/products")).rejects.toMatchObject({
      status: 500,
      message: "Request failed with status 500",
    })
  })

  it("devuelve undefined si la respuesta exitosa no es JSON", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 204,
      headers: { get: () => "text/plain" },
      json: async () => {
        throw new Error("sin cuerpo")
      },
    } as unknown as Response)

    await expect(api.get("/ping")).resolves.toBeUndefined()
  })

  it("put/patch/delete/upload usan el metodo y cuerpo correctos", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { ok: true }))

    await api.put("/config", { a: 1 })
    await api.patch("/auth/me/preferences", { emailNotifications: false })
    await api.delete("/addresses/1")
    const formData = new FormData()
    formData.set("image", new Blob(["x"]), "x.png")
    await api.upload("/upload", formData)

    const methods = fetchMock.mock.calls.map(
      ([, init]) => (init as RequestInit).method,
    )
    expect(methods).toEqual(["PUT", "PATCH", "DELETE", "POST"])
    const uploadInit = fetchMock.mock.calls[3][1] as RequestInit
    expect(uploadInit.body).toBe(formData)
  })

  it("register guarda la sesion y getMe pide el usuario actual", async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, authResponse()))
    await register("Juan Perez", "juan@example.com", "Clave123")
    expect(authStorage.getAccessToken()).toBe("access-1")

    fetchMock.mockResolvedValue(jsonResponse(200, { id: "user-1" }))
    const me = await getMe()
    expect(me.id).toBe("user-1")
    const url = String(fetchMock.mock.calls[1][0])
    expect(url).toContain("/auth/me")
  })

  it("forgot/reset/change-password pegan a sus endpoints", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { message: "ok" }))

    await expect(forgotPassword("juan@example.com")).resolves.toEqual({
      message: "ok",
    })
    await expect(resetPassword("tok", "Clave123")).resolves.toEqual({
      message: "ok",
    })
    await expect(
      changePassword("Clave123", "NuevaClave123"),
    ).resolves.toEqual({ message: "ok" })

    const urls = fetchMock.mock.calls.map(([url]) => String(url))
    expect(urls[0]).toContain("/auth/forgot-password")
    expect(urls[1]).toContain("/auth/reset-password")
    expect(urls[2]).toContain("/auth/change-password")
  })

  it("logout limpia la sesion y notifica unauthorized", async () => {
    authStorage.setAuth(authResponse())
    const dispatchSpy = vi.spyOn(window, "dispatchEvent")

    await logout()

    expect(authStorage.getAccessToken()).toBeNull()
    const eventTypes = dispatchSpy.mock.calls.map(
      ([event]) => (event as Event).type,
    )
    expect(eventTypes).toContain("bts:unauthorized")
  })
})
