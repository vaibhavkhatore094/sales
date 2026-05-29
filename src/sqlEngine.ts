/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Transaction, SQLResult } from './types';

// Map programmatic model field names to SQL database column names
export function mapToSQL_Row(t: Transaction): Record<string, any> {
  return {
    'Invoice_No': t.invoiceNo,
    'Customer_ID': t.customerId,
    'Gender': t.gender,
    'Age': t.age,
    'Category': t.category,
    'Quantity': t.quantity,
    'Price': t.price,
    'Payment_Method': t.paymentMethod,
    'Shopping_Mall': t.shoppingMall,
    'Invoice_Date': t.invoiceDate,
    'Revenue': t.revenue
  };
}

export function executeSQLQuery(queryText: string, data: Transaction[]): SQLResult {
  const startTime = performance.now();
  
  // Clean the input query
  const cleanQuery = queryText
    .replace(/\r?\n/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');

  const normalized = cleanQuery.toUpperCase();

  try {
    // Basic verification
    if (!normalized.startsWith('SELECT')) {
      throw new Error('Only SELECT queries are supported in this sales analytics lab.');
    }
    if (!normalized.includes('FROM SALES')) {
      throw new Error('Table not found. Supported tables: sales');
    }

    const sqlRows = data.map(mapToSQL_Row);

    // Filter by WHERE if present
    let filteredRows = [...sqlRows];
    const whereMatch = cleanQuery.match(/WHERE\s+(.*?)(?=\s+(GROUP BY|ORDER BY|LIMIT|$))/i);
    if (whereMatch) {
      const condition = whereMatch[1].trim();
      // Handle basic filters like "Age < 25" or "Gender = 'Female'"
      filteredRows = filteredRows.filter(row => {
        try {
          if (/Age\s*<\s*(\d+)/i.test(condition)) {
            const val = parseInt(condition.match(/Age\s*<\s*(\d+)/i)![1]);
            return row['Age'] < val;
          }
          if (/Age\s*>\s*(\d+)/i.test(condition)) {
            const val = parseInt(condition.match(/Age\s*>\s*(\d+)/i)![1]);
            return row['Age'] > val;
          }
          if (/Age\s*BETWEEN\s*(\d+)\s*AND\s*(\d+)/i.test(condition)) {
            const matches = condition.match(/Age\s*BETWEEN\s*(\d+)\s*AND\s*(\d+)/i)!;
            const low = parseInt(matches[1]);
            const high = parseInt(matches[2]);
            return row['Age'] >= low && row['Age'] <= high;
          }
          if (/Gender\s*=\s*['"](Female|Male)['"]/i.test(condition)) {
            const genderValue = condition.match(/Gender\s*=\s*['"](Female|Male)['"]/i)![1];
            return row['Gender'].toLowerCase() === genderValue.toLowerCase();
          }
          if (/Category\s*=\s*['"](.*?)['"]/i.test(condition)) {
            const cat = condition.match(/Category\s*=\s*['"](.*?)['"]/i)![1];
            return row['Category'].toLowerCase() === cat.toLowerCase();
          }
          if (/Shopping_Mall\s*=\s*['"](.*?)['"]/i.test(condition)) {
            const mall = condition.match(/Shopping_Mall\s*=\s*['"](.*?)['"]/i)![1];
            return row['Shopping_Mall'].toLowerCase() === mall.toLowerCase();
          }
          return true; // Default fallback to match all
        } catch (e) {
          return true;
        }
      });
    }

    // Determine aggregation or grouping
    const groupMatch = cleanQuery.match(/GROUP BY\s+(.*?)(?=\s+(ORDER BY|LIMIT|$))/i);
    let columns: string[] = [];
    let rows: Record<string, any>[] = [];

    if (groupMatch) {
      const groupColRaw = groupMatch[1].trim();
      let groupKey = 'Category'; // fallback
      
      if (/Category/i.test(groupColRaw)) groupKey = 'Category';
      else if (/Customer_ID/i.test(groupColRaw)) groupKey = 'Customer_ID';
      else if (/Shopping_Mall/i.test(groupColRaw)) groupKey = 'Shopping_Mall';
      else if (/Payment_Method/i.test(groupColRaw)) groupKey = 'Payment_Method';
      else if (/Month/i.test(groupColRaw) || /SUBSTR/i.test(groupColRaw)) groupKey = 'Month';
      else if (/Age_Segment/i.test(groupColRaw) || /Age/i.test(groupColRaw)) groupKey = 'Age_Segment';

      // Aggregate state map
      const groupings: Record<string, { count: number; revenue: number; priceSum: number; qtySum: number; items: any[] }> = {};

      filteredRows.forEach(row => {
        let key = String(row[groupKey] || 'Other');
        if (groupKey === 'Month') {
          // Extract Month MM from Invoice_Date
          const dateStr = row['Invoice_Date']; // YYYY-MM-DD
          key = dateStr ? dateStr.substring(5, 7) : '01';
        } else if (groupKey === 'Age_Segment') {
          const age = row['Age'];
          if (age < 25) key = 'Under 25';
          else if (age <= 40) key = '25-40 (Target)';
          else if (age <= 55) key = '41-55';
          else key = 'Over 55';
        }

        if (!groupings[key]) {
          groupings[key] = { count: 0, revenue: 0, priceSum: 0, qtySum: 0, items: [] };
        }
        
        groupings[key].count++;
        groupings[key].revenue += (row['Quantity'] * row['Price']);
        groupings[key].priceSum += row['Price'];
        groupings[key].qtySum += row['Quantity'];
        groupings[key].items.push(row);
      });

      // Map columns based on query inputs
      if (groupKey === 'Category') {
        columns = ['Category', 'Revenue'];
        rows = Object.keys(groupings).map(k => ({
          'Category': k,
          'Revenue': Math.round(groupings[k].revenue * 100) / 100
        }));
      } else if (groupKey === 'Customer_ID') {
        columns = ['Customer_ID', 'Revenue'];
        rows = Object.keys(groupings).map(k => ({
          'Customer_ID': k,
          'Revenue': Math.round(groupings[k].revenue * 100) / 100
        }));
      } else if (groupKey === 'Month') {
        columns = ['Month', 'Revenue'];
        rows = Object.keys(groupings).map(k => {
          const monthNumber = parseInt(k);
          const monthNames = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
          ];
          return {
            'Month': `${k} (${monthNames[monthNumber - 1] || 'Jan'})`,
            'Revenue': Math.round(groupings[k].revenue * 100) / 100
          };
        });
      } else if (groupKey === 'Payment_Method') {
        columns = ['Payment_Method', 'Total_Transactions', 'Total_Revenue', 'Avg_Ticket'];
        rows = Object.keys(groupings).map(k => ({
          'Payment_Method': k,
          'Total_Transactions': groupings[k].count,
          'Total_Revenue': Math.round(groupings[k].revenue * 100) / 100,
          'Avg_Ticket': Math.round((groupings[k].revenue / groupings[k].count) * 100) / 100
        }));
      } else if (groupKey === 'Shopping_Mall') {
        columns = ['Shopping_Mall', 'Trans_Count', 'Revenue'];
        rows = Object.keys(groupings).map(k => ({
          'Shopping_Mall': k,
          'Trans_Count': groupings[k].count,
          'Revenue': Math.round(groupings[k].revenue * 100) / 100
        }));
      } else if (groupKey === 'Age_Segment') {
        const totalRevAll = filteredRows.reduce((a, b) => a + (b['Quantity'] * b['Price']), 0);
        columns = ['Age_Segment', 'Purchases', 'Revenue', 'Percentage'];
        rows = Object.keys(groupings).map(k => {
          const rev = groupings[k].revenue;
          return {
            'Age_Segment': k,
            'Purchases': groupings[k].count,
            'Revenue': Math.round(rev * 100) / 100,
            'Percentage': totalRevAll > 0 ? (Math.round((rev / totalRevAll) * 1000) / 10) : 0
          };
        });
      } else {
        // Fallback catch-all group
        columns = [groupKey, 'Record_Count', 'Revenue'];
        rows = Object.keys(groupings).map(k => ({
          [groupKey]: k,
          'Record_Count': groupings[k].count,
          'Revenue': Math.round(groupings[k].revenue * 100) / 100
        }));
      }
    } else {
      // Non-grouped. If user is just asking for SELECT * or select specific records
      const selectPartsMatch = cleanQuery.match(/SELECT\s+(.*?)\s+FROM/i);
      const selectFields = selectPartsMatch ? selectPartsMatch[1].trim() : '*';

      if (selectFields === '*' || selectFields.includes('Invoice_No')) {
        columns = ['Invoice_No', 'Customer_ID', 'Gender', 'Age', 'Category', 'Quantity', 'Price', 'Revenue', 'Payment_Method', 'Shopping_Mall', 'Invoice_Date'];
        rows = filteredRows.map(row => ({
          'Invoice_No': row['Invoice_No'],
          'Customer_ID': row['Customer_ID'],
          'Gender': row['Gender'],
          'Age': row['Age'],
          'Category': row['Category'],
          'Quantity': row['Quantity'],
          'Price': row['Price'],
          'Revenue': Math.round((row['Quantity'] * row['Price']) * 100) / 100,
          'Payment_Method': row['Payment_Method'],
          'Shopping_Mall': row['Shopping_Mall'],
          'Invoice_Date': row['Invoice_Date']
        }));
      } else {
        // Simple projection fields
        const targets = selectFields.split(',').map(f => f.trim().replace(/^['"]|['"]$/g, ''));
        columns = targets;
        rows = filteredRows.map(row => {
          const projection: Record<string, any> = {};
          targets.forEach(t => {
            const mappedName = t.trim();
            projection[mappedName] = row[mappedName] !== undefined ? row[mappedName] : row['Category'];
          });
          return projection;
        });
      }
    }

    // Sort by ORDER BY if present
    const orderMatch = cleanQuery.match(/ORDER BY\s+(.*?)(?=\s+(LIMIT|$))/i);
    if (orderMatch) {
      const orderCond = orderMatch[1].trim();
      const isDesc = /DESC/i.test(orderCond);
      const field = orderCond.split(/\s+/)[0].trim().replace(/^['"]|['"]$/g, '');

      rows.sort((rowA, rowB) => {
        let valA = rowA[field];
        let valB = rowB[field];

        // Try aggregate alias resolving (e.g. Total_Revenue map to Revenue)
        if (valA === undefined && field === 'Total_Revenue') valA = rowA['Revenue'] || rowA['Total_Revenue'];
        if (valB === undefined && field === 'Total_Revenue') valB = rowB['Revenue'] || rowB['Total_Revenue'];

        if (typeof valA === 'number' && typeof valB === 'number') {
          return isDesc ? valB - valA : valA - valB;
        }
        
        const strA = String(valA || '').toUpperCase();
        const strB = String(valB || '').toUpperCase();
        
        return isDesc 
          ? strB.localeCompare(strA) 
          : strA.localeCompare(strB);
      });
    }

    // Apply LIMIT if present
    const limitMatch = cleanQuery.match(/LIMIT\s+(\d+)/i);
    if (limitMatch) {
      const limitVal = parseInt(limitMatch[1]);
      rows = rows.slice(0, limitVal);
    }

    const executionTimeMs = performance.now() - startTime;
    return {
      columns,
      rows,
      executionTimeMs: parseFloat(executionTimeMs.toFixed(3))
    };
  } catch (error: any) {
    return {
      columns: [],
      rows: [],
      executionTimeMs: parseFloat((performance.now() - startTime).toFixed(3)),
      error: error.message || 'An error occurred during database query execution.'
    };
  }
}
