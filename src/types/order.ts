export type OrderStatus = 'completed' | 'pending' | 'cancelled'

export interface Order {
  id: number
  customer: string
  product: string
  amount: number
  status: OrderStatus
}
