import "@testing-library/jest-dom/vitest"
import { cleanup } from "@testing-library/react"
import { afterEach } from "vitest"

// jsdom (via Vitest) no expone localStorage/sessionStorage como globales
// en este entorno; se instala un Storage en memoria antes de importar
// los stores (zustand/persist lo captura al crear el store).
class MemoryStorage implements Storage {
  private data = new Map<string, string>()

  get length(): number {
    return this.data.size
  }

  clear(): void {
    this.data.clear()
  }

  getItem(key: string): string | null {
    return this.data.get(key) ?? null
  }

  setItem(key: string, value: string): void {
    this.data.set(key, String(value))
  }

  removeItem(key: string): void {
    this.data.delete(key)
  }

  key(index: number): string | null {
    return [...this.data.keys()][index] ?? null
  }
}

const localStorageStub = new MemoryStorage()
const sessionStorageStub = new MemoryStorage()

Object.defineProperty(window, "localStorage", {
  value: localStorageStub,
  configurable: true,
})
Object.defineProperty(window, "sessionStorage", {
  value: sessionStorageStub,
  configurable: true,
})
Object.defineProperty(globalThis, "localStorage", {
  value: localStorageStub,
  configurable: true,
})
Object.defineProperty(globalThis, "sessionStorage", {
  value: sessionStorageStub,
  configurable: true,
})

afterEach(() => {
  cleanup()
})
