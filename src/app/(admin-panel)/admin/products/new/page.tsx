"use client"

import { useRouter } from "next/navigation"
import { ProductForm } from "@/components/admin/ProductForm"
import { api } from "@/lib/api"

export default function NewProductPage() {
  const router = useRouter()

  return (
    <ProductForm
      title="Nuevo Producto"
      subtitle="Agrega un nuevo producto al catalogo"
      submitLabel="Guardar Producto"
      onSubmit={async (data, images) => {
        await api.post("/products", {
          ...data,
          images: images.map((img) => img.url),
        })
        router.push("/admin/products")
      }}
    />
  )
}
