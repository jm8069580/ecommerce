import type { NextConfig } from "next";

// Origen del API Nest para permitirlo en connect-src de la CSP.
// Se lee en tiempo de build (NEXT_PUBLIC_*), con fallback al backend local.
function apiOrigin(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL;
  if (!raw) return "http://localhost:3001";
  try {
    return new URL(raw).origin;
  } catch {
    return "http://localhost:3001";
  }
}

/**
 * Headers de seguridad (Fase 3). La CSP permite lo que la app ya usa:
 * scripts inline de hidratación de Next, Stripe.js, imágenes de
 * Unsplash/Cloudinary y la conexión al API configurado.
 * 'unsafe-eval' solo en desarrollo (React lo usa para depurar, según la
 * guía oficial de CSP de Next); en producción no se incluye.
 */
const isDev = process.env.NODE_ENV === "development";
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval' " : " "}https://js.stripe.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://images.unsplash.com https://res.cloudinary.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  `connect-src 'self' ${apiOrigin()} https://api.stripe.com`,
  "frame-src https://js.stripe.com https://hooks.stripe.com",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "form-action 'self' https://checkout.stripe.com",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
];

const nextConfig: NextConfig = {
  // Imagen standalone para Docker de producción (`node .next/standalone/server.js`).
  // En Vercel no se usa (allí construye su propio adaptador) y en Next 16.3+
  // `output: "standalone"` puede romper el build de Vercel; se desactiva allí.
  output: process.env.VERCEL ? undefined : "standalone",
  // No anunciar el framework (X-Powered-By).
  poweredByHeader: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
