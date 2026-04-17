import { useEffect, useState } from "react"
import {
  uploadSMS,
  filterSMS,
  extractSMS,
  categorizeSMS,
  getAllSMS,
  deleteSMS,
  extractSMSFromImage,
  createReminder,
} from "../api"

function SmsPage() {
  const [sender, setSender] = useState("")
  const [text, setText] = useState("")
  const [status, setStatus] = useState("")
  const [smsList, setSmsList] = useState([])
  const [processingLog, setProcessingLog] = useState([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [selectedImage, setSelectedImage] = useState(null)
  const [isScanningImage, setIsScanningImage] = useState(false)

  const loadSMS = async () => {
    try {
      const data = await getAllSMS()
      setSmsList(data)
    } catch (err) {
      console.error("Failed to load SMS:", err)
    }
  }

  useEffect(() => {
    loadSMS()
  }, [])

  const splitSMSMessages = (input) => {
    const trimmed = input.trim()
    if (!trimmed) return []

    if (trimmed.includes("Fr DBS:")) {
      return trimmed
        .split(/(?=Fr DBS:)/g)
        .map((msg) => msg.trim())
        .filter((msg) => msg.length > 0)
    }

    return [trimmed]
  }

  const detectSender = (msg) => {
    const trimmed = (msg || "").trim()
    if (!trimmed) return "Unknown"
    return sender.trim() || "Unknown"
  }

  const handleSubmit = async () => {
    try {
      const messages = splitSMSMessages(text)

      if (messages.length === 0) {
        setStatus("No SMS found.")
        return
      }

      setIsSubmitting(true)
      setProcessingLog([])
      setStatus(`Processing ${messages.length} SMS...`)

      const logs = []

      for (const msg of messages) {
        const finalSender = sender.trim() || detectSender(msg)

        const res = await uploadSMS({
          sender: finalSender,
          message_text: msg,
        })

        const smsId = res.id

        const logItem = {
          smsId,
          sender: finalSender,
          preview: msg.length > 90 ? `${msg.slice(0, 90)}...` : msg,
          isRelevant: false,
          messageType: "-",
          actionTaken: "Stored only",
        }

        const filterResult = await filterSMS(smsId)

        logItem.isRelevant = !!filterResult?.is_relevant
        logItem.messageType = filterResult?.message_type || "-"

        if (!filterResult?.is_relevant) {
          logItem.actionTaken = "Ignored as non-finance / others"
        } else if (filterResult?.message_type === "bills") {
          await createReminder(smsId)
          logItem.actionTaken = "Reminder created"
        } else if (
          filterResult.message_type === "card_payment" ||
          filterResult.message_type === "bank_transfer"
        ) {
          await extractSMS(smsId)
          await categorizeSMS(smsId)
          logItem.actionTaken = "Transaction extracted + categorized"
        }

        logs.push(logItem)
      }

      setProcessingLog(logs)
      setStatus(`Done: ${messages.length} SMS processed.`)
      setSender("")
      setText("")
      await loadSMS()
    } catch (err) {
      console.error(err)
      setStatus("Processing failed.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (smsId) => {
    try {
      await deleteSMS(smsId)
      await loadSMS()
    } catch (err) {
      console.error("Delete failed:", err)
    }
  }

  const handleFileSelect = (e) => {
    const file = e.target.files[0]
    if (!file) return

    setSelectedImage(file)
    setStatus(`Selected image: ${file.name}`)
  }

  const handleScanImage = async () => {
    if (!selectedImage) {
      setStatus("Please choose an image first.")
      return
    }

    try {
      setIsScanningImage(true)
      setStatus("Scanning image with AI...")

      const data = await extractSMSFromImage(selectedImage)
      const extractedText = data.text || ""
      const extractedSender = (data.sender || "").trim()

      setText(extractedText)

      if (extractedSender) {
        setSender(extractedSender)
        setStatus(
          `Image text extracted. Sender inferred as ${extractedSender}. Review the text, then click Process SMS.`
        )
      } else {
        setStatus("Image text extracted. Review the text, then click Process SMS.")
      }
    } catch (err) {
      console.error(err)
      setStatus("Image extraction failed.")
    } finally {
      setIsScanningImage(false)
    }
  }

  const handleCancelImage = () => {
    setSelectedImage(null)
    setStatus("Selected image cleared.")
  }

  const formatBool = (value) => {
    return value ? "Yes" : "No"
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-blue-600 mb-6">SMS Upload</h1>

      <div className="bg-white rounded shadow p-5 mb-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-3">
          Upload SMS Screenshot
        </h2>

        <label className="block border-2 border-dashed border-gray-300 rounded-lg p-6 text-center cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition">
          <div className="space-y-2">
            <p className="text-4xl">📷</p>
            <p className="font-medium text-gray-800">Click to choose an image</p>
            <p className="text-sm text-gray-500">
              Upload a screenshot or photo of your SMS messages
            </p>
          </div>

          <input
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />
        </label>

        {selectedImage && (
          <div className="mt-4 border rounded p-3 bg-gray-50">
            <p className="text-sm text-gray-700">
              <span className="font-semibold">Selected file:</span> {selectedImage.name}
            </p>

            <div className="flex flex-col sm:flex-row gap-3 mt-3">
              <button
                onClick={handleScanImage}
                disabled={isScanningImage}
                className={`px-4 py-2 rounded text-white ${
                  isScanningImage
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-700"
                }`}
              >
                {isScanningImage ? "Scanning..." : "Scan Image with AI"}
              </button>

              <button
                onClick={handleCancelImage}
                disabled={isScanningImage}
                className={`px-4 py-2 rounded border ${
                  isScanningImage
                    ? "border-gray-300 text-gray-400 cursor-not-allowed"
                    : "border-gray-400 text-gray-700 hover:bg-gray-100"
                }`}
              >
                Cancel File
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded shadow p-5 mb-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-3">
          Paste or Review SMS Text
        </h2>

        <input
          type="text"
          value={sender}
          onChange={(e) => setSender(e.target.value)}
          placeholder="Sender or bank name"
          className="w-full p-3 border rounded mb-4"
        />

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste one or more SMS messages here..."
          className="w-full p-3 border rounded mb-4"
          rows={6}
        />

        <button
          onClick={handleSubmit}
          disabled={isSubmitting}
          className={`px-4 py-2 rounded text-white ${
            isSubmitting ? "bg-gray-400 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700"
          }`}
        >
          {isSubmitting ? "Processing..." : "Process SMS"}
        </button>
      </div>

      {status && <p className="mb-4 font-medium">{status}</p>}

      {processingLog.length > 0 && (
        <div className="bg-white rounded shadow p-4 mb-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-3">
            Latest Processing Results
          </h2>
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-gray-100">
                <tr>
                  <th className="p-3 text-left">SMS ID</th>
                  <th className="p-3 text-left">Sender</th>
                  <th className="p-3 text-left">Preview</th>
                  <th className="p-3 text-left">Relevant</th>
                  <th className="p-3 text-left">Type</th>
                  <th className="p-3 text-left">Action</th>
                </tr>
              </thead>
              <tbody>
                {processingLog.map((item) => (
                  <tr key={item.smsId} className="border-t">
                    <td className="p-3">{item.smsId}</td>
                    <td className="p-3">{item.sender}</td>
                    <td className="p-3">{item.preview}</td>
                    <td className="p-3">{formatBool(item.isRelevant)}</td>
                    <td className="p-3">{item.messageType}</td>
                    <td className="p-3">{item.actionTaken}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="min-w-full">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-3 text-left">ID</th>
              <th className="p-3 text-left">Sender</th>
              <th className="p-3 text-left">Message</th>
              <th className="p-3 text-left">Type</th>
              <th className="p-3 text-left">Relevant</th>
              <th className="p-3 text-left">Processed</th>
              <th className="p-3 text-left">Action</th>
            </tr>
          </thead>
          <tbody>
            {smsList.map((sms) => (
              <tr key={sms.id} className="border-t align-top">
                <td className="p-3">{sms.id}</td>
                <td className="p-3">{sms.sender}</td>
                <td className="p-3">{sms.message_text}</td>
                <td className="p-3">{sms.message_type || "-"}</td>
                <td className="p-3">{formatBool(sms.is_relevant)}</td>
                <td className="p-3">{formatBool(sms.is_processed)}</td>
                <td className="p-3">
                  <button
                    onClick={() => handleDelete(sms.id)}
                    className="bg-red-500 text-white px-3 py-1 rounded"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default SmsPage