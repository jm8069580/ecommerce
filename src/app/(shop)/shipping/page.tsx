import { InfoPage } from "@/components/layout/InfoPage"

export default function ShippingPage() {
  return (
    <InfoPage
      title="Envios y Entregas"
      intro="Hacemos envios dentro de Panama. Los costos y tiempos se calculan al finalizar la compra."
      sections={[
        {
          heading: "Cobertura",
          paragraphs: [
            "Realizamos envios a direcciones dentro de Panama. Al pagar, el sistema valida que el pais de entrega este entre los permitidos por la tienda.",
          ],
        },
        {
          heading: "Costos de envio",
          bullets: [
            "Las tarifas de envio se configuran por tienda y se muestran en el resumen del pedido antes de pagar.",
            "El envio es gratuito en compras que superan el monto minimo configurado por la tienda (actualmente $200).",
            "El impuesto (ITBMS 7%) se calcula sobre el subtotal y se muestra en el detalle de tu orden.",
          ],
        },
        {
          heading: "Tiempos de entrega",
          paragraphs: [
            "El tiempo estimado de entrega depende del destino y de la tarifa seleccionada. Recibiras una confirmacion por email cuando tu pedido sea registrado.",
          ],
        },
      ]}
    />
  )
}
