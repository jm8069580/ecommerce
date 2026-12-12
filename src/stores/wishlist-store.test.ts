import { beforeEach, describe, expect, it, vi, type Mock } from "vitest"

vi.mock("@/lib/api", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}))

import { api } from "@/lib/api"
import { useWishlistStore } from "./wishlist-store"
import { mockProduct } from "@/test/fixtures"

const mockGet = api.get as unknown as Mock
const mockPost = api.post as unknown as Mock
const mockDelete = api.delete as unknown as Mock

describe("useWishlistStore", () => {
  const product = mockProduct()

  beforeEach(() => {
    vi.clearAllMocks()
    useWishlistStore.setState({
      items: [],
      loading: false,
      error: null,
      hydrated: false,
    })
  })

  it("fetchWishlist carga los favoritos y marca hydrated", async () => {
    mockGet.mockResolvedValue([product])

    await useWishlistStore.getState().fetchWishlist()

    const state = useWishlistStore.getState()
    expect(state.items).toHaveLength(1)
    expect(state.hydrated).toBe(true)
    expect(state.loading).toBe(false)
    expect(state.error).toBeNull()
  })

  it("fetchWishlist guarda el error y aun asi marca hydrated", async () => {
    mockGet.mockRejectedValue(new Error("sin conexion"))

    await useWishlistStore.getState().fetchWishlist()

    const state = useWishlistStore.getState()
    expect(state.error).toBe("sin conexion")
    expect(state.hydrated).toBe(true)
    expect(state.items).toHaveLength(0)
  })

  it("toggleWishlist agrega de forma optimista y confirma con la API", async () => {
    mockPost.mockResolvedValue({})

    await useWishlistStore.getState().toggleWishlist(product)

    const state = useWishlistStore.getState()
    expect(state.items).toHaveLength(1)
    expect(state.isInWishlist("prod-1")).toBe(true)
    expect(mockPost).toHaveBeenCalledWith("/wishlist/prod-1")
  })

  it("toggleWishlist revierte la lista si la API falla al agregar", async () => {
    mockPost.mockRejectedValue(new Error("fallo al guardar"))

    await useWishlistStore.getState().toggleWishlist(product)

    const state = useWishlistStore.getState()
    expect(state.items).toHaveLength(0)
    expect(state.error).toBe("fallo al guardar")
  })

  it("toggleWishlist quita de forma optimista y llama DELETE", async () => {
    useWishlistStore.setState({ items: [product] })
    mockDelete.mockResolvedValue({})

    await useWishlistStore.getState().toggleWishlist(product)

    expect(useWishlistStore.getState().items).toHaveLength(0)
    expect(mockDelete).toHaveBeenCalledWith("/wishlist/prod-1")
  })

  it("toggleWishlist restaura el item si falla al quitar", async () => {
    useWishlistStore.setState({ items: [product] })
    mockDelete.mockRejectedValue(new Error("fallo al quitar"))

    await useWishlistStore.getState().toggleWishlist(product)

    const state = useWishlistStore.getState()
    expect(state.items).toHaveLength(1)
    expect(state.error).toBe("fallo al quitar")
  })

  it("clearWishlist vacia la lista y confirma con la API", async () => {
    useWishlistStore.setState({ items: [product] })
    mockDelete.mockResolvedValue({})

    await useWishlistStore.getState().clearWishlist()

    expect(useWishlistStore.getState().items).toHaveLength(0)
    expect(mockDelete).toHaveBeenCalledWith("/wishlist")
  })

  it("clearWishlist restaura la lista si la API falla", async () => {
    useWishlistStore.setState({ items: [product] })
    mockDelete.mockRejectedValue(new Error("fallo"))

    await useWishlistStore.getState().clearWishlist()

    expect(useWishlistStore.getState().items).toHaveLength(1)
  })
})
