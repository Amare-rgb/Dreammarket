"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, PackagePlus, RefreshCw, TrendingUp } from "lucide-react";
import { api } from "@/app/lib/api";

type Badge = "CRITICAL_RESTOCK" | "FAST_MOVING" | "LOW_STOCK";

interface Recommendation {
  productId: string;
  name: string;
  sku: string | null;
  image: string | null;
  stock: number;
  units7: number;
  units30: number;
  velocityPerDay: number;
  daysOfStock: number | null;
  badge: Badge;
  suggestedQuantity: number;
  message: string;
}

interface RestockResponse {
  success: boolean;
  recommendations: Recommendation[];
  summary: { total: number; critical: number; fastMoving: number; lowStock: number };
}

const BADGE_STYLES: Record<Badge, { label: string; className: string }> = {
  CRITICAL_RESTOCK: {
    label: "Critical Restock",
    className: "bg-red-100 text-red-700 ring-red-200",
  },
  FAST_MOVING: {
    label: "Fast Moving",
    className: "bg-amber-100 text-amber-700 ring-amber-200",
  },
  LOW_STOCK: {
    label: "Low Stock",
    className: "bg-blue-100 text-blue-700 ring-blue-200",
  },
};

export default function RestockRecommendations() {
  const [items, setItems] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [restockingId, setRestockingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get<RestockResponse>("/api/admin/restock-recommendations");
      const list = res.data?.recommendations || [];
      setItems(list);
      setQuantities((prev) => {
        const next = { ...prev };
        for (const item of list) {
          if (next[item.productId] === undefined) {
            next[item.productId] = item.suggestedQuantity;
          }
        }
        return next;
      });
    } catch (err) {
      setError("Could not load restock recommendations.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const restock = async (item: Recommendation) => {
    const qty = quantities[item.productId] ?? item.suggestedQuantity;
    if (!Number.isSafeInteger(qty) || qty < 1) {
      setNotice("Enter a valid quantity (1 or more).");
      return;
    }
    try {
      setRestockingId(item.productId);
      setNotice(null);
      await api.post(`/api/admin/restock-recommendations/${item.productId}/restock`, {
        quantity: qty,
      });
      setNotice(`Restocked ${item.name} by ${qty} unit${qty === 1 ? "" : "s"}.`);
      await load();
    } catch (err) {
      console.error(err);
      setNotice("Restock failed. Please try again.");
    } finally {
      setRestockingId(null);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-4">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <RefreshCw className="h-4 w-4 animate-spin" />
          Analyzing sales for restock recommendations...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error}
        <button onClick={load} className="ml-3 font-semibold underline">
          Retry
        </button>
      </div>
    );
  }

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
      <div className="flex items-center justify-between border-b border-gray-200 p-4">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            Restock Recommendations
          </h3>
          <p className="mt-0.5 text-xs text-gray-500">
            Based on real order data from the last 7 and 30 days
          </p>
        </div>
        <button
          onClick={load}
          className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-600 transition hover:bg-gray-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {notice && (
        <div className="border-b border-gray-100 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-700">
          {notice}
        </div>
      )}

      <ul className="divide-y divide-gray-100">
        {items.map((item) => {
          const badge = BADGE_STYLES[item.badge];
          const qty = quantities[item.productId] ?? item.suggestedQuantity;
          return (
            <li key={item.productId} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                {item.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-11 w-11 shrink-0 rounded-lg border border-gray-200 object-cover"
                  />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-gray-100">
                    <PackagePlus className="h-5 w-5 text-gray-400" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-gray-900">
                      {item.name}
                    </p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ring-1 ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-gray-500">{item.message}</p>
                  <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-[11px] text-gray-500">
                    <span>
                      Stock: <strong className="text-gray-800">{item.stock}</strong>
                    </span>
                    <span>
                      Sold (7d): <strong className="text-gray-800">{item.units7}</strong>
                    </span>
                    <span>
                      Sold (30d): <strong className="text-gray-800">{item.units30}</strong>
                    </span>
                    {item.daysOfStock !== null && (
                      <span>
                        ~{item.daysOfStock}d of stock left
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <div className="flex items-center rounded-lg border border-gray-200">
                  <input
                    type="number"
                    min={1}
                    value={qty}
                    onChange={(e) =>
                      setQuantities((prev) => ({
                        ...prev,
                        [item.productId]: Math.max(1, parseInt(e.target.value, 10) || 1),
                      }))
                    }
                    className="h-9 w-16 border-0 text-center text-sm font-semibold text-gray-900 outline-none"
                    aria-label={`Restock quantity for ${item.name}`}
                  />
                </div>
                <button
                  type="button"
                  disabled={restockingId === item.productId}
                  onClick={() => restock(item)}
                  className="flex h-9 items-center gap-1.5 rounded-lg bg-[#20283a] px-3.5 text-xs font-bold text-white transition hover:bg-[#30384f] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {restockingId === item.productId ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <TrendingUp className="h-3.5 w-3.5" />
                  )}
                  Restock
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
