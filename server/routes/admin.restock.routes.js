const express = require('express');
const prisma = require('../lib/prisma');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { sendEmail } = require('../lib/email');
const { sendSms } = require('../lib/sms');

const router = express.Router();

const DAY_MS = 24 * 60 * 60 * 1000;
const ADMIN_ALERT_COOLDOWN_MS = 24 * DAY_MS;
let lastAdminAlertAt = 0;

function daysBetween(from, to) {
  return Math.max(0, (to.getTime() - from.getTime()) / DAY_MS);
}

async function notifyAdmins(criticalItems) {
  try {
    const settings = await prisma.settings.findFirst();
    const email = settings?.adminEmail || settings?.supportEmail || null;
    const phone = settings?.adminPhone || settings?.contactPhone || null;
    if (!email && !phone) return;

    const lines = criticalItems.map(
      (item) =>
        `- ${item.name}: sold ${item.units7} units this week, ${item.stock} left in stock.`
    );
    const subject = `Restock alert: ${criticalItems.length} product${criticalItems.length === 1 ? '' : 's'} need attention`;
    const text = [
      'Dream More restock alert',
      '',
      ...lines,
      '',
      'Open the admin dashboard to restock these products.',
    ].join('\n');
    const html = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#20283a;">
        <h2 style="color:#cf5427;">Restock Alert</h2>
        <p>The following products need restocking based on recent sales:</p>
        <ul>${criticalItems
          .map(
            (item) =>
              `<li><strong>${item.name}</strong> — sold ${item.units7} units this week, ${item.stock} left in stock.</li>`
          )
          .join('')}</ul>
        <p>Open the admin dashboard to restock these products.</p>
      </div>`;

    const jobs = [];
    if (email) {
      jobs.push(
        sendEmail({ to: email, subject, text, html }).catch((e) =>
          console.error('Restock admin email failed:', e.message)
        )
      );
    }
    if (phone) {
      const smsMessage = sanitizeForSms(
        `Dream More restock alert: ${criticalItems
          .slice(0, 3)
          .map((i) => `${i.name} (${i.stock} left)`)
          .join(', ')}. Check admin dashboard.`
      );
      jobs.push(
        sendSms({ to: phone, message: smsMessage }).catch((e) =>
          console.error('Restock admin SMS failed:', e.message)
        )
      );
    }
    await Promise.all(jobs);
    lastAdminAlertAt = Date.now();
    console.log(`Restock admin alert sent for ${criticalItems.length} product(s).`);
  } catch (error) {
    console.error('Failed to send restock admin alert:', error);
  }
}

function sanitizeForSms(text) {
  return String(text ?? '')
    .replace(/[*<>{}\[\]_`~#|\\]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 450);
}

router.get('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const now = new Date();
    const last7 = new Date(now.getTime() - 7 * DAY_MS);
    const last30 = new Date(now.getTime() - 30 * DAY_MS);

    const orderFilter = {
      productId: { not: null },
      createdAt: { gte: last30 },
      order: { status: { not: 'CANCELLED' } },
    };

    const [sales7, sales30] = await Promise.all([
      prisma.orderItem.groupBy({
        by: ['productId'],
        where: { ...orderFilter, createdAt: { gte: last7 } },
        _sum: { quantity: true },
      }),
      prisma.orderItem.groupBy({
        by: ['productId'],
        where: orderFilter,
        _sum: { quantity: true },
      }),
    ]);

    const units7Map = new Map(
      sales7.map((row) => [row.productId, row._sum.quantity || 0])
    );
    const units30Map = new Map(
      sales30.map((row) => [row.productId, row._sum.quantity || 0])
    );

    const productIds = Array.from(
      new Set([...units7Map.keys(), ...units30Map.keys()])
    );

    const products = productIds.length
      ? await prisma.product.findMany({
          where: { id: { in: productIds } },
          select: {
            id: true,
            name: true,
            sku: true,
            stock: true,
            images: true,
            availabilityStatus: true,
            restockQuantity: true,
          },
        })
      : [];

    const LOW_STOCK_THRESHOLD = 5;
    const FAST_MOVING_UNITS_7 = 5;
    const CRITICAL_DAYS_OF_STOCK = 3;

    const recommendations = products
      .map((product) => {
        const units7 = units7Map.get(product.id) || 0;
        const units30 = units30Map.get(product.id) || 0;
        const stock = typeof product.stock === 'number' ? product.stock : 0;
        const velocityPerDay = units7 / 7;
        const daysOfStock =
          velocityPerDay > 0 ? Math.floor(stock / velocityPerDay) : null;

        let badge = null;
        if (
          stock <= 0 ||
          (velocityPerDay > 0 &&
            daysOfStock !== null &&
            daysOfStock <= CRITICAL_DAYS_OF_STOCK)
        ) {
          badge = 'CRITICAL_RESTOCK';
        } else if (units7 >= FAST_MOVING_UNITS_7 || velocityPerDay >= 1) {
          badge = 'FAST_MOVING';
        } else if (stock <= LOW_STOCK_THRESHOLD && units30 > 0) {
          badge = 'LOW_STOCK';
        }

        if (!badge) return null;

        let message;
        if (badge === 'CRITICAL_RESTOCK') {
          message = stock <= 0
            ? `Out of stock: ${product.name} sold ${units7} units this week and ${units30} in the last 30 days. Restock immediately to avoid lost sales.`
            : `High Demand: ${product.name} sold ${units7} units this week and only ${stock} left (about ${daysOfStock} day${daysOfStock === 1 ? '' : 's'} of stock). Restock immediately.`;
        } else if (badge === 'FAST_MOVING') {
          message = `Fast Moving: ${product.name} sold ${units7} units this week (${units30} in 30 days) with ${stock} in stock. Consider restocking soon.`;
        } else {
          message = `Low Stock: ${product.name} has only ${stock} units left after ${units30} sales in the last 30 days. Restock before it runs out.`;
        }

        return {
          productId: product.id,
          name: product.name,
          sku: product.sku || null,
          image: Array.isArray(product.images) ? product.images[0] || null : null,
          stock,
          units7,
          units30,
          velocityPerDay: Math.round(velocityPerDay * 10) / 10,
          daysOfStock,
          badge,
          suggestedQuantity:
            product.restockQuantity && product.restockQuantity > 0
              ? product.restockQuantity
              : Math.max(10, units7 * 2),
          message,
        };
      })
      .filter(Boolean)
      .sort((a, b) => {
        const rank = { CRITICAL_RESTOCK: 0, FAST_MOVING: 1, LOW_STOCK: 2 };
        if (rank[a.badge] !== rank[b.badge]) return rank[a.badge] - rank[b.badge];
        if (b.units7 !== a.units7) return b.units7 - a.units7;
        return a.stock - b.stock;
      });

    const critical = recommendations.filter(
      (item) => item.badge === 'CRITICAL_RESTOCK'
    );
    if (
      critical.length > 0 &&
      Date.now() - lastAdminAlertAt > ADMIN_ALERT_COOLDOWN_MS
    ) {
      notifyAdmins(critical).catch(() => {});
    }

    res.json({
      success: true,
      generatedAt: now.toISOString(),
      windows: { days7: 7, days30: 30 },
      summary: {
        total: recommendations.length,
        critical: critical.length,
        fastMoving: recommendations.filter((i) => i.badge === 'FAST_MOVING')
          .length,
        lowStock: recommendations.filter((i) => i.badge === 'LOW_STOCK')
          .length,
      },
      recommendations,
    });
  } catch (error) {
    console.error('Failed to build restock recommendations:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to load restock recommendations',
    });
  }
});

router.post(
  '/:productId/restock',
  requireAuth,
  requireAdmin,
  async (req, res) => {
    try {
      const { productId } = req.params;
      const quantity = parseInt(req.body?.quantity, 10);
      if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 100000) {
        return res.status(400).json({
          success: false,
          error: 'Quantity must be a whole number between 1 and 100000.',
        });
      }

      const product = await prisma.product.findUnique({
        where: { id: productId },
        select: { id: true, stock: true, name: true },
      });
      if (!product) {
        return res.status(404).json({ success: false, error: 'Product not found.' });
      }

      const currentStock = typeof product.stock === 'number' ? product.stock : 0;
      const newStock = currentStock + quantity;
      const updated = await prisma.product.update({
        where: { id: productId },
        data: {
          stock: newStock,
          availabilityStatus: 'AVAILABLE',
          outOfStockAt: null,
        },
        select: {
          id: true,
          name: true,
          stock: true,
          availabilityStatus: true,
        },
      });

      res.json({
        success: true,
        product: { ...updated, previousStock: currentStock, added: quantity },
      });
    } catch (error) {
      console.error('Failed to restock product:', error);
      res.status(500).json({ success: false, error: 'Failed to restock product' });
    }
  }
);

module.exports = router;
