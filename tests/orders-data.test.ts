/// <reference types="node" />
// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmdirSync, unlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, onTestFinished } from 'vitest'
import type { Order } from '@/types/order'

const dataset = new URL('../public/data/orders.json', import.meta.url)
const content = readFileSync(dataset, 'utf8')
const orders = JSON.parse(content) as Order[]

describe('shared order dataset', () => {
  it('contains exactly 5,000 unique sequential IDs starting at 1001', () => {
    expect(Array.isArray(orders)).toBe(true)
    expect(orders).toHaveLength(5000)
    expect(new Set(orders.map((order) => order.id)).size).toBe(5000)
    expect(orders.map((order) => order.id)).toEqual(
      Array.from({ length: 5000 }, (_, index) => index + 1001),
    )
  })

  it('matches the Order model, with positive amounts in cents and all three statuses', () => {
    const statuses = ['completed', 'pending', 'cancelled']
    for (const order of orders) {
      expect(Object.keys(order).sort()).toEqual(['amount', 'customer', 'id', 'product', 'status'])
      expect(Number.isInteger(order.id)).toBe(true)
      expect(typeof order.customer).toBe('string')
      expect(order.customer.trim().split(/\s+/).length).toBeGreaterThanOrEqual(2)
      expect(typeof order.product).toBe('string')
      expect(order.product.trim().length).toBeGreaterThan(0)
      expect(typeof order.amount).toBe('number')
      expect(Number.isFinite(order.amount)).toBe(true)
      expect(order.amount).toBeGreaterThan(0)
      expect(Number(order.amount.toFixed(2))).toBe(order.amount)
      expect(statuses).toContain(order.status)
    }
    expect([...new Set(orders.map((order) => order.status))].sort()).toEqual(statuses.sort())
    expect(new Set(orders.map((order) => order.customer)).size).toBeGreaterThan(1)
    expect(new Set(orders.map((order) => order.product)).size).toBeGreaterThan(1)
  })

  it('reproduces the committed bytes across CLI runs, independently of cwd', () => {
    // Exercise the real CLI in isolation without rewriting the repository dataset.
    const temporaryRoot = mkdtempSync(join(tmpdir(), 'fast-api-slow-ui-orders-'))
    const scripts = join(temporaryRoot, 'scripts')
    const publicDirectory = join(temporaryRoot, 'public')
    const dataDirectory = join(publicDirectory, 'data')
    const script = join(scripts, 'generate-orders.mjs')
    const output = join(dataDirectory, 'orders.json')
    onTestFinished(() => {
      // Remove only the known test files and empty directories; no recursive delete.
      for (const file of [output, script]) {
        try {
          unlinkSync(file)
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
        }
      }
      for (const directory of [dataDirectory, publicDirectory, scripts, temporaryRoot]) {
        try {
          rmdirSync(directory)
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
        }
      }
    })
    mkdirSync(scripts)
    copyFileSync(new URL('../scripts/generate-orders.mjs', import.meta.url), script)
    execFileSync(process.execPath, [script], { cwd: tmpdir() })
    const first = readFileSync(output)
    execFileSync(process.execPath, [script], { cwd: scripts })
    expect(readFileSync(output).equals(first)).toBe(true)
    expect(first.equals(readFileSync(fileURLToPath(dataset)))).toBe(true)
  })
})
