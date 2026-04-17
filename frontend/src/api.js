import axios from "axios"

const API = axios.create({
  baseURL: "http://127.0.0.1:8000",
})

export const getSummary = async () => {
  const { data } = await API.get("/summary")
  return data
}

export const getTransactions = async () => {
  const { data } = await API.get("/transactions")
  return data
}

export const updateTransactionCategory = async (transactionId, category) => {
  const { data } = await API.put(`/transactions/${transactionId}/category`, {
    category,
  })
  return data
}

export const createCategoryRule = async (merchantKeyword, category) => {
  const { data } = await API.post("/category-rules", {
    merchant_keyword: merchantKeyword,
    category,
  })
  return data
}

export const getCategoryRules = async () => {
  const { data } = await API.get("/category-rules")
  return data
}

export const uploadSMS = async (payload) => {
  const { data } = await API.post("/sms/upload", payload)
  return data
}

export const filterSMS = async (smsId) => {
  const { data } = await API.post(`/filter/${smsId}`)
  return data
}

export const extractSMS = async (smsId) => {
  const { data } = await API.post(`/extract/${smsId}`)
  return data
}

export const categorizeSMS = async (smsId) => {
  const { data } = await API.post(`/categorize/${smsId}`)
  return data
}

export const getReminders = async () => {
  const { data } = await API.get("/reminders")
  return data
}

export const createReminder = async (smsId) => {
  const { data } = await API.post(`/reminders/${smsId}`)
  return data
}

export const getAllSMS = async () => {
  const { data } = await API.get("/sms")
  return data
}

export const deleteSMS = async (smsId) => {
  const { data } = await API.delete(`/sms/${smsId}`)
  return data
}

export const extractSMSFromImage = async (file) => {
  const formData = new FormData()
  formData.append("file", file)

  const { data } = await API.post("/image-sms/extract-text", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  })

  return data
}