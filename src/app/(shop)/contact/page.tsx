import { Mail, MapPin, Phone } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const contactItems = [
  {
    icon: MapPin,
    title: "Direccion",
    lines: ["Av. Tecnologia 123", "Ciudad de Panama, Panama"],
  },
  {
    icon: Phone,
    title: "Telefono",
    lines: ["+507 999 888 77"],
  },
  {
    icon: Mail,
    title: "Email",
    lines: ["info@basictechshop.com"],
  },
]

export default function ContactPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold">Contacto</h1>
      <p className="mt-3 text-muted-foreground">
        Escríbenos y te responderemos en horario laboral. Para consultas sobre
        pedidos, ten a mano tu número de orden.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {contactItems.map((item) => (
          <Card key={item.title}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <item.icon className="h-4 w-4" />
                {item.title}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {item.lines.map((line) => (
                <p key={line} className="text-sm text-muted-foreground">
                  {line}
                </p>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>

      <Button asChild className="mt-8">
        <a href="mailto:info@basictechshop.com">Escribirnos un email</a>
      </Button>
    </div>
  )
}
