/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Transaction {
  invoiceNo: string;
  customerId: string;
  gender: 'Male' | 'Female';
  age: number;
  category: string;
  quantity: number;
  price: number;
  revenue: number;
  paymentMethod: 'Credit Card' | 'Debit Card' | 'Cash' | 'Mobile Payment';
  shoppingMall: string;
  invoiceDate: string; // YYYY-MM-DD
}

export interface KPIStats {
  totalRevenue: number;
  totalCustomers: number;
  totalOrders: number;
  averageOrderValue: number;
  averageCustomerSpend: number;
}

export interface SQLResult {
  columns: string[];
  rows: Record<string, any>[];
  executionTimeMs: number;
  error?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
}
