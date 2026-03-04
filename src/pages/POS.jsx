import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../services/supabaseClient.js'
import { BsSearch, BsTrash, BsPlus, BsArrowLeft, BsCart3, BsX, BsDash, BsPrinter } from 'react-icons/bs'
import { useReactToPrint } from 'react-to-print'

function POS() {
  const navigate = useNavigate()
  const [products, setProducts] = useState([])
  const [cart, setCart] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [showReceiptModal, setShowReceiptModal] = useState(false)
  const [lastTransaction, setLastTransaction] = useState(null)
  const [storeSettings, setStoreSettings] = useState({
    store_name: 'Kasir Sembako',
    store_address: 'Jl. Contoh No. 123',
    store_phone: '0812-3456-7890',
    receipt_footer: 'Terima kasih atas kunjungan Anda!'
  })
  const [paymentData, setPaymentData] = useState({
    method: 'cash',
    amount: '',
    customerName: '',
    notes: ''
  })
  const [processing, setProcessing] = useState(false)
  const componentRef = useRef()

  useEffect(() => {
    fetchProducts()
    fetchStoreSettings()
  }, [])

  const fetchProducts = async () => {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('name')

      if (error) throw error
      setProducts(data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const fetchStoreSettings = async () => {
    try {
      // Try to get from database first
      const { data: dbData, error } = await supabase
        .from('settings')
        .select('*')
        .limit(1)
        .maybeSingle()

      if (dbData) {
        setStoreSettings({
          store_name: dbData.store_name || 'Kasir Sembako',
          store_address: dbData.store_address || '',
          store_phone: dbData.store_phone || '',
          receipt_footer: dbData.receipt_footer || 'Terima kasih atas kunjungan Anda!'
        })
        return
      }

      // Fallback to localStorage
      const saved = localStorage.getItem('storeSettings')
      if (saved) {
        const parsed = JSON.parse(saved)
        setStoreSettings({
          store_name: parsed.store_name || 'Kasir Sembako',
          store_address: parsed.store_address || '',
          store_phone: parsed.store_phone || '',
          receipt_footer: parsed.receipt_footer || 'Terima kasih atas kunjungan Anda!'
        })
      }
    } catch (err) {
      console.error('Error fetching store settings:', err)
      // Fallback to defaults
    }
  }

  const handleSearch = (e) => {
    const value = e.target.value
    setSearchTerm(value)

    if (value.length > 0) {
      const product = products.find(p => p.barcode === value)
      if (product) {
        addToCart(product)
        setSearchTerm('')
      }
    }
  }

  const addToCart = (product) => {
    if (product.stock <= 0) {
      alert('Stok tidak mencukupi!')
      return
    }

    const existingItem = cart.find(item => item.id === product.id)

    if (existingItem) {
      if (existingItem.quantity >= product.stock) {
        alert('Stok tidak mencukupi!')
        return
      }
      setCart(cart.map(item =>
        item.id === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ))
    } else {
      setCart([...cart, {
        ...product,
        quantity: 1,
        price: product.sell_price
      }])
    }
  }

  const updateQuantity = (productId, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(productId)
      return
    }

    const product = products.find(p => p.id === productId)
    if (newQuantity > product.stock) {
      alert('Stok tidak mencukupi!')
      return
    }

    setCart(cart.map(item =>
      item.id === productId
        ? { ...item, quantity: newQuantity }
        : item
    ))
  }

  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.id !== productId))
  }

  const clearCart = () => {
    setCart([])
    setPaymentData({
      method: 'cash',
      amount: '',
      customerName: '',
      notes: ''
    })
  }

  const calculateTotal = () => {
    return cart.reduce((sum, item) => {
      if (item.wholesale_price && item.quantity >= item.wholesale_min) {
        return sum + (item.wholesale_price * item.quantity)
      }
      return sum + (item.sell_price * item.quantity)
    }, 0)
  }

  const handleCheckout = () => {
    if (cart.length === 0) {
      alert('Keranjang masih kosong!')
      return
    }
    setShowPaymentModal(true)
  }

  const processTransaction = async () => {
    if (!paymentData.amount || parseFloat(paymentData.amount) < calculateTotal()) {
      alert('Uang pembayaran tidak mencukupi!')
      return
    }

    setProcessing(true)
    setError('')

    try {
      const total = calculateTotal()
      const change = parseFloat(paymentData.amount) - total

      const transactionData = {
        total_amount: total,
        payment_method: paymentData.method,
        payment_amount: parseFloat(paymentData.amount),
        change_amount: change,
        customer_name: paymentData.customerName || null,
        notes: paymentData.notes || null
      }

      const { data: transaction, error: txError } = await supabase
        .from('transactions')
        .insert([transactionData])
        .select()
        .single()

      if (txError) throw txError

      const details = cart.map(item => ({
        transaction_id: transaction.id,
        product_id: item.id,
        product_name: item.name,
        quantity: item.quantity,
        unit: item.unit || 'pcs',
        unit_price: item.wholesale_price && item.quantity >= item.wholesale_min
          ? item.wholesale_price
          : item.sell_price,
        subtotal: item.wholesale_price && item.quantity >= item.wholesale_min
          ? item.wholesale_price * item.quantity
          : item.sell_price * item.quantity
      }))

      const { error: detailsError } = await supabase
        .from('transaction_details')
        .insert(details)

      if (detailsError) throw detailsError

      // Store transaction data for receipt
      setLastTransaction({
        ...transaction,
        details: cart,
        paymentMethod: paymentData.method,
        paymentAmount: parseFloat(paymentData.amount),
        change: change
      })

      setShowPaymentModal(false)
      setShowReceiptModal(true)
      
      // Don't clear cart yet, wait until after printing
      fetchProducts()

    } catch (err) {
      setError(err.message)
    } finally {
      setProcessing(false)
    }
  }

  const handlePrint = useReactToPrint({
    content: () => componentRef.current,
    documentTitle: `Struk-${lastTransaction?.transaction_number || 'POS'}`,
    onAfterPrint: () => {
      setShowReceiptModal(false)
      clearCart()
      setLastTransaction(null)
    }
  })

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.barcode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.category?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const total = calculateTotal()
  const change = paymentData.amount ? parseFloat(paymentData.amount) - total : 0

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
        <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/')}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <BsArrowLeft className="text-gray-600" />
              </button>
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-green-600 rounded-xl flex items-center justify-center shadow-lg shadow-green-600/30">
                  <BsCart3 className="text-white text-xl" />
                </div>
                <h1 className="text-xl font-bold text-gray-900">Point of Sale</h1>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Products Section */}
          <div className="lg:col-span-2 space-y-4">
            {/* Search Bar */}
            <div className="card p-4">
              <div className="relative">
                <BsSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-lg" />
                <input
                  type="text"
                  placeholder="Scan barcode atau cari produk..."
                  value={searchTerm}
                  onChange={handleSearch}
                  autoFocus
                  className="input-field pl-12"
                />
              </div>
            </div>

            {/* Products Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {filteredProducts.map(product => (
                <button
                  key={product.id}
                  onClick={() => product.stock > 0 && addToCart(product)}
                  disabled={product.stock <= 0}
                  className={`card p-4 text-left transition-all duration-200 hover:shadow-lg hover:-translate-y-1 ${
                    product.stock <= 0 ? 'opacity-50 cursor-not-allowed bg-gray-100' : 'hover:border-green-500'
                  }`}
                >
                  <h3 className="font-semibold text-gray-900 truncate mb-1" title={product.name}>
                    {product.name}
                  </h3>
                  <p className="text-green-600 font-bold mb-1">
                    Rp {product.sell_price.toLocaleString('id-ID')}
                  </p>
                  {product.wholesale_price && (
                    <p className="text-xs text-gray-500 mb-2">
                      Grosir: Rp {product.wholesale_price.toLocaleString('id-ID')} (min. {product.wholesale_min})
                    </p>
                  )}
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                    product.stock <= product.min_stock
                      ? 'bg-red-100 text-red-800'
                      : 'bg-green-100 text-green-800'
                  }`}>
                    Stok: {product.stock}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Cart Section */}
          <div className="lg:col-span-1">
            <div className="card sticky top-24">
              <div className="p-4 border-b border-gray-200 flex justify-between items-center">
                <h2 className="font-bold text-gray-900 flex items-center">
                  <BsCart3 className="mr-2" />
                  Keranjang
                </h2>
                {cart.length > 0 && (
                  <button
                    onClick={clearCart}
                    className="text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center"
                  >
                    <BsTrash className="mr-1" />
                    Clear
                  </button>
                )}
              </div>

              <div className="p-4 max-h-96 overflow-y-auto">
                {cart.length === 0 ? (
                  <div className="text-center py-12">
                    <BsCart3 className="mx-auto text-gray-300 text-4xl mb-3" />
                    <p className="text-gray-500">Keranjang kosong</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {cart.map(item => (
                      <div key={item.id} className="flex items-start justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900 text-sm truncate">{item.name}</p>
                          {item.wholesale_price && item.quantity >= item.wholesale_min && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800 mt-1">
                              Grosir
                            </span>
                          )}
                        </div>
                        <div className="flex items-center space-x-2 ml-2">
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            className="w-7 h-7 flex items-center justify-center bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                          >
                            <BsDash className="text-sm" />
                          </button>
                          <input
                            type="number"
                            value={item.quantity}
                            onChange={(e) => updateQuantity(item.id, parseInt(e.target.value) || 0)}
                            className="w-12 text-center text-sm border border-gray-300 rounded-lg py-1"
                          />
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            className="w-7 h-7 flex items-center justify-center bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                          >
                            <BsPlus className="text-sm" />
                          </button>
                        </div>
                        <div className="ml-3 text-right">
                          <p className="font-semibold text-gray-900 text-sm">
                            Rp {(
                              item.wholesale_price && item.quantity >= item.wholesale_min
                                ? item.wholesale_price * item.quantity
                                : item.sell_price * item.quantity
                            ).toLocaleString('id-ID')}
                          </p>
                          <button
                            onClick={() => removeFromCart(item.id)}
                            className="text-red-500 hover:text-red-700 mt-1"
                          >
                            <BsTrash className="text-sm" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-gray-200 bg-gray-50">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-gray-600 font-medium">Total:</span>
                  <span className="text-2xl font-bold text-green-600">
                    Rp {total.toLocaleString('id-ID')}
                  </span>
                </div>
                <button
                  onClick={handleCheckout}
                  disabled={cart.length === 0}
                  className="w-full btn-success py-3 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Checkout
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:p-0">
            <div className="fixed inset-0 bg-gray-900 bg-opacity-50 transition-opacity" onClick={() => setShowPaymentModal(false)}></div>
            
            <div className="relative bg-white rounded-2xl text-left overflow-hidden shadow-xl transform transition-all sm:max-w-lg sm:w-full mx-4">
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h3 className="text-xl font-bold text-gray-900">Pembayaran</h3>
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

                <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-sm text-gray-600 mb-1">Total Pembayaran</p>
                  <p className="text-3xl font-bold text-green-600">Rp {total.toLocaleString('id-ID')}</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Nama Pelanggan (Opsional)</label>
                    <input
                      type="text"
                      value={paymentData.customerName}
                      onChange={(e) => setPaymentData({ ...paymentData, customerName: e.target.value })}
                      placeholder="Masukkan nama pelanggan"
                      className="input-field"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Metode Pembayaran</label>
                    <select
                      value={paymentData.method}
                      onChange={(e) => setPaymentData({ ...paymentData, method: e.target.value })}
                      className="input-field"
                    >
                      <option value="cash">Tunai</option>
                      <option value="transfer">Transfer</option>
                      <option value="debit">Debit</option>
                      <option value="credit">Kredit</option>
                      <option value="debt">Hutang</option>
                    </select>
                  </div>

                  {paymentData.method === 'debt' ? (
                    <div className="p-4 bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-lg">
                      Pembayaran dengan hutang akan dialihkan ke form pencatatan hutang.
                    </div>
                  ) : (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Uang Diterima</label>
                      <input
                        type="number"
                        value={paymentData.amount}
                        onChange={(e) => setPaymentData({ ...paymentData, amount: e.target.value })}
                        placeholder="Masukkan jumlah uang"
                        autoFocus
                        className="input-field"
                      />
                      {paymentData.amount && (
                        <p className={`mt-2 text-sm font-medium ${change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          Kembalian: Rp {change.toLocaleString('id-ID')}
                        </p>
                      )}
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Catatan</label>
                    <textarea
                      rows={2}
                      value={paymentData.notes}
                      onChange={(e) => setPaymentData({ ...paymentData, notes: e.target.value })}
                      placeholder="Catatan tambahan (opsional)"
                      className="input-field"
                    />
                  </div>
                </div>

                <div className="flex justify-end space-x-3 mt-6 pt-6 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => setShowPaymentModal(false)}
                    className="btn-secondary"
                  >
                    Batal
                  </button>
                  <button
                    onClick={processTransaction}
                    disabled={processing || (paymentData.method !== 'debt' && (!paymentData.amount || change < 0))}
                    className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {processing ? 'Memproses...' : 'Proses Transaksi'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {showReceiptModal && lastTransaction && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:p-0">
            <div className="fixed inset-0 bg-gray-900 bg-opacity-50 transition-opacity"></div>
            
            <div className="relative bg-white rounded-2xl text-left overflow-hidden shadow-xl transform transition-all sm:max-w-lg sm:w-full mx-4">
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h3 className="text-xl font-bold text-gray-900">Transaksi Berhasil!</h3>
                <button
                  onClick={() => {
                    setShowReceiptModal(false)
                    clearCart()
                    setLastTransaction(null)
                  }}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <BsX className="text-gray-500" />
                </button>
              </div>
              
              <div className="p-6">
                {/* Receipt Preview */}
                <div className="mb-6">
                  <div
                    ref={componentRef}
                    className="bg-white p-4 font-mono text-sm border border-gray-200"
                    style={{ maxWidth: '300px', margin: '0 auto' }}
                  >
                    <div className="text-center mb-4">
                      <h4 className="font-bold text-lg">{storeSettings.store_name.toUpperCase()}</h4>
                      {storeSettings.store_address && (
                        <p className="text-xs text-gray-600">{storeSettings.store_address}</p>
                      )}
                      {storeSettings.store_phone && (
                        <p className="text-xs text-gray-600">Telp: {storeSettings.store_phone}</p>
                      )}
                    </div>

                    <div className="border-t border-dashed border-gray-300 my-2"></div>

                    <div className="flex justify-between text-xs text-gray-600 mb-2">
                      <span>{new Date(lastTransaction.transaction_date).toLocaleString('id-ID')}</span>
                    </div>
                    <div className="text-xs text-gray-600 mb-2">
                      No: {lastTransaction.transaction_number}
                    </div>

                    <div className="border-t border-dashed border-gray-300 my-2"></div>

                    <div className="space-y-2">
                      {lastTransaction.details.map((item, index) => (
                        <div key={index} className="flex justify-between text-xs">
                          <div className="flex-1">
                            <div className="font-medium">{item.name}</div>
                            <div className="text-gray-500">
                              {item.quantity} {item.unit || 'pcs'} x Rp {item.sell_price.toLocaleString('id-ID')}
                            </div>
                          </div>
                          <div className="font-medium">
                            Rp {(item.sell_price * item.quantity).toLocaleString('id-ID')}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="border-t border-dashed border-gray-300 my-2"></div>

                    <div className="space-y-1">
                      <div className="flex justify-between font-bold">
                        <span>Total</span>
                        <span>Rp {parseFloat(lastTransaction.total_amount).toLocaleString('id-ID')}</span>
                      </div>
                      <div className="flex justify-between text-gray-600">
                        <span>Bayar</span>
                        <span>Rp {lastTransaction.paymentAmount.toLocaleString('id-ID')}</span>
                      </div>
                      <div className="flex justify-between text-green-600">
                        <span>Kembalian</span>
                        <span>Rp {lastTransaction.change.toLocaleString('id-ID')}</span>
                      </div>
                    </div>

                    <div className="border-t border-dashed border-gray-300 my-2"></div>
                    
                    <div className="text-center text-xs text-gray-600 mt-4 whitespace-pre-line">
                      {storeSettings.receipt_footer || 'Terima kasih atas kunjungan Anda!'}
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setShowReceiptModal(false)
                      clearCart()
                      setLastTransaction(null)
                    }}
                    className="flex-1 btn-secondary py-3"
                  >
                    Tutup
                  </button>
                  <button
                    onClick={handlePrint}
                    className="flex-1 btn-primary py-3 flex items-center justify-center space-x-2"
                  >
                    <BsPrinter className="text-lg" />
                    <span>Cetak Struk</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hidden print component */}
      <div style={{ display: 'none' }}>
        <div ref={componentRef}>
          {/* This will be populated when printing */}
        </div>
      </div>
    </div>
  )
}

export default POS
