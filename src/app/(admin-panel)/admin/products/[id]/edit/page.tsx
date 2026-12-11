"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  ProductForm,
  derivePublicId,
  type ProductFormData,
  type UploadedImage,
} from "@/components/admin/ProductForm"
import { api } from "@/lib/api"

interface AdminProductDetail {
  id: string
  name: string
  slug: string
  description: string
  price: number
  originalPrice?: number
  stock: number
  images: string[]
  isNew: boolean
  isFeatured: boolean
  categoryId?: string
  brandId?: string
}

export default function EditProductPage() {
  const router = useRouter()
  const params = useParams()
  const id = String(params.id)

  const [product, setProduct] = useState<AdminProductDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const data = await api.get<AdminProductDetail>(`/products/${id}`)
        setProduct(data)
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "No se pudo cargar el producto"
        )
      } finally {
        setLoading(false)
      }
    }

    fetchProduct()
  }, [id])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/admin/products">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <h1 className="text-2xl font-bold">Editar Producto</h1>
        </div>
        <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive">
          {error ?? "Producto no encontrado"}
        </div>
      </div>
    )
  }

  const initialValues: ProductFormData = {
    name: product.name,
    slug: product.slug,
    description: product.description ?? "",
    price: product.price,
    comparePrice: product.originalPrice,
    stock: product.stock,
    categoryId: product.categoryId ?? "",
    brandId: product.brandId ?? "",
    isNew: product.isNew,
    isFeatured: product.isFeatured,
  }

  const initialImages: UploadedImage[] = product.images.map((url) => ({
    url,
    publicId: derivePublicId(url),
  }))

  return (
    <ProductForm
      title="Editar Producto"
      subtitle="Modifica los datos del producto"
      submitLabel="Guardar Cambios"
      autoGenerateSlug={false}
      initialValues={initialValues}
      initialImages={initialImages}
      onSubmit={async (data, images) => {
        await api.put(`/products/${id}`, {
          ...data,
          images: images.map((img) => img.url),
        })
        router.push("/admin/products")
      }}
    />
  )
}
