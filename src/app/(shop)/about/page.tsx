import { InfoPage } from "@/components/layout/InfoPage"

export default function AboutPage() {
  return (
    <InfoPage
      title="Sobre Nosotros"
      intro="BasicTechShop es tu tienda de tecnologia de confianza en Panama."
      sections={[
        {
          heading: "Quienes somos",
          paragraphs: [
            "Somos una tienda especializada en productos de computacion: computadoras, monitores, teclados, mouse, audifonos, almacenamiento y componentes. Nuestro objetivo es ofrecer productos originales a buenos precios, con atencion cercana y proceso de compra simple.",
          ],
        },
        {
          heading: "Que vendemos",
          bullets: [
            "Computadoras y laptops",
            "Monitores, teclados, mouse y audifonos",
            "Almacenamiento y componentes internos",
            "Perifericos y accesorios de tecnologia",
          ],
        },
        {
          heading: "Nuestro compromiso",
          paragraphs: [
            "Trabajamos con pagos seguros mediante Stripe, envios dentro de Panama y soporte postventa para ayudarte con tu compra antes, durante y despues de la entrega.",
          ],
        },
      ]}
    />
  )
}
