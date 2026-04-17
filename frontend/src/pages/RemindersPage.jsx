import { useEffect, useState } from "react"
import { getReminders } from "../api"

function RemindersPage() {
  const [reminders, setReminders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      const data = await getReminders()
      setReminders(data)
      setLoading(false)
    }

    fetchData()
  }, [])

  return (
    <div>
      <h1 className="text-3xl font-bold text-blue-600 mb-6">
        Reminders
      </h1>

      {loading && <p>Loading...</p>}

      {!loading && reminders.length === 0 && (
        <p>No reminders</p>
      )}

      {!loading && reminders.length > 0 && (
        <div className="bg-white rounded shadow">
          <table className="min-w-full">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-3 text-left">Issuer</th>
                <th className="p-3 text-left">Amount</th>
                <th className="p-3 text-left">Due Date</th>
                <th className="p-3 text-left">Type</th>
              </tr>
            </thead>
            <tbody>
              {reminders.map((r) => (
                <tr key={r.id} className="border-t">
                  <td className="p-3">{r.issuer}</td>
                  <td className="p-3">${r.amount_due}</td>
                  <td className="p-3">{r.due_date?.split("T")[0]}</td>
                  <td className="p-3">{r.reminder_type}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default RemindersPage