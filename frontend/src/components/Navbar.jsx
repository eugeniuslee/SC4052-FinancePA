import { Link } from "react-router-dom"

function Navbar() {
  return (
    <nav className="bg-white shadow mb-6 rounded p-4 flex gap-4">
      <Link to="/" className="text-blue-600 font-medium hover:underline">
        Dashboard
      </Link>
      <Link to="/transactions" className="text-blue-600 font-medium hover:underline">
        Transactions
      </Link>
      <Link to="/sms" className="text-blue-600 font-medium hover:underline">
        SMS Upload
      </Link>
      <Link to="/reminders" className="text-blue-600 font-medium hover:underline">
        Reminders
      </Link>
    </nav>
  )
}

export default Navbar