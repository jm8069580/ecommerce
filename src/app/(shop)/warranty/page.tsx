import { InfoPage } from "@/components/layout/InfoPage"

export default function WarrantyPage() {
  return (
    <InfoPage
      title="Garantia"
      intro="Los productos que vendemos cuentan con la garantia del fabricante."
      sections={[
        {
          heading: "Cobertura",
          paragraphs: [
            "Cada producto incluye la garantia que ofrece su fabricante o distribuidor autorizado, que suele cubrir defectos de fabricacion durante el periodo indicado en la ficha del producto o en su empaque.",
          ],
        },
        {
          heading: "Como hacer valido un reclamo",
          bullets: [
            "Escribenos a info@basictechshop.com con tu numero de pedido y una descripcion de la falla.",
            "Si es necesario, coordinaremos la revision del equipo o periferico.",
            "Segun el diagnostico, aplicara reparacion, reemplazo o reembolso.",
          ],
        },
        {
          heading: "Exclusiones",
          paragraphs: [
            "La garantia no cubre daños por mal uso, golpes, humedad o reparaciones realizadas por terceros no autorizados.",
          ],
        },
      ]}
    />
  )
}
