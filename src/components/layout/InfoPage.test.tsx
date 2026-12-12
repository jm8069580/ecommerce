import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import { InfoPage } from "./InfoPage"

describe("InfoPage", () => {
  it("renderiza titulo, intro, secciones, parrafos y bullets", () => {
    render(
      <InfoPage
        title="Envios y Entregas"
        intro="Hacemos envios dentro de Panama."
        sections={[
          {
            heading: "Tiempos",
            paragraphs: ["De 3 a 5 dias habiles."],
            bullets: ["Ciudad de Panama: 1-2 dias", "Interior: 3-5 dias"],
          },
          {
            heading: "Costos",
            paragraphs: ["Gratis en compras desde $200."],
          },
        ]}
      />,
    )

    expect(
      screen.getByRole("heading", { level: 1, name: "Envios y Entregas" }),
    ).toBeInTheDocument()
    expect(screen.getByText("Hacemos envios dentro de Panama.")).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { level: 2, name: "Tiempos" }),
    ).toBeInTheDocument()
    expect(screen.getByText("De 3 a 5 dias habiles.")).toBeInTheDocument()
    expect(screen.getByText("Ciudad de Panama: 1-2 dias")).toBeInTheDocument()
    expect(screen.getByText("Interior: 3-5 dias")).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { level: 2, name: "Costos" }),
    ).toBeInTheDocument()
    expect(
      screen.getByText("Gratis en compras desde $200."),
    ).toBeInTheDocument()
  })
})
