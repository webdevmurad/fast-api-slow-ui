import { mkdirSync, writeFileSync } from 'node:fs'
import { URL } from 'node:url'

const firstNames = [
  'James',
  'Olivia',
  'William',
  'Emma',
  'Benjamin',
  'Charlotte',
  'Henry',
  'Amelia',
  'Alexander',
  'Sophia',
  'Daniel',
  'Isabella',
  'Michael',
  'Evelyn',
  'Samuel',
  'Grace',
  'Oliver',
  'Emily',
  'Thomas',
  'Alice',
  'Jack',
  'Lucy',
  'George',
  'Hannah',
]
const lastNames = [
  'Smith',
  'Johnson',
  'Williams',
  'Brown',
  'Jones',
  'Miller',
  'Davis',
  'Wilson',
  'Anderson',
  'Taylor',
  'Thomas',
  'Moore',
  'Martin',
  'Jackson',
  'Thompson',
  'White',
  'Harris',
  'Clark',
  'Lewis',
  'Walker',
  'Hall',
  'Allen',
  'Young',
  'King',
]
const products = [
  'Wireless Keyboard',
  'Ergonomic Mouse',
  'USB-C Docking Station',
  '27-inch Monitor',
  'Noise-Cancelling Headphones',
  'Laptop Stand',
  'HD Webcam',
  'Portable SSD',
  'Desk Lamp',
  'Mechanical Keyboard',
  'Bluetooth Speaker',
  'Tablet Case',
  'USB-C Charger',
  'Monitor Arm',
  'Travel Backpack',
  'Insulated Water Bottle',
  'Notebook Set',
  'Desk Organizer',
  'Phone Stand',
  'Charging Cable',
]
const statuses = ['completed', 'pending', 'cancelled']

// 32-bit LCG: arithmetic wraps modulo 2^32, with a fixed nonzero seed.
let state = 0x5eed1234
function random() {
  state = (Math.imul(1664525, state) + 1013904223) >>> 0
  return state / 0x100000000
}

function pick(values) {
  return values[Math.floor(random() * values.length)]
}

const orders = Array.from({ length: 5000 }, (_, index) => ({
  id: 1001 + index,
  customer: `${pick(firstNames)} ${pick(lastNames)}`,
  product: pick(products),
  // Generate integer cents first to avoid cumulative floating-point rounding.
  amount: (100 + Math.floor(random() * 99901)) / 100,
  status: pick(statuses),
}))

// Resolve against the script, so the result does not depend on the caller's cwd.
const directory = new URL('../public/data/', import.meta.url)
mkdirSync(directory, { recursive: true })
writeFileSync(new URL('orders.json', directory), `${JSON.stringify(orders, null, 2)}\n`, 'utf8')
