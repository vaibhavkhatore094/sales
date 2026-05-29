/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Transaction, KPIStats } from './types';

// Simple seedable pseudo-random number generator for reproducible data
function sfc32(a: number, b: number, c: number, d: number) {
  return function() {
    a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
    var t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    t = (t + d) | 0;
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  }
}

// Fixed seed for stable analytics
const rng = sfc32(0x9e3779b9, 0x243f6a88, 0xb7e15162, 0xdeadbeef);

function randomRange(min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function randomChoice<T>(arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

const CATEGORIES = [
  { name: 'Fashion', basePrice: 180, weight: 0.35 },
  { name: 'Electronics', basePrice: 450, weight: 0.15 },
  { name: 'Cosmetics', basePrice: 65, weight: 0.18 },
  { name: 'Toys', basePrice: 45, weight: 0.12 },
  { name: 'Books', basePrice: 20, weight: 0.10 },
  { name: 'Food', basePrice: 12, weight: 0.10 }
];

const MALLS = [
  'Mall of Istanbul',
  'Kanyon',
  'Metrocity',
  'Zorlu Center',
  'Istinye Park'
];

const PAYMENT_METHODS = [
  { name: 'Credit Card', weight: 0.58 },
  { name: 'Cash', weight: 0.18 },
  { name: 'Debit Card', weight: 0.12 },
  { name: 'Mobile Payment', weight: 0.12 }
];

const GENDERS = ['Female', 'Female', 'Male']; // Skew slightly towards Female customers

// Generate raw and clean dataset
export function generateDataset(count: number = 1000): {
  raw: any[];
  clean: Transaction[];
} {
  const clean: Transaction[] = [];
  const raw: any[] = [];

  // Create a pool of customer IDs with high-value skewness
  // Total 180 unique customers to create recurring shoppers
  const customerPool: { id: string; gender: 'Male' | 'Female'; age: number; valueTier: 'high' | 'medium' | 'low' }[] = [];
  for (let i = 0; i < 180; i++) {
    const gender = randomChoice(GENDERS) as 'Male' | 'Female';
    
    // skew age slightly towards 25–40 for larger contribution
    let age = randomRange(18, 65);
    if (rng() < 0.6) {
      age = randomRange(25, 40); // 60% of customers are 25-40
    }

    // Skewing the value tier: 15% high value, 35% medium, 50% low
    const rand = rng();
    const valueTier = rand < 0.15 ? 'high' : rand < 0.50 ? 'medium' : 'low';
    
    customerPool.push({
      id: `C${100000 + i}`,
      gender,
      age,
      valueTier
    });
  }

  // Set up random date range across Jan 1, 2025 - Dec 31, 2025
  const startDate = new Date('2025-01-01').getTime();
  const endDate = new Date('2025-12-31').getTime();
  const dayMs = 24 * 60 * 60 * 1000;

  for (let i = 0; i < count; i++) {
    const invoiceNo = `I${213000 + i}`;
    
    // Choose customer based on tier distribution (active ones purchase more often)
    let customer = randomChoice(customerPool);
    if (customer.valueTier === 'high' && rng() > 0.4) {
      // Keep using high value customer to accumulate repeated sales
    } else if (customer.valueTier === 'low' && rng() < 0.7) {
      // Find another low tier or random
      customer = randomChoice(customerPool);
    }

    // Determine category
    const catRand = rng();
    let selectedCat = CATEGORIES[0]; // default Fashion
    let sumW = 0;
    for (const c of CATEGORIES) {
      sumW += c.weight;
      if (catRand <= sumW) {
        selectedCat = c;
        break;
      }
    }

    // Determine payment method
    const payRand = rng();
    let selectedPay = PAYMENT_METHODS[0].name;
    let sumP = 0;
    for (const pm of PAYMENT_METHODS) {
      sumP += pm.weight;
      if (payRand <= sumP) {
        selectedPay = pm.name;
        break;
      }
    }

    // Compute Quantity & Price
    let qty = randomRange(1, 4);
    // Skew age 25-40 to buy larger quantities of expensive categories (Fashion/Electronics)
    if (customer.age >= 25 && customer.age <= 40) {
      if (selectedCat.name === 'Fashion' || selectedCat.name === 'Electronics') {
        qty = randomRange(2, 5);
      }
    }

    // High value tier shoppers buy slightly more
    if (customer.valueTier === 'high') {
      qty += 1;
    }

    // Variation around base price
    const priceVariance = randomRange(-15, 15) / 100; // -15% to +15%
    let price = Math.round(selectedCat.basePrice * (1 + priceVariance) * 100) / 100;
    
    if (selectedCat.name === 'Fashion') {
      // High fashion tier for high value customers
      if (customer.valueTier === 'high') {
        price = Math.round(price * 1.5 * 100) / 100;
      }
    }

    // Determine date
    let dateMs = startDate + rng() * (endDate - startDate);
    // Ensure weekend sales skewing: 70% chance of shifting to Weekend (Friday, Saturday, Sunday)
    const dateObj = new Date(dateMs);
    const dayOfWeek = dateObj.getDay(); // 0: Sunday, 6: Saturday, 5: Friday
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 5 || dayOfWeek === 6;

    if (!isWeekend && rng() < 0.55) {
      // Shift date towards the nearest weekend
      const shiftDays = (5 - dayOfWeek + 7) % 7;
      dateMs = dateMs + shiftDays * dayMs;
    }

    const finalDateStr = new Date(dateMs).toISOString().split('T')[0];
    const revenue = Math.round(qty * price * 100) / 100;

    const t: Transaction = {
      invoiceNo,
      customerId: customer.id,
      gender: customer.gender,
      age: customer.age,
      category: selectedCat.name,
      quantity: qty,
      price,
      revenue,
      paymentMethod: selectedPay as Transaction['paymentMethod'],
      shoppingMall: randomChoice(MALLS),
      invoiceDate: finalDateStr
    };

    clean.push(t);

    // Build raw data with some duplications, incorrect dates formats, uppercase issues for cleaning simulation demo
    const isDuplicate = i > 0 && i % 45 === 0;
    const hasMissingGender = i % 73 === 0;
    const hasUppercaseMall = i % 89 === 0;

    raw.push({
      'Invoice No': isDuplicate ? raw[raw.length - 1]['Invoice No'] : invoiceNo,
      'Customer ID': customer.id,
      'Gender': hasMissingGender ? '' : customer.gender,
      'Age': customer.age,
      'Category': selectedCat.name,
      'Quantity': qty,
      'Price': price,
      'Payment Method': selectedPay.toLowerCase(), // unstandardized casing
      'Shopping Mall': hasUppercaseMall ? t.shoppingMall.toUpperCase() : t.shoppingMall,
      'Invoice Date': i % 10 === 0 
        ? finalDateStr.replace(/-/g, '/') // standard uncleaned slash format 
        : finalDateStr
    });
  }

  return { raw, clean };
}

// Compute standard KPI Stats
export function calculateKPIStats(transactions: Transaction[]): KPIStats {
  if (transactions.length === 0) {
    return { totalRevenue: 0, totalCustomers: 0, totalOrders: 0, averageOrderValue: 0, averageCustomerSpend: 0 };
  }

  const totalRevenue = transactions.reduce((sum, t) => sum + t.revenue, 0);
  const totalOrders = transactions.length;
  
  const customerSpendMap = new Map<string, number>();
  transactions.forEach(t => {
    customerSpendMap.set(t.customerId, (customerSpendMap.get(t.customerId) || 0) + t.revenue);
  });
  
  const totalCustomers = customerSpendMap.size;
  const averageOrderValue = totalRevenue / totalOrders;
  const averageCustomerSpend = totalRevenue / totalCustomers;

  return {
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    totalCustomers,
    totalOrders,
    averageOrderValue: Math.round(averageOrderValue * 100) / 100,
    averageCustomerSpend: Math.round(averageCustomerSpend * 100) / 100
  };
}

// SQL Query Playground Templates
export const SQL_TEMPLATES = [
  {
    id: 'rev_by_cat',
    title: 'Revenue by Category',
    description: 'Summarizes sales and total revenue grouped by product category in descending order.',
    query: `SELECT Category,
SUM(Quantity * Price) AS Revenue
FROM sales
GROUP BY Category
ORDER BY Revenue DESC;`
  },
  {
    id: 'top_10_cust',
    title: 'Top 10 High-Value Customers',
    description: 'Finds the most valuable customer accounts based on total spend.',
    query: `SELECT Customer_ID,
SUM(Quantity * Price) AS Revenue
FROM sales
GROUP BY Customer_ID
ORDER BY Revenue DESC
LIMIT 10;`
  },
  {
    id: 'monthly_trend',
    title: 'Monthly Revenue Trend',
    description: 'Calculates total revenue aggregated by month to identify seasonal trends.',
    query: `SELECT 
SUBSTR(Invoice_Date, 6, 2) AS Month,
SUM(Quantity * Price) AS Revenue
FROM sales
GROUP BY Month
ORDER BY Month;`
  },
  {
    id: 'payment_methods',
    title: 'Payment Method Breakdown',
    description: 'Analyzes preference and average expenditure across payment methods.',
    query: `SELECT Payment_Method,
COUNT(*) AS Total_Transactions,
SUM(Quantity * Price) AS Total_Revenue,
ROUND(AVG(Quantity * Price), 2) AS Avg_Ticket
FROM sales
GROUP BY Payment_Method
ORDER BY Total_Revenue DESC;`
  },
  {
    id: 'mall_performance',
    title: 'Revenue Performance by Shopping Mall',
    description: 'Compares different store locations by sales volume and total revenue.',
    query: `SELECT Shopping_Mall,
COUNT(*) AS Trans_Count,
SUM(Quantity * Price) AS Revenue
FROM sales
GROUP BY Shopping_Mall
ORDER BY Revenue DESC;`
  },
  {
    id: 'age_group_analysis',
    title: 'Revenue Contribution by Age Groups',
    description: 'Segments customers into distinct physiological brackets to assess target demographics.',
    query: `SELECT 
CASE 
  WHEN Age < 25 THEN 'Under 25'
  WHEN Age BETWEEN 25 AND 40 THEN '25-40 (Target)'
  WHEN Age BETWEEN 41 AND 55 THEN '41-55'
  ELSE 'Over 55'
END AS Age_Segment,
COUNT(*) AS Purchases,
SUM(Quantity * Price) as Revenue,
ROUND(SUM(Quantity * Price) * 100.0 / (SELECT SUM(Quantity * Price) FROM sales), 1) as Percentage
FROM sales
GROUP BY Age_Segment
ORDER BY Revenue DESC;`
  }
];
