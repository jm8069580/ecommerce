import { describe, expect, it } from "vitest";
import { strongPasswordSchema } from "@/lib/password-policy";

describe("strongPasswordSchema", () => {
  it("acepta una contraseña fuerte", () => {
    expect(strongPasswordSchema.safeParse("Clave123").success).toBe(true);
    expect(strongPasswordSchema.safeParse("Settings123!").success).toBe(true);
  });

  it.each(["Ab1", "clave123", "CLAVE123", "ClaveClave"])(
    "rechaza la contraseña débil %s",
    (password) => {
      const result = strongPasswordSchema.safeParse(password);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain("al menos 8 caracteres");
      }
    },
  );

  it("rechaza contraseñas de más de 72 caracteres", () => {
    expect(strongPasswordSchema.safeParse(`Aa1${"x".repeat(80)}`).success).toBe(false);
  });
});
