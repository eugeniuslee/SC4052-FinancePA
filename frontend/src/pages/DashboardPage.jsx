import { useEffect, useMemo, useState } from "react"
import { getTransactions, getReminders } from "../api"

const CATEGORY_ORDER = [
  "food",
  "transport",
  "shopping",
  "bills",
  "groceries",
  "entertainment",
  "health",
  "others",
]

function formatCurrency(value) {
  return `$${Number(value || 0).toFixed(2)}`
}

function formatDate(value) {
  if (!value) return "-"
  return new Date(value).toLocaleDateString()
}

function startOfDay(date) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

function isWithinLastDays(dateValue, days) {
  const txnDate = startOfDay(new Date(dateValue))
  const today = startOfDay(new Date())
  const diffMs = today.getTime() - txnDate.getTime()
  const diffDays = diffMs / (1000 * 60 * 60 * 24)
  return diffDays >= 0 && diffDays < days
}

function sumAmounts(items) {
  return items.reduce((sum, item) => sum + Number(item.amount || 0), 0)
}

function groupByCategory(items) {
  const result = {
    food: 0,
    transport: 0,
    shopping: 0,
    bills: 0,
    groceries: 0,
    entertainment: 0,
    health: 0,
    others: 0,
  }

  for (const item of items) {
    const category = item.category || "others"
    if (result[category] !== undefined) {
      result[category] += Number(item.amount || 0)
    } else {
      result.others += Number(item.amount || 0)
    }
  }

  return result
}

function getTopCategory(categoryTotals) {
  let topCategory = "others"
  let topValue = 0

  for (const [category, value] of Object.entries(categoryTotals)) {
    if (value > topValue) {
      topCategory = category
      topValue = value
    }
  }

  return { category: topCategory, value: topValue }
}

function getComparisonText(currentTotal, previousTotal, label) {
  if (previousTotal === 0 && currentTotal === 0) {
    return `No spending recorded for the current or previous ${label}.`
  }

  if (previousTotal === 0 && currentTotal > 0) {
    return `You spent ${formatCurrency(currentTotal)} in the current ${label}. There is no previous ${label} data for comparison.`
  }

  const diff = currentTotal - previousTotal
  const percent = Math.abs((diff / previousTotal) * 100).toFixed(0)

  if (diff > 0) {
    return `Your ${label} spending is higher than the previous ${label} by ${percent}%.`
  }

  if (diff < 0) {
    return `Your ${label} spending is lower than the previous ${label} by ${percent}%.`
  }

  return `Your ${label} spending is the same as the previous ${label}.`
}

function DonutChart({ data }) {
  const entries = CATEGORY_ORDER
    .map((category) => ({
      name: category,
      value: Number(data[category] || 0),
    }))
    .filter((item) => item.value > 0)

  const total = entries.reduce((sum, item) => sum + item.value, 0)

  if (total === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-gray-500 border rounded">
        No category data yet.
      </div>
    )
  }

  const colors = [
    "#3b82f6",
    "#10b981",
    "#f59e0b",
    "#ef4444",
    "#8b5cf6",
    "#06b6d4",
    "#f97316",
    "#6b7280",
  ]

  let cumulative = 0
  const radius = 70
  const circumference = 2 * Math.PI * radius

  return (
    <div className="flex flex-col lg:flex-row gap-6 items-center">
      <div className="relative w-64 h-64">
        <svg width="256" height="256" viewBox="0 0 256 256">
          <g transform="rotate(-90 128 128)">
            {entries.map((item, index) => {
              const fraction = item.value / total
              const dash = fraction * circumference
              const gap = circumference - dash
              const circle = (
                <circle
                  key={item.name}
                  cx="128"
                  cy="128"
                  r={radius}
                  fill="transparent"
                  stroke={colors[index % colors.length]}
                  strokeWidth="28"
                  strokeDasharray={`${dash} ${gap}`}
                  strokeDashoffset={-cumulative}
                />
              )
              cumulative += dash
              return circle
            })}
          </g>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <p className="text-sm text-gray-500">Selected period</p>
          <p className="text-xl font-bold">{formatCurrency(total)}</p>
        </div>
      </div>

      <div className="w-full space-y-2">
        {entries.map((item, index) => {
          const percent = ((item.value / total) * 100).toFixed(0)
          return (
            <div key={item.name} className="flex items-center justify-between gap-4 border rounded p-2">
              <div className="flex items-center gap-3">
                <span
                  className="inline-block w-4 h-4 rounded-full"
                  style={{ backgroundColor: colors[index % colors.length] }}
                />
                <span className="capitalize">{item.name}</span>
              </div>
              <div className="text-right">
                <p className="font-medium">{formatCurrency(item.value)}</p>
                <p className="text-sm text-gray-500">{percent}%</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function InsightCard({ title, value, subtitle }) {
  return (
    <div className="bg-white p-4 rounded shadow">
      <h2 className="text-gray-500 text-sm">{title}</h2>
      <p className="text-2xl font-bold mt-2">{value}</p>
      {subtitle && <p className="text-sm text-gray-600 mt-2">{subtitle}</p>}
    </div>
  )
}

function getTimeBuckets(transactions, periodDays) {
  if (periodDays <= 14) { 
    const today = startOfDay(new Date())
    const buckets = []

    for (let i = periodDays - 1; i >= 0; i--) {
      const day = new Date(today)
      day.setDate(today.getDate() - i)

      buckets.push({
        key: day.toISOString().slice(0, 10),
        label: day.toLocaleDateString(undefined, { weekday: "short" }),
        total: 0,
      })
    }

    for (const txn of transactions) {
      const key = startOfDay(new Date(txn.transaction_date)).toISOString().slice(0, 10)
      const bucket = buckets.find((b) => b.key === key)
      if (bucket) {
        bucket.total += Number(txn.amount || 0)
      }
    }

    return buckets
  }

  const today = startOfDay(new Date())
  const buckets = []

  for (let i = 0; i < periodDays; i += 7) {
    const end = new Date(today)
    end.setDate(today.getDate() - i)

    const start = new Date(end)
    start.setDate(end.getDate() - 6)

    buckets.push({
      start,
      end,
      label: `${start.toLocaleDateString(undefined, { month: "short", day: "numeric" })} - ${end.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`,
      total: 0,
    })
  }

  buckets.reverse()

  for (const txn of transactions) {
    const txnDate = startOfDay(new Date(txn.transaction_date))
    const bucket = buckets.find((b) => txnDate >= b.start && txnDate <= b.end)
    if (bucket) {
      bucket.total += Number(txn.amount || 0)
    }
  }

  return buckets
}

function SpendingBarChart({ buckets }) {
  const maxValue = Math.max(...buckets.map((b) => b.total), 0)

  if (buckets.length === 0) {
    return <p className="text-gray-600">No chart data available.</p>
  }

  return (
    <div className="space-y-3">
      {buckets.map((bucket) => {
        const width = maxValue > 0 ? `${(bucket.total / maxValue) * 100}%` : "0%"
        return (
          <div key={bucket.label}>
            <div className="flex justify-between text-sm mb-1">
              <span>{bucket.label}</span>
              <span>{formatCurrency(bucket.total)}</span>
            </div>
            <div className="w-full bg-gray-100 rounded h-4 overflow-hidden">
              <div
                className="h-4 rounded bg-blue-600"
                style={{ width }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

function CategoryBreakdownTable({ categoryTotals }) {
  const entries = CATEGORY_ORDER.map((category) => ({
    category,
    value: Number(categoryTotals[category] || 0),
  }))

  const total = entries.reduce((sum, entry) => sum + entry.value, 0)

  return (
    <div className="space-y-2">
      {entries.map((entry) => {
        const percent = total > 0 ? ((entry.value / total) * 100).toFixed(0) : 0
        return (
          <div key={entry.category} className="flex justify-between border rounded p-2">
            <span className="capitalize">{entry.category}</span>
            <span>
              {formatCurrency(entry.value)} · {percent}%
            </span>
          </div>
        )
      })}
    </div>
  )
}

function DashboardPage() {
  const [transactions, setTransactions] = useState([])
  const [reminders, setReminders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [selectedPeriod, setSelectedPeriod] = useState(7)
  const [analysisMode, setAnalysisMode] = useState("trend")

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const [transactionsData, remindersData] = await Promise.all([
          getTransactions(),
          getReminders(),
        ])

        const sortedTransactions = [...transactionsData].sort(
          (a, b) => new Date(b.transaction_date) - new Date(a.transaction_date)
        )

        setTransactions(sortedTransactions)
        setReminders(remindersData)
        setError("")
      } catch (err) {
        console.error("Error fetching dashboard data:", err)
        setError("Failed to load dashboard data.")
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  const dashboardData = useMemo(() => {
    const totalSpent = sumAmounts(transactions)
    const transactionCount = transactions.length

    const currentPeriodTransactions = transactions.filter((txn) =>
      isWithinLastDays(txn.transaction_date, selectedPeriod)
    )

    const previousPeriodTransactions = transactions.filter((txn) => {
      const txnDate = startOfDay(new Date(txn.transaction_date))
      const today = startOfDay(new Date())
      const diffMs = today.getTime() - txnDate.getTime()
      const diffDays = diffMs / (1000 * 60 * 60 * 24)
      return diffDays >= selectedPeriod && diffDays < selectedPeriod * 2
    })

    const currentTotal = sumAmounts(currentPeriodTransactions)
    const previousTotal = sumAmounts(previousPeriodTransactions)
    const categoryTotals = groupByCategory(currentPeriodTransactions)
    const overallCategoryTotals = groupByCategory(transactions)
    const topCategory = getTopCategory(categoryTotals)

    const highestTransaction =
      currentPeriodTransactions.length > 0
        ? [...currentPeriodTransactions].sort((a, b) => Number(b.amount || 0) - Number(a.amount || 0))[0]
        : null

    const comparisonText = getComparisonText(
      currentTotal,
      previousTotal,
      `${selectedPeriod}-day period`
    )

    const recentTransactions = currentPeriodTransactions
      .slice()
      .sort((a, b) => new Date(b.transaction_date) - new Date(a.transaction_date))
      .slice(0, 5)

    const buckets = getTimeBuckets(currentPeriodTransactions, selectedPeriod)

    return {
      totalSpent,
      transactionCount,
      currentTotal,
      previousTotal,
      categoryTotals,
      overallCategoryTotals,
      topCategory,
      highestTransaction,
      currentPeriodTransactions,
      recentTransactions,
      comparisonText,
      buckets,
    }
  }, [transactions, selectedPeriod])

  return (
    <div>
      <h1 className="text-3xl font-bold text-blue-600 mb-6">
        Finance PAaaS Dashboard
      </h1>

      {loading && <p>Loading dashboard...</p>}
      {error && <p className="text-red-600 font-medium">{error}</p>}

      {!loading && !error && (
        <div className="space-y-6">
          <div className="bg-white rounded shadow p-4">
            <div className="flex flex-col lg:flex-row gap-4 lg:items-end lg:justify-between">
              <div>
                <h2 className="text-xl font-semibold text-gray-800">Assistant Analysis</h2>
                <p className="text-sm text-gray-600 mt-1">
                  Explore recent spending patterns and category breakdowns.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Period</label>
                  
                  <select
                    value={selectedPeriod}
                    onChange={(e) => setSelectedPeriod(Number(e.target.value))}
                    className="border rounded p-2"
                  >
                    <option value={7}>Last 7 days</option>
                    <option value={14}>Last 14 days</option>
                    <option value={30}>Last 30 days</option>
                    <option value={60}>Last 60 days</option>
                    <option value={90}>Last 90 days</option>
                    <option value={180}>Last 180 days</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm text-gray-600 mb-1">View</label>
                  <select
                    value={analysisMode}
                    onChange={(e) => setAnalysisMode(e.target.value)}
                    className="border rounded p-2"
                  >
                    <option value="trend">Spending over time</option>
                    <option value="category">Category breakdown</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded shadow p-5">
            <h2 className="text-xl font-semibold text-blue-900 mb-2">
              Spending Insight
            </h2>
            <p className="text-blue-900">{dashboardData.comparisonText}</p>
            <p className="text-sm text-blue-800 mt-2">
              Showing analysis for the last {selectedPeriod} days only.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <InsightCard
              title="Total Spent"
              value={formatCurrency(dashboardData.totalSpent)}
              subtitle="All recorded transactions"
            />
            <InsightCard
              title={`Last ${selectedPeriod} Days`}
              value={formatCurrency(dashboardData.currentTotal)}
              subtitle={`${dashboardData.currentPeriodTransactions.length} transaction(s)`}
            />
            <InsightCard
              title="Top Category"
              value={dashboardData.topCategory.value > 0 ? dashboardData.topCategory.category : "-"}
              subtitle={
                dashboardData.topCategory.value > 0
                  ? formatCurrency(dashboardData.topCategory.value)
                  : "No spending in selected period"
              }
            />
            <InsightCard
              title="Upcoming Reminders"
              value={reminders.length}
              subtitle="Bills to watch"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded shadow p-4">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">
                {analysisMode === "trend" ? "Spending Over Time" : "Category Breakdown"}
              </h2>

              {analysisMode === "trend" ? (
                <SpendingBarChart buckets={dashboardData.buckets} />
              ) : (
                <CategoryBreakdownTable categoryTotals={dashboardData.categoryTotals} />
              )}
            </div>

            <div className="bg-white rounded shadow p-4">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">
                Category Share
              </h2>
              <DonutChart data={dashboardData.categoryTotals} />
            </div>
          </div>

          <div className="bg-white rounded shadow p-4">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              Assistant Highlights
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border rounded p-3">
                <p className="font-medium text-gray-800">Recent spending trend</p>
                <p className="text-sm text-gray-600 mt-1">
                  {dashboardData.comparisonText}
                </p>
              </div>

              <div className="border rounded p-3">
                <p className="font-medium text-gray-800">Highest transaction in selected period</p>
                {dashboardData.highestTransaction ? (
                  <p className="text-sm text-gray-600 mt-1">
                    {dashboardData.highestTransaction.merchant || "Unknown merchant"} ·{" "}
                    {formatCurrency(dashboardData.highestTransaction.amount)} ·{" "}
                    {dashboardData.highestTransaction.category || "uncategorized"}
                  </p>
                ) : (
                  <p className="text-sm text-gray-600 mt-1">
                    No transactions in selected period.
                  </p>
                )}
              </div>

              <div className="border rounded p-3">
                <p className="font-medium text-gray-800">Top category in selected period</p>
                <p className="text-sm text-gray-600 mt-1">
                  {dashboardData.topCategory.value > 0
                    ? `${dashboardData.topCategory.category} at ${formatCurrency(
                        dashboardData.topCategory.value
                      )}`
                    : "No recent category trend yet."}
                </p>
              </div>

              <div className="border rounded p-3">
                <p className="font-medium text-gray-800">Reminder watch</p>
                <p className="text-sm text-gray-600 mt-1">
                  You currently have {reminders.length} reminder(s) pending.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded shadow p-4">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              Recent Transactions in Selected Period
            </h2>

            {dashboardData.recentTransactions.length === 0 ? (
              <p className="text-gray-600">No transactions in the selected period.</p>
            ) : (
              <div className="space-y-3">
                {dashboardData.recentTransactions.map((txn) => (
                  <div
                    key={txn.id}
                    className="border rounded p-3 flex justify-between gap-4"
                  >
                    <div>
                      <p className="font-medium">{txn.merchant || "Unknown merchant"}</p>
                      <p className="text-sm text-gray-600">
                        {(txn.category || "uncategorized")} · {(txn.category_source || "-")} · {formatDate(txn.transaction_date)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">{formatCurrency(txn.amount)}</p>
                      <p className="text-sm text-gray-600">{txn.currency || "SGD"}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded shadow p-4">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              Overall Category Totals
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {CATEGORY_ORDER.map((category) => (
                <div key={category} className="border rounded p-3">
                  <p className="capitalize text-gray-600">{category}</p>
                  <p className="text-lg font-semibold mt-1">
                    {formatCurrency(dashboardData.overallCategoryTotals[category])}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default DashboardPage