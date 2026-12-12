import { InfoPage } from "@/components/layout/InfoPage"

export default function ReturnsPage() {
  return (
    <InfoPage
      title="Devoluciones"
      intro="Queremos que compres con tranquilidad. Si algo llega mal, te ayudamos a resolverlo."
      sections={[
        {
          heading: "Como iniciar una devolucion",
          paragraphs: [
            "Escribenos a info@basictechshop.com indicando tu numero de pedido y el motivo. Nuestro equipo revisara el caso y te indicara los pasos a seguir.",
          ],
        },
        {
          heading: "Condiciones generales",
          bullets: [
            "El producto debe conservar sus accesorios y empaque original cuando sea posible.",
            "Los productos con fallas de fabrica se evaluan para reparacion, reemplazo o reembolso segun disponibilidad.",
            "Los gastos de retorno pueden variar segun el motivo de la devolucion.",
          ],
        },
        {
          heading: "Reembolsos",
          paragraphs: [
            "Una vez aprobado el caso, el reembolso se procesa al metodo de pago original y puede tardar algunos dias habiles en reflejarse segun tu banco.",
          ],
        },
      ]}
    />
  )
}
