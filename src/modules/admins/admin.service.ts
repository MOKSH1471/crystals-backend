import { Order } from '../orders/order.model';
import { Product } from '../products/product.model';

// ── Dashboard summary ─────────────────────────────────────────────────────────

function dateRangeStart(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(0, 0, 0, 0);
  return d;
}

interface RevenueStats {
  revenue: number;
  orderCount: number;
}

async function getRevenueStats(since: Date): Promise<RevenueStats> {
  const result = await Order.aggregate<RevenueStats>([
    {
      $match: {
        createdAt: { $gte: since },
        paymentStatus: 'paid',
        isDeleted: false,
      },
    },
    {
      $group: {
        _id: null,
        revenue: { $sum: '$total' },
        orderCount: { $sum: 1 },
      },
    },
  ]);
  return result[0] ?? { revenue: 0, orderCount: 0 };
}

export async function getDashboardSummary() {
  const [today, week, month, lowStockCount, pendingOrders] = await Promise.all([
    getRevenueStats(dateRangeStart(0)),
    getRevenueStats(dateRangeStart(7)),
    getRevenueStats(dateRangeStart(30)),
    Product.countDocuments({
      $expr: { $lte: ['$stock', '$lowStockThreshold'] },
      isActive: true,
      isDeleted: false,
    }),
    Order.countDocuments({ status: 'pending', isDeleted: false }),
  ]);

  return {
    today,
    week,
    month,
    lowStockCount,
    pendingOrders,
  };
}

// ── Low stock products ────────────────────────────────────────────────────────

export async function getLowStockProducts(page = 1, limit = 20) {
  const skip = (page - 1) * limit;
  const filter = {
    $expr: { $lte: ['$stock', '$lowStockThreshold'] },
    isActive: true,
    isDeleted: false,
  };

  const [products, total] = await Promise.all([
    Product.find(filter)
      .select('name sku stock lowStockThreshold images')
      .sort({ stock: 1 })
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  return { products, total, page, limit, totalPages: Math.ceil(total / limit) };
}
