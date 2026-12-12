import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"
import {
  ApiError,
  api,
  authStorage,
  login,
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
})
