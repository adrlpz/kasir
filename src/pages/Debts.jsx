import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../services/supabaseClient.js'
import { BsPlus, BsEye, BsCash, BsArrowLeft, BsSearch, BsX } from 'react-icons/bs'

function Debts() {
  const navigate = useNavigate()
  const [debts, setDebts] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [selectedDebt, setSelectedDebt] = useState(null)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [formData, setFormData] = useState({
    customer_name: '',
    customer_phone: '',
    amount: '',
    due_date: '',
    notes: ''
  })
  const [paymentData, setPaymentData] = useState({
    amount: '',
    notes: ''
  })

  useEffect(() => {
    fetchDebts()
  }, [])

  const fetchDebts = async () => {
    try {
      const { data, error } = await supabase
        .from('debts')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setDebts(data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleOpenModal = () => {
    setFormData({
      customer_name: '',
      customer_phone: '',
      amount: '',
      due_date: '',
      notes: ''
    })
    setShowModal(true)
  }

  const handleCloseModal = () => {
    setShowModal(false)
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    try {
      const debtData = {
        ...formData,
        amount: parseFloat(formData.amount),
        paid_amount: 0,
        status: 'unpaid'
      }

      const { error } = await supabase
        .from('debts')
        .insert([debtData])

      if (error) throw error

      handleCloseModal()
      fetchDebts()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleOpenPayment = (debt) => {
    setSelectedDebt(debt)
    setPaymentData({
      amount: '',
      notes: ''
    })
    setShowPaymentModal(true)
  }

  const handlePayment = async (e) => {
    e.preventDefault()
    setError('')

    try {
      const paymentAmount = parseFloat(paymentData.amount)
      const newPaidAmount = (selectedDebt.paid_amount || 0) + paymentAmount
      const remainingAmount = selectedDebt.amount - newPaidAmount
      const newStatus = remainingAmount <= 0 ? 'paid' : 'partial'

      const { error: updateError } = await supabase
        .from('debts')
        .update({
          paid_amount: newPaidAmount,
          status: newStatus
        })
        .eq('id', selectedDebt.id)

      if (updateError) throw updateError

      const { error: paymentError } = await supabase
        .from('debt_payments')
        .insert([{
          debt_id: selectedDebt.id,
          amount: paymentAmount,
          notes: paymentData.notes
        }])

      if (paymentError) throw paymentError

      setShowPaymentModal(false)
      fetchDebts()
    } catch (err) {
      setError(err.message)
    }
  }

  const filteredDebts = debts.filter(debt => {
    const matchesSearch = debt.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         debt.customer_phone?.includes(searchTerm)
    const matchesFilter = filterStatus === 'all' || debt.status === filterStatus
    return matchesSearch && matchesFilter
  })

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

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
              <h1 className="text-xl font-bold text-gray-900">Manajemen Hutang</h1>
            </div>
            <button
              onClick={handleOpenModal}
              className="btn-primary flex items-center space-x-2"
            >
              <BsPlus className="text-lg" />
              <span>Tambah Hutang</span>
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

        {/* Filters */}
        <div className="card p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="relative">
              <BsSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-lg" />
              <input
                type="text"
                placeholder="Cari berdasarkan nama atau telepon..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input-field pl-12"
              />
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="input-field"
            >
              <option value="all">Semua Status</option>
              <option value="unpaid">Belum Lunas</option>
              <option value="partial">Dibayar Sebagian</option>
              <option value="paid">Lunas</option>
            </select>
          </div>
        </div>

        {/* Debts Table */}
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">No</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Nama Pelanggan</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Telepon</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Hutang</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Terbayar</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Sisa</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Jatuh Tempo</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredDebts.map((debt, index) => (
                  <tr key={debt.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{index + 1}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{debt.customer_name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{debt.customer_phone || '-'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">Rp {parseFloat(debt.amount).toLocaleString('id-ID')}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">Rp {parseFloat(debt.paid_amount || 0).toLocaleString('id-ID')}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-red-600">Rp {(debt.amount - (debt.paid_amount || 0)).toLocaleString('id-ID')}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{debt.due_date ? new Date(debt.due_date).toLocaleDateString('id-ID') : '-'}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {debt.status === 'paid' && (
                        <span className="badge badge-success">Lunas</span>
                      )}
                      {debt.status === 'unpaid' && (
                        <span className="badge badge-danger">Belum Lunas</span>
                      )}
                      {debt.status === 'partial' && (
                        <span className="badge badge-warning">Sebagian</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {debt.status !== 'paid' && (
                        <button
                          onClick={() => handleOpenPayment(debt)}
                          className="inline-flex items-center px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition-colors"
                        >
                          <BsCash className="mr-1.5" />
                          Bayar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredDebts.length === 0 && (
                  <tr>
                    <td colSpan="9" className="px-6 py-12 text-center text-gray-500">
                      Tidak ada data hutang
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Add Debt Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:p-0">
            <div className="fixed inset-0 bg-gray-900 bg-opacity-50 transition-opacity" onClick={handleCloseModal}></div>
            
            <div className="relative bg-white rounded-2xl text-left overflow-hidden shadow-xl transform transition-all sm:max-w-lg sm:w-full mx-4">
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h3 className="text-xl font-bold text-gray-900">Tambah Hutang Baru</h3>
                <button
                  onClick={handleCloseModal}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <BsX className="text-gray-500" />
                </button>
              </div>
              
              <form onSubmit={handleSubmit} className="p-6">
                {error && (
                  <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
                    {error}
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Nama Pelanggan *</label>
                    <input
                      type="text"
                      value={formData.customer_name}
                      onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                      required
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Telepon</label>
                    <input
                      type="text"
                      value={formData.customer_phone}
                      onChange={(e) => setFormData({ ...formData, customer_phone: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Jumlah Hutang *</label>
                    <input
                      type="number"
                      value={formData.amount}
                      onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                      required
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Jatuh Tempo</label>
                    <input
                      type="date"
                      value={formData.due_date}
                      onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Catatan</label>
                    <textarea
                      rows={2}
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      className="input-field"
                    />
                  </div>
                </div>

                <div className="flex justify-end space-x-3 mt-6 pt-6 border-t border-gray-200">
                  <button type="button" onClick={handleCloseModal} className="btn-secondary">
                    Batal
                  </button>
                  <button type="submit" className="btn-primary">
                    Simpan
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:p-0">
            <div className="fixed inset-0 bg-gray-900 bg-opacity-50 transition-opacity" onClick={() => setShowPaymentModal(false)}></div>
            
            <div className="relative bg-white rounded-2xl text-left overflow-hidden shadow-xl transform transition-all sm:max-w-lg sm:w-full mx-4">
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h3 className="text-xl font-bold text-gray-900">Bayar Hutang</h3>
                <button
                  onClick={() => setShowPaymentModal(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <BsX className="text-gray-500" />
                </button>
              </div>
              
              <div className="p-6">
                {error && (
                  <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
                    {error}
                  </div>
                )}

                {selectedDebt && (
                  <>
                    <div className="mb-6 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Nama:</span>
                        <span className="font-medium">{selectedDebt.customer_name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total Hutang:</span>
                        <span className="font-medium">Rp {parseFloat(selectedDebt.amount).toLocaleString('id-ID')}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Terbayar:</span>
                        <span className="font-medium text-green-600">Rp {parseFloat(selectedDebt.paid_amount || 0).toLocaleString('id-ID')}</span>
                      </div>
                      <div className="pt-3 border-t border-gray-200">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Sisa:</span>
                          <span className="font-bold text-red-600 text-lg">
                            Rp {(selectedDebt.amount - (selectedDebt.paid_amount || 0)).toLocaleString('id-ID')}
                          </span>
                        </div>
                      </div>
                    </div>

                    <form onSubmit={handlePayment}>
                      <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Jumlah Pembayaran *</label>
                        <input
                          type="number"
                          value={paymentData.amount}
                          onChange={(e) => setPaymentData({ ...paymentData, amount: e.target.value })}
                          max={selectedDebt.amount - (selectedDebt.paid_amount || 0)}
                          required
                          className="input-field"
                        />
                      </div>
                      <div className="mb-6">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Catatan</label>
                        <textarea
                          rows={2}
                          value={paymentData.notes}
                          onChange={(e) => setPaymentData({ ...paymentData, notes: e.target.value })}
                          className="input-field"
                        />
                      </div>

                      <div className="flex justify-end space-x-3">
                        <button type="button" onClick={() => setShowPaymentModal(false)} className="btn-secondary">
                          Batal
                        </button>
                        <button type="submit" className="btn-success">
                          Proses Pembayaran
                        </button>
                      </div>
                    </form>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Debts
