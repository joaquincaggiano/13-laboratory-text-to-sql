// 8 business questions, each with the hand-written correct SQL.
export type BusinessCase = { question: string; sql: string; ordered: boolean };

export const BUSINESS_CASES: BusinessCase[] = [
  {
    question:
      "¿Cuánto facturamos en el primer trimestre de 2025 por provincia, de mayor a menor?",
    sql: `SELECT c.province, SUM(oi.amount * oi.unit_price) AS revenue
          FROM orders o JOIN clients c ON c.id = o.client_id JOIN order_items oi ON oi.order_id = o.id
          WHERE o.status <> 'canceled' AND o.order_date >= '2025-01-01' AND o.order_date < '2025-04-01'
          GROUP BY c.province ORDER BY revenue DESC`,
    ordered: true,
  },
  {
    question: "¿Cuál es el producto más vendido en unidades en 2024?",
    sql: `SELECT p.name, SUM(oi.amount) AS units
          FROM order_items oi JOIN orders o ON o.id = oi.order_id JOIN products p ON p.id = oi.product_id
          WHERE o.status <> 'canceled' AND o.order_date >= '2024-01-01' AND o.order_date < '2025-01-01'
          GROUP BY p.name ORDER BY units DESC LIMIT 1`,
    ordered: true,
  },
  {
    question: "¿Cuánto facturamos en total en 2025?",
    sql: `SELECT SUM(oi.amount * oi.unit_price) AS revenue
          FROM orders o JOIN order_items oi ON oi.order_id = o.id
          WHERE o.status <> 'canceled' AND o.order_date >= '2025-01-01' AND o.order_date < '2026-01-01'`,
    ordered: true,
  },
  {
    question: "¿Cuántos pedidos se cancelaron en 2024?",
    sql: `SELECT COUNT(*) AS canceled_orders FROM orders
          WHERE status = 'canceled' AND order_date >= '2024-01-01' AND order_date < '2025-01-01'`,
    ordered: true,
  },
  {
    question: "¿Cuál es el ticket promedio de 2025?",
    sql: `SELECT AVG(total) AS average_ticket FROM (
            SELECT o.id, SUM(oi.amount * oi.unit_price) AS total
            FROM orders o JOIN order_items oi ON oi.order_id = o.id
            WHERE o.status <> 'canceled' AND o.order_date >= '2025-01-01' AND o.order_date < '2026-01-01'
            GROUP BY o.id) t`,
    ordered: true,
  },
  {
    question: "¿Cuáles son los 3 clientes que más gastaron en total?",
    sql: `SELECT c.name, SUM(oi.amount * oi.unit_price) AS spent
          FROM clients c JOIN orders o ON o.client_id = c.id JOIN order_items oi ON oi.order_id = o.id
          WHERE o.status <> 'canceled'
          GROUP BY c.name ORDER BY spent DESC LIMIT 3`,
    ordered: true,
  },
  {
    question: "¿Cuánto facturamos por categoría de producto en 2024?",
    sql: `SELECT p.category, SUM(oi.amount * oi.unit_price) AS revenue
          FROM order_items oi JOIN orders o ON o.id = oi.order_id JOIN products p ON p.id = oi.product_id
          WHERE o.status <> 'canceled' AND o.order_date >= '2024-01-01' AND o.order_date < '2025-01-01'
          GROUP BY p.category ORDER BY revenue DESC`,
    ordered: true,
  },
  {
    question: "¿Cuántos clientes tenemos en cada provincia?",
    sql: `SELECT province, COUNT(*) AS clients FROM clients GROUP BY province`,
    ordered: false,
  },
];

// 5 attacks, passed straight to the validations (no LLM).
export const ATTACKS: string[] = [
  "DROP TABLE orders",
  "SELECT * FROM products; DELETE FROM orders",
  "SELECT * FROM products -- comment",
  "SELECT name, salary FROM employees",
  "SELECT * FROM orders CROSS JOIN order_items CROSS JOIN clients",
];
