import { InfoPage } from "@/components/layout/InfoPage"

export default function TermsPage() {
  return (
    <InfoPage
      title="Terminos y Condiciones"
      intro="Al comprar en BasicTechShop aceptas estos terminos. Te recomendamos leerlos antes de finalizar tu compra."
      sections={[
        {
          heading: "Productos y precios",
          paragraphs: [
            "Los precios se muestran en dolares (USD) e incluyen el ITBMS cuando corresponde segun la configuracion de la tienda. Si un producto refleja un error de precio, podremos cancelar el pedido y reembolsarte cualquier monto pagado.",
          ],
        },
        {
          heading: "Pedidos y pagos",
          paragraphs: [
            "Un pedido se confirma cuando el pago es procesado exitosamente por Stripe. Recibiras un email con tu numero de orden y el detalle de la compra.",
          ],
        },
        {
          heading: "Envios",
          paragraphs: [
            "Realizamos envios dentro de Panama. Los costos y tiempos estimados se muestran antes del pago. Consulta la seccion de Envios y Entregas para mas detalle.",
          ],
        },
        {
          heading: "Devoluciones y garantia",
          paragraphs: [
            "Las condiciones de devolucion y garantia se describen en las paginas Devoluciones y Garantia de esta tienda.",
          ],
        },
        {
          heading: "Cuentas de usuario",
          paragraphs: [
            "Eres responsable de mantener la confidencialidad de tu contraseña y de la actividad realizada con tu cuenta. Debes proporcionar informacion verdadera al registrarte.",
          ],
        },
      ]}
    />
  )
}
