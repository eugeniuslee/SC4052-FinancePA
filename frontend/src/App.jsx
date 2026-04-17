import { BrowserRouter, Routes, Route } from "react-router-dom"
import Navbar from "./components/Navbar"
import DashboardPage from "./pages/DashboardPage"
import TransactionsPage from "./pages/TransactionsPage"
import SmsPage from "./pages/SmsPage"
import RemindersPage from "./pages/RemindersPage"

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-100 p-6">
        <Navbar />
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/sms" element={<SmsPage />} />
          <Route path="/reminders" element={<RemindersPage />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}

export default App