import { InfoPage } from "@/components/layout/InfoPage"

export default function CookiesPage() {
  return (
    <InfoPage
      title="Politica de Cookies"
      intro="Usamos cookies y almacenamiento local para que la tienda funcione y recuerde tus preferencias."
      sections={[
        {
          heading: "Que usamos",
          bullets: [
            "Cookies de sesion para mantener tu inicio de sesion y tu rol de usuario.",
            "Almacenamiento local del navegador para guardar tus tokens de acceso y el contenido del carrito.",
            "Preferencias de tema (claro/oscuro) e idioma de visualizacion.",
          ],
        },
        {
          heading: "Como controlarlas",
          paragraphs: [
            "Puedes borrar las cookies y el almacenamiento local desde la configuracion de tu navegador. Ten en cuenta que algunas funciones, como mantener la sesion iniciada o el carrito, dependen de estos datos.",
          ],
        },
      ]}
    />
  )
}
