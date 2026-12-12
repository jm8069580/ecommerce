import { InfoPage } from "@/components/layout/InfoPage"

export default function FaqPage() {
  return (
    <InfoPage
      title="Preguntas Frecuentes"
      intro="Respuestas rapidas a las consultas mas comunes sobre compras, envios y pagos."
      sections={[
        {
          heading: "Como realizo una compra?",
          paragraphs: [
            "Agrega productos al carrito, inicia sesion, completa tu direccion de envio y paga con Stripe. Al finalizar veras el resumen con subtotal, envio e ITBMS antes de confirmar.",
          ],
        },
        {
          heading: "Cuando recibo la confirmacion de mi pedido?",
          paragraphs: [
            "Al completarse el pago recibiras un email con el numero de tu orden y el detalle de la compra.",
          ],
        },
        {
          heading: "El envio es gratis?",
          paragraphs: [
            "El envio es gratuito en compras sobre el monto minimo configurado por la tienda (actualmente $200). Por debajo de ese monto se aplica la tarifa de envio vigente.",
          ],
        },
        {
          heading: "Olvide mi contraseña, como la restablezco?",
          paragraphs: [
            "Desde la pantalla de inicio de sesion usa el enlace ¿Olvidaste tu contraseña? Te enviaremos un correo con un enlace valido por 1 hora para crear una nueva.",
          ],
        },
        {
          heading: "Puedo cambiar o devolver un producto?",
          paragraphs: [
            "Revisa nuestra politica de devoluciones y escribenos a info@basictechshop.com con tu numero de pedido para ayudarte.",
          ],
        },
        {
          heading: "Necesito ayuda con mi pedido",
          paragraphs: [
            "Escribenos a info@basictechshop.com o llamanos al +507 999 888 77 en horario laboral.",
          ],
        },
      ]}
    />
  )
}
