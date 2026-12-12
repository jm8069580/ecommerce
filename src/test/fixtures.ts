import type { Product } from "@/types"

export function mockProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: "prod-1",
    name: "Laptop",
    slug: "laptop",
    brand: "HP",
    category: "computadoras",
    categoryId: "cat-1",
    brandId: "brand-1",
    price: 100,
    images: ["https://example.com/laptop.jpg"],
    description: "Laptop de prueba",
    specs: {},
    stock: 10,
    isNew: false,
    isFeatured: false,
    rating: 4.5,
    ...overrides,
  }
}
