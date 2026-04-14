import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  Package,
  AlertTriangle,
  TrendingUp,
  DollarSign,
  ShoppingBag,
  Layers,
} from "lucide-react";

import inventoryData from "@/data/inventory.json";

// ─── Derived analytics from static data ───────────────────────────────────────

type Item = typeof inventoryData[0];

const totalItems = inventoryData.length;
const totalValue = inventoryData.reduce((s, i) => s + i.price * i.stock, 0);
const categories = [...new Set(inventoryData.map((i) => i.category))];
const criticalCount = inventoryData.filter((i) => i.status === "Critical").length;
const lowStockCount = inventoryData.filter((i) => i.status === "Low Stock").length;
const inStockCount = inventoryData.filter((i) => i.status === "In Stock").length;

// Stock health pie data
const stockHealthData = [
  { name: "In Stock", value: inStockCount, color: "hsl(var(--success))" },
  { name: "Low Stock", value: lowStockCount, color: "hsl(var(--warning))" },
  { name: "Critical", value: criticalCount, color: "hsl(var(--destructive))" },
];

// Category breakdown – item count + total stock value
const categoryMap: Record<string, { items: number; value: number }> = {};
inventoryData.forEach((i) => {
  if (!categoryMap[i.category]) categoryMap[i.category] = { items: 0, value: 0 };
  categoryMap[i.category].items += 1;
  categoryMap[i.category].value = +(categoryMap[i.category].value + i.price * i.stock).toFixed(2);
});
const categoryData = Object.entries(categoryMap)
  .map(([name, d]) => ({ name, items: d.items, value: d.value }))
  .sort((a, b) => b.value - a.value);

// Top items by stock value
const topItems = [...inventoryData]
  .map((i) => ({ ...i, stockValue: +(i.price * i.stock).toFixed(2) }))
  .sort((a, b) => b.stockValue - a.stockValue)
  .slice(0, 8);

// Reorder alerts (Critical + Low Stock), sorted by stock asc
const reorderAlerts = inventoryData
  .filter((i) => i.status === "Critical" || i.status === "Low Stock")
  .sort((a, b) => a.stock - b.stock);

// Max stock value for progress bar scaling
const maxCategoryValue = categoryData[0]?.value ?? 1;

// ─── Helpers ──────────────────────────────────────────────────────────────────

const statusColor = (status: string) => {
  switch (status) {
    case "In Stock":  return "bg-success text-success-foreground";
    case "Low Stock": return "bg-warning text-warning-foreground";
    case "Critical":  return "bg-destructive text-destructive-foreground";
    default:          return "bg-muted text-muted-foreground";
  }
};

const fmt = (n: number) =>
  n >= 1000 ? `$${(n / 1000).toFixed(1)}k` : `$${n.toFixed(0)}`;

// ─── Component ────────────────────────────────────────────────────────────────

const InventoryAnalysis = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground">Inventory Analysis</h1>
          <p className="text-muted-foreground">
            Stock health, value distribution, and reorder alerts
          </p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total SKUs</CardTitle>
              <Package className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalItems}</div>
              <p className="text-xs text-muted-foreground">{categories.length} categories</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Stock Value</CardTitle>
              <DollarSign className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{fmt(totalValue)}</div>
              <p className="text-xs text-muted-foreground">across all items</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
              <AlertTriangle className="w-4 h-4 text-warning" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-warning">{lowStockCount + criticalCount}</div>
              <p className="text-xs text-muted-foreground">{criticalCount} critical</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Stock Coverage</CardTitle>
              <TrendingUp className="w-4 h-4 text-success" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-success">
                {Math.round((inStockCount / totalItems) * 100)}%
              </div>
              <p className="text-xs text-muted-foreground">{inStockCount} items healthy</p>
            </CardContent>
          </Card>
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Stock Health Pie */}
          <Card>
            <CardHeader>
              <CardTitle>Stock Health</CardTitle>
              <CardDescription>Distribution by stock status</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stockHealthData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {stockHealthData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                        fontSize: "13px",
                      }}
                      formatter={(value: number, name: string) => [`${value} items`, name]}
                    />
                    <Legend wrapperStyle={{ fontSize: "13px", paddingTop: "12px" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Legend detail */}
              <div className="grid grid-cols-3 gap-3 mt-2">
                {stockHealthData.map((d) => (
                  <div key={d.name} className="text-center">
                    <div className="text-xl font-bold">{d.value}</div>
                    <Badge className={statusColor(d.name)} variant="outline">
                      {d.name}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Category Value Bar */}
          <Card>
            <CardHeader>
              <CardTitle>Category Stock Value</CardTitle>
              <CardDescription>Total value (price × stock) per category</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={categoryData.slice(0, 8)}
                    layout="vertical"
                    margin={{ top: 0, right: 20, left: 10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} className="opacity-20" />
                    <XAxis
                      type="number"
                      tickFormatter={(v) => fmt(v)}
                      axisLine={false}
                      tickLine={false}
                      style={{ fontSize: 11 }}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={110}
                      axisLine={false}
                      tickLine={false}
                      style={{ fontSize: 11 }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                        fontSize: "13px",
                      }}
                      formatter={(v: number) => [`$${v.toFixed(2)}`, "Stock Value"]}
                    />
                    <Bar dataKey="value" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Reorder Alerts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-warning" />
              Reorder Alerts
            </CardTitle>
            <CardDescription>
              Items with stock ≤ 15 units — action required
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Last Updated</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reorderAlerts.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell className="text-muted-foreground">{item.category}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold w-6 text-right">{item.stock}</span>
                          <Progress
                            value={Math.min((item.stock / 15) * 100, 100)}
                            className="w-16 h-2"
                          />
                        </div>
                      </TableCell>
                      <TableCell>${item.price}</TableCell>
                      <TableCell>
                        <Badge className={statusColor(item.status)}>{item.status}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {item.lastUpdated}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Top Items by Value */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-primary" />
              Top Items by Stock Value
            </CardTitle>
            <CardDescription>Highest-value items currently in stock</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {topItems.map((item, idx) => (
                <div key={item.id} className="flex items-center gap-4">
                  <span className="text-lg font-bold text-muted-foreground w-6 shrink-0">
                    {idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-medium text-sm truncate">{item.name}</span>
                      <span className="text-sm font-semibold shrink-0">
                        ${item.stockValue.toFixed(0)}
                      </span>
                    </div>
                    <Progress
                      value={(item.stockValue / topItems[0].stockValue) * 100}
                      className="h-1.5"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground mt-1">
                      <span>{item.category}</span>
                      <span>{item.stock} units @ ${item.price}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Category breakdown table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-primary" />
              Category Breakdown
            </CardTitle>
            <CardDescription>Item count and total stock value by category</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {categoryData.map((cat) => (
                <div key={cat.name} className="flex items-center gap-4">
                  <div className="w-36 text-sm font-medium truncate shrink-0">{cat.name}</div>
                  <div className="flex-1">
                    <Progress
                      value={(cat.value / maxCategoryValue) * 100}
                      className="h-2"
                    />
                  </div>
                  <div className="text-right shrink-0 w-28">
                    <span className="text-sm font-semibold">${cat.value.toFixed(0)}</span>
                    <span className="text-xs text-muted-foreground ml-2">
                      ({cat.items} SKUs)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default InventoryAnalysis;
