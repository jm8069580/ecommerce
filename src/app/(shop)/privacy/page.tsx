import { InfoPage } from "@/components/layout/InfoPage"

export default function PrivacyPage() {
  return (
    <InfoPage
      title="Politica de Privacidad"
      intro="Respetamos tu privacidad. Aqui explicamos que datos tomamos y para que los usamos."
      sections={[
        {
          heading: "Datos que tomamos",
          bullets: [
            "Datos de cuenta: nombre, email y contraseña (almacenada cifrada).",
            "Direcciones de envio que registras en tu perfil o al comprar.",
            "Detalle de pedidos: productos, montos y estado.",
            "Preferencias de notificaciones, idioma y moneda desde tu panel.",
          ],
        },
        {
          heading: "Para que los usamos",
          bullets: [
            "Procesar pedidos, pagos y envios.",
            "Enviarte confirmaciones y avisos relacionados con tu compra.",
            "Mejorar tu experiencia segun tus preferencias.",
          ],
        },
        {
          heading: "Tus derechos",
          paragraphs: [
            "Desde tu perfil en Configuracion puedes descargar una copia de tus datos y eliminar tu cuenta cuando lo desees. Tambien puedes escribirnos a info@basictechshop.com para cualquier consulta sobre tus datos personales.",
          ],
        },
        {
          heading: "Pagos",
          paragraphs: [
            "Los pagos se procesan mediante Stripe. No almacenamos los datos completos de tu tarjeta en nuestros servidores.",
          ],
        },
      ]}
    />
  )
}
