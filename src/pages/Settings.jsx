import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../services/supabaseClient.js'
import { BsArrowLeft, BsShop, BsGeoAlt, BsTelephone, BsEnvelope, BsReceipt, BsCurrencyDollar, BsPercent, BsSave } from 'react-icons/bs'

function Settings() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [settings, setSettings] = useState({
    id: null,
    store_name: 'Kasir Sembako',
    store_address: '',
    store_phone: '',
    store_email: '',
    tax_rate: 0,
    currency_symbol: 'Rp',
    receipt_footer: ''
  })

  useEffect(() => {
    fetchSettings()
  }, [])

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('settings')
        .select('*')
        .single()

      if (error && error.code !== 'PGRST116') throw error

      if (data) {
        setSettings({
          id: data.id,
          store_name: data.store_name || '',
          store_address: data.store_address || '',
          store_phone: data.store_phone || '',
          store_email: data.store_email || '',
          tax_rate: data.tax_rate || 0,
          currency_symbol: data.currency_symbol || 'Rp',
          receipt_footer: data.receipt_footer || ''
        })
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setSaving(true)

    try {
      const settingsData = {
        store_name: settings.store_name,
        store_address: settings.store_address,
        store_phone: settings.store_phone,
        store_email: settings.store_email,
        tax_rate: parseFloat(settings.tax_rate) || 0,
        currency_symbol: settings.currency_symbol,
        receipt_footer: settings.receipt_footer,
        updated_at: new Date().toISOString()
      }

      let error
      if (settings.id) {
        // Update existing
        const result = await supabase
          .from('settings')
          .update(settingsData)
          .eq('id', settings.id)

        error = result.error
      } else {
        // Insert new
        const result = await supabase
          .from('settings')
          .insert([settingsData])
          .select()
          .single()

        if (result.data) {
          setSettings({ ...settings, id: result.data.id })
        }
        error = result.error
      }

      if (error) throw error

      setSuccess('Pengaturan berhasil disimpan!')
      
      // Store in localStorage for quick access in POS
      localStorage.setItem('storeSettings', JSON.stringify(settingsData))
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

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
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/')}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <BsArrowLeft className="text-gray-600" />
              </button>
              <h1 className="text-xl font-bold text-gray-900">Pengaturan Toko</h1>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="card">
          <form onSubmit={handleSubmit} className="p-6">
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
                {error}
              </div>
            )}

            {success && (
              <div className="mb-6 p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg">
                {success}
              </div>
            )}

            {/* Store Info Section */}
            <div className="mb-8">
              <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                <BsShop className="mr-2 text-primary-600" />
                Informasi Toko
              </h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nama Toko *
                  </label>
                  <div className="relative">
                    <BsShop className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      value={settings.store_name}
                      onChange={(e) => setSettings({ ...settings, store_name: e.target.value })}
                      required
                      className="input-field pl-12"
                      placeholder="Contoh: Toko Sembako Jaya"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Alamat Toko
                  </label>
                  <div className="relative">
                    <BsGeoAlt className="absolute left-4 top-3 text-gray-400" />
                    <textarea
                      rows={3}
                      value={settings.store_address}
                      onChange={(e) => setSettings({ ...settings, store_address: e.target.value })}
                      className="input-field pl-12"
                      placeholder="Jl. Contoh No. 123, Kota, Provinsi"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nomor Telepon
                    </label>
                    <div className="relative">
                      <BsTelephone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        value={settings.store_phone}
                        onChange={(e) => setSettings({ ...settings, store_phone: e.target.value })}
                        className="input-field pl-12"
                        placeholder="0812-3456-7890"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email
                    </label>
                    <div className="relative">
                      <BsEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="email"
                        value={settings.store_email}
                        onChange={(e) => setSettings({ ...settings, store_email: e.target.value })}
                        className="input-field pl-12"
                        placeholder="email@contoh.com"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Receipt Settings Section */}
            <div className="mb-8">
              <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                <BsReceipt className="mr-2 text-primary-600" />
                Pengaturan Struk
              </h2>
              
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Simbol Mata Uang
                    </label>
                    <div className="relative">
                      <BsCurrencyDollar className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        value={settings.currency_symbol}
                        onChange={(e) => setSettings({ ...settings, currency_symbol: e.target.value })}
                        className="input-field pl-12"
                        placeholder="Rp"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Pajak (%)
                    </label>
                    <div className="relative">
                      <BsPercent className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="number"
                        step="0.01"
                        value={settings.tax_rate}
                        onChange={(e) => setSettings({ ...settings, tax_rate: e.target.value })}
                        className="input-field pl-12"
                        placeholder="0"
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-1">Kosongkan atau 0 jika tidak ada pajak</p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Footer Struk
                  </label>
                  <textarea
                    rows={3}
                    value={settings.receipt_footer}
                    onChange={(e) => setSettings({ ...settings, receipt_footer: e.target.value })}
                    className="input-field"
                    placeholder="Terima kasih atas kunjungan Anda!"
                  />
                  <p className="text-xs text-gray-500 mt-1">Teks yang akan ditampilkan di bagian bawah struk</p>
                </div>
              </div>
            </div>

            {/* Preview Section */}
            <div className="mb-8">
              <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                <BsReceipt className="mr-2 text-primary-600" />
                Preview Struk
              </h2>
              
              <div className="bg-gray-100 p-6 rounded-lg flex justify-center">
                <div 
                  className="bg-white p-4 font-mono text-xs border border-gray-200 shadow-sm"
                  style={{ width: '280px' }}
                >
                  <div className="text-center mb-3">
                    <h4 className="font-bold text-sm">{settings.store_name || 'Nama Toko'}</h4>
                    {settings.store_address && (
                      <p className="text-gray-600 mt-1">{settings.store_address}</p>
                    )}
                    {settings.store_phone && (
                      <p className="text-gray-600">Telp: {settings.store_phone}</p>
                    )}
                  </div>
                  
                  <div className="border-t border-dashed border-gray-300 my-2"></div>
                  
                  <div className="space-y-1 text-gray-600">
                    <div className="flex justify-between">
                      <span>Item 1</span>
                      <span>Rp 10.000</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Item 2</span>
                      <span>Rp 15.000</span>
                    </div>
                  </div>
                  
                  <div className="border-t border-dashed border-gray-300 my-2"></div>
                  
                  <div className="flex justify-between font-bold">
                    <span>Total</span>
                    <span>{settings.currency_symbol} 25.000</span>
                  </div>
                  
                  {settings.tax_rate > 0 && (
                    <>
                      <div className="flex justify-between text-gray-600">
                        <span>Pajak ({settings.tax_rate}%)</span>
                        <span>{settings.currency_symbol} 2.500</span>
                      </div>
                      <div className="border-t border-dashed border-gray-300 my-2"></div>
                      <div className="flex justify-between font-bold">
                        <span>Total + Pajak</span>
                        <span>{settings.currency_symbol} 27.500</span>
                      </div>
                    </>
                  )}
                  
                  <div className="border-t border-dashed border-gray-300 my-2"></div>
                  
                  <div className="text-center text-gray-600 mt-3 whitespace-pre-line">
                    {settings.receipt_footer || 'Terima kasih atas kunjungan Anda!'}
                  </div>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="btn-primary flex items-center space-x-2 disabled:opacity-50"
              >
                <BsSave />
                <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  )
}

export default Settings
