import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../services/supabaseClient.js'
import { BsArrowLeft, BsCalendar, BsDownload, BsGraphUp } from 'react-icons/bs'

function Reports() {
  const navigate = useNavigate()
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [dateFilter, setDateFilter] = useState('today')
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0])
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0])
  const [summary, setSummary] = useState({
    totalTransactions: 0,
    totalRevenue: 0,
    totalProfit: 0,
    cashTransactions: 0,
    transferTransactions: 0
  })

  useEffect(() => {
    fetchTransactions()
  }, [dateFilter, startDate, endDate])

  const getDateRange = () => {
    const today = new Date()
    let start = new Date(today)
    let end = new Date(today)

    switch (dateFilter) {
      case 'today':
        break
      case 'yesterday':
        start.setDate(start.getDate() - 1)
        end.setDate(end.getDate() - 1)
        break
      case 'this_week':
        start.setDate(start.getDate() - start.getDay())
        break
      case 'this_month':
        start.setDate(1)
        break
      case 'custom':
        start = new Date(startDate)
        end = new Date(endDate)
        end.setHours(23, 59, 59, 999)
        break
      default:
        break
    }

    return {
      start: start.toISOString().split('T')[0],
      end: end.toISOString().split('T')[0]
    }
  }

  const fetchTransactions = async () => {
    try {
      const { start, end } = getDateRange()

      let query = supabase
        .from('transactions')
        .select(`
          *,
          transaction_details (
            product_name,
            quantity,
            unit_price,
            subtotal
          )
        `)
        .gte('transaction_date', start)
        .lte('transaction_date', end + 'T23:59:59')
        .order('transaction_date', { ascending: false })

      const { data, error } = await query

      if (error) throw error

      setTransactions(data || [])
      calculateSummary(data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const calculateSummary = (data) => {
    const totalTransactions = data.length
    const totalRevenue = data.reduce((sum, t) => sum + parseFloat(t.total_amount), 0)
    
    const cashTransactions = data.filter(t => t.payment_method === 'cash').length
    const transferTransactions = data.filter(t => ['transfer', 'debit', 'credit'].includes(t.payment_method)).length

    setSummary({
      totalTransactions,
      totalRevenue,
      totalProfit: totalRevenue * 0.2,
      cashTransactions,
      transferTransactions
    })
  }

  const exportToCSV = () => {
    const headers = ['Tanggal', 'No Transaksi', 'Total', 'Metode Bayar', 'Kasir', 'Customer']
    const rows = transactions.map(t => [
      new Date(t.transaction_date).toLocaleString('id-ID'),
      t.transaction_number,
      t.total_amount,
      t.payment_method,
      t.cashier_id || '-',
      t.customer_name || '-'
    ])

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `laporan_penjualan_${getDateRange().start}_to_${getDateRange().end}.csv`
    a.click()
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  const filterButtons = [
    { id: 'today', label: 'Hari Ini' },
    { id: 'yesterday', label: 'Kemarin' },
    { id: 'this_week', label: 'Minggu Ini' },
    { id: 'this_month', label: 'Bulan Ini' },
    { id: 'custom', label: 'Custom' }
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/')}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <BsArrowLeft className="text-gray-600" />
              </button>
              <h1 className="text-xl font-bold text-gray-900">Laporan Penjualan</h1>
            </div>
            <button
              onClick={exportToCSV}
              className="btn-success flex items-center space-x-2"
            >
              <BsDownload className="text-lg" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        {/* Date Filter */}
        <div className="card p-6 mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-4">Periode Laporan</label>
          <div className="flex flex-wrap gap-2 mb-4">
            {filterButtons.map((btn) => (
              <button
                key={btn.id}
                onClick={() => setDateFilter(btn.id)}
                className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
                  dateFilter === btn.id
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
          
          {dateFilter === 'custom' && (
            <div className="flex gap-4">
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">Tanggal Mulai</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="input-field"
                />
              </div>
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">Tanggal Akhir</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>
          )}
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <div className="card p-6 bg-gradient-to-br from-primary-500 to-primary-600 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-primary-100 text-sm font-medium">Total Transaksi</p>
                <p className="text-3xl font-bold mt-1">{summary.totalTransactions}</p>
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                <BsCalendar className="text-xl" />
              </div>
            </div>
          </div>

          <div className="card p-6 bg-gradient-to-br from-green-500 to-green-600 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-100 text-sm font-medium">Total Pendapatan</p>
                <p className="text-2xl font-bold mt-1">Rp {summary.totalRevenue.toLocaleString('id-ID')}</p>
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                <BsGraphUp className="text-xl" />
              </div>
            </div>
          </div>

          <div className="card p-6 bg-gradient-to-br from-cyan-500 to-cyan-600 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-cyan-100 text-sm font-medium">Estimasi Keuntungan</p>
                <p className="text-2xl font-bold mt-1">Rp {summary.totalProfit.toLocaleString('id-ID')}</p>
                <p className="text-xs text-cyan-100 mt-1">(~20% dari pendapatan)</p>
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                <BsGraphUp className="text-xl" />
              </div>
            </div>
          </div>

          <div className="card p-6 bg-gradient-to-br from-yellow-500 to-yellow-600 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-yellow-100 text-sm font-medium">Metode Pembayaran</p>
                <div className="mt-2 space-y-1">
                  <p className="text-sm">Tunai: {summary.cashTransactions}</p>
                  <p className="text-sm">Transfer: {summary.transferTransactions}</p>
                </div>
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                <BsCalendar className="text-xl" />
              </div>
            </div>
          </div>
        </div>

        {/* Transactions Table */}
        <div className="card overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-bold text-gray-900 flex items-center">
              <BsCalendar className="mr-2 text-primary-600" />
              Detail Transaksi ({getDateRange().start} - {getDateRange().end})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">No</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Tanggal & Waktu</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">No. Transaksi</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Customer</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Metode Bayar</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Total</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {transactions.map((transaction, index) => (
                  <tr key={transaction.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{index + 1}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(transaction.transaction_date).toLocaleString('id-ID')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        {transaction.transaction_number}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {transaction.customer_name || 'Umum'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                        transaction.payment_method === 'cash'
                          ? 'bg-green-100 text-green-800'
                          : transaction.payment_method === 'transfer'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {transaction.payment_method}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                      Rp {parseFloat(transaction.total_amount).toLocaleString('id-ID')}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 max-w-xs">
                      <div className="space-y-1">
                        {transaction.transaction_details?.slice(0, 2).map((detail, i) => (
                          <div key={i} className="truncate">
                            {detail.product_name} ({detail.quantity})
                          </div>
                        ))}
                        {transaction.transaction_details?.length > 2 && (
                          <div className="text-gray-400">
                            +{transaction.transaction_details.length - 2} item lainnya
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {transactions.length === 0 && (
                  <tr>
                    <td colSpan="7" className="px-6 py-12 text-center text-gray-500">
                      Tidak ada transaksi pada periode ini
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  )
}

export default Reports
