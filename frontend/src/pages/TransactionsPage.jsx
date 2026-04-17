import { useEffect, useMemo, useState } from "react"
import {
  createCategoryRule,
  getCategoryRules,
  getTransactions,
  updateTransactionCategory,
} from "../api"

const CATEGORY_OPTIONS = [
  "food",
  "transport",
  "shopping",
  "bills",
  "groceries",
  "entertainment",
  "health",
  "others",
]

function TransactionsPage() {
  const [transactions, setTransactions] = useState([])
  const [rules, setRules] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [savingCategoryId, setSavingCategoryId] = useState(null)
  const [savingRuleId, setSavingRuleId] = useState(null)

  const loadData = async () => {
    try {
      setLoading(true)

      const [transactionsData, rulesData] = await Promise.all([
        getTransactions(),
        getCategoryRules(),
      ])

      const preparedTransactions = transactionsData.map((txn) => ({
        ...txn,
        selectedCategory: txn.category || "others",
        ruleSavedForCurrentCategory: rulesData.some(
          (rule) =>
            rule.merchant_keyword?.toLowerCase() === txn.merchant?.toLowerCase() &&
            rule.category === (txn.category || "others")
        ),
      }))

      setTransactions(preparedTransactions)
      setRules(rulesData)
      setError("")
    } catch (err) {
      console.error("Error fetching transactions/rules:", err)
      setError("Failed to load transactions.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const filteredTransactions = useMemo(() => {
    return transactions.filter((txn) => {
      const merchant = txn.merchant?.toLowerCase() || ""
      const matchesSearch = merchant.includes(search.toLowerCase())
      const matchesCategory =
        categoryFilter === "all" ? true : txn.category === categoryFilter

      return matchesSearch && matchesCategory
    })
  }, [transactions, search, categoryFilter])

  const handleSelectChange = (id, newCategory) => {
    setMessage("")

    setTransactions((prev) =>
      prev.map((txn) =>
        txn.id === id
          ? {
              ...txn,
              selectedCategory: newCategory,
              ruleSavedForCurrentCategory: false,
            }
          : txn
      )
    )
  }

  const handleUpdateCategory = async (txn) => {
    try {
      setMessage("")
      setSavingCategoryId(txn.id)

      const updatedTxn = await updateTransactionCategory(txn.id, txn.selectedCategory)

      setTransactions((prev) =>
        prev.map((item) =>
          item.id === txn.id
            ? {
                ...item,
                ...updatedTxn,
                selectedCategory: updatedTxn.category || "others",
                ruleSavedForCurrentCategory: rules.some(
                  (rule) =>
                    rule.merchant_keyword?.toLowerCase() === item.merchant?.toLowerCase() &&
                    rule.category === updatedTxn.category
                ),
              }
            : item
        )
      )

      setMessage(`Category updated for "${txn.merchant}".`)
    } catch (err) {
      console.error("Update failed:", err)
      setMessage("Failed to update category.")
    } finally {
      setSavingCategoryId(null)
    }
  }

  const handleSaveRule = async (txn) => {
    try {
      setMessage("")
      setSavingRuleId(txn.id)

      const savedRule = await createCategoryRule(txn.merchant, txn.selectedCategory)

      setRules((prev) => {
        const existingIndex = prev.findIndex(
          (rule) =>
            rule.merchant_keyword?.toLowerCase() === savedRule.merchant_keyword?.toLowerCase()
        )

        if (existingIndex >= 0) {
          const updated = [...prev]
          updated[existingIndex] = savedRule
          return updated
        }

        return [savedRule, ...prev]
      })

      setTransactions((prev) =>
        prev.map((item) =>
          item.id === txn.id
            ? {
                ...item,
                category: txn.selectedCategory,
                selectedCategory: txn.selectedCategory,
                ruleSavedForCurrentCategory: true,
              }
            : item
        )
      )

      setMessage(`Rule saved: "${txn.merchant}" → ${txn.selectedCategory}`)
    } catch (err) {
      console.error("Save rule failed:", err)
      setMessage("Failed to save rule.")
    } finally {
      setSavingRuleId(null)
    }
  }

  const formatSource = (source) => {
    if (!source) return "-"
    if (source === "ai") return "AI"
    if (source === "rule") return "Rule"
    if (source === "manual") return "Manual"
    return source
  }

  const formatAmount = (amount) => {
    return Number(amount || 0).toFixed(2)
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-blue-600 mb-6">Transactions</h1>

      <div className="bg-white rounded shadow p-4 mb-6">
        <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
          <input
            type="text"
            placeholder="Search by merchant..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border rounded p-2 w-full md:w-80"
          />

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="border rounded p-2 w-full md:w-56"
          >
            <option value="all">All categories</option>
            {CATEGORY_OPTIONS.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
      </div>

      {message && <p className="mb-4 text-sm font-medium text-green-700">{message}</p>}
      {loading && <p>Loading transactions...</p>}
      {error && <p className="text-red-600 font-medium">{error}</p>}

      {!loading && !error && filteredTransactions.length === 0 && (
        <p className="text-gray-700">No transactions found.</p>
      )}

      {!loading && !error && filteredTransactions.length > 0 && (
        <div className="bg-white rounded shadow overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gray-100">
              <tr>
                <th className="text-left p-3">ID</th>
                <th className="text-left p-3">Merchant</th>
                <th className="text-left p-3">Amount</th>
                <th className="text-left p-3">Currency</th>
                <th className="text-left p-3">Type</th>
                <th className="text-left p-3">Category</th>
                <th className="text-left p-3">Source</th>
                <th className="text-left p-3">Actions</th>
                <th className="text-left p-3">Date</th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.map((txn) => {
                const categoryChanged = txn.selectedCategory !== txn.category

                return (
                  <tr key={txn.id} className="border-t align-top">
                    <td className="p-3">{txn.id}</td>
                    <td className="p-3 font-medium">{txn.merchant || "-"}</td>
                    <td className="p-3">{formatAmount(txn.amount)}</td>
                    <td className="p-3">{txn.currency || "SGD"}</td>
                    <td className="p-3">{txn.transaction_type || "-"}</td>
                    <td className="p-3">
                      <select
                        value={txn.selectedCategory}
                        onChange={(e) => handleSelectChange(txn.id, e.target.value)}
                        className="border rounded p-2"
                      >
                        {CATEGORY_OPTIONS.map((category) => (
                          <option key={category} value={category}>
                            {category}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-3">
                      <span className="inline-block px-2 py-1 rounded bg-gray-100 text-sm">
                        {formatSource(txn.category_source)}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="flex flex-col gap-2">
                        <button
                          onClick={() => handleUpdateCategory(txn)}
                          disabled={!categoryChanged || savingCategoryId === txn.id}
                          className={`px-3 py-1 rounded text-white ${
                            !categoryChanged || savingCategoryId === txn.id
                              ? "bg-gray-400 cursor-not-allowed"
                              : "bg-blue-600 hover:bg-blue-700"
                          }`}
                        >
                          {savingCategoryId === txn.id ? "Saving..." : "Update Category"}
                        </button>

                        <button
                          onClick={() => handleSaveRule(txn)}
                          disabled={
                            savingRuleId === txn.id ||
                            !txn.merchant ||
                            txn.ruleSavedForCurrentCategory
                          }
                          className={`px-3 py-1 rounded text-white ${
                            savingRuleId === txn.id ||
                            !txn.merchant ||
                            txn.ruleSavedForCurrentCategory
                              ? "bg-gray-400 cursor-not-allowed"
                              : "bg-green-600 hover:bg-green-700"
                          }`}
                        >
                          {savingRuleId === txn.id
                            ? "Saving Rule..."
                            : txn.ruleSavedForCurrentCategory
                            ? "Rule Saved"
                            : "Save as Rule"}
                        </button>
                      </div>
                    </td>
                    <td className="p-3">{txn.transaction_date}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default TransactionsPage