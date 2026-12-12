import { beforeEach, describe, expect, it } from "vitest"
import { useCartStore } from "./cart-store"
import { mockProduct } from "@/test/fixtures"

describe("useCartStore", () => {
  beforeEach(() => {
    useCartStore.setState({ items: [] })
  })

  it("agrega un producto nuevo con cantidad 1 por defecto", () => {
    useCartStore.getState().addItem(mockProduct())

    const state = useCartStore.getState()
    expect(state.items).toHaveLength(1)
    expect(state.items[0].quantity).toBe(1)
    expect(state.getItemCount()).toBe(1)
    expect(state.getSubtotal()).toBe(100)
  })

  it("suma la cantidad cuando el producto ya esta en el carrito", () => {
    const store = useCartStore.getState()
    store.addItem(mockProduct())
    store.addItem(mockProduct(), 2)

    const state = useCartStore.getState()
    expect(state.items).toHaveLength(1)
    expect(state.items[0].quantity).toBe(3)
    expect(state.getSubtotal()).toBe(300)
  })

  it("acumula productos distintos en el subtotal y en el conteo", () => {
    const store = useCartStore.getState()
    store.addItem(mockProduct())
    store.addItem(mockProduct({ id: "prod-2", price: 25.5 }), 2)

    const state = useCartStore.getState()
    expect(state.items).toHaveLength(2)
    expect(state.getItemCount()).toBe(3)
    expect(state.getSubtotal()).toBe(151)
  })

  it("updateQuantity cambia la cantidad y elimina si llega a 0", () => {
    const store = useCartStore.getState()
    store.addItem(mockProduct())

    store.updateQuantity("prod-1", 5)
    expect(useCartStore.getState().items[0].quantity).toBe(5)

    store.updateQuantity("prod-1", 0)
    expect(useCartStore.getState().items).toHaveLength(0)
  })

  it("removeItem quita solo el producto indicado", () => {
    const store = useCartStore.getState()
    store.addItem(mockProduct())
    store.addItem(mockProduct({ id: "prod-2" }))

    store.removeItem("prod-1")

    const items = useCartStore.getState().items
    expect(items).toHaveLength(1)
    expect(items[0].product.id).toBe("prod-2")
  })

  it("clearCart vacia el carrito", () => {
    const store = useCartStore.getState()
    store.addItem(mockProduct(), 3)

    store.clearCart()

    const state = useCartStore.getState()
    expect(state.items).toHaveLength(0)
    expect(state.getSubtotal()).toBe(0)
    expect(state.getItemCount()).toBe(0)
  })
})
