import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../services/supabaseClient.js'
import { BsBoxSeam, BsCart3, BsPeople, BsGraphUp, BsBoxes, BsJournalText, BsArrowRight, BsBagCheck, BsBoxArrowRight, BsGear } from 'react-icons/bs'

function Dashboard() {
  const navigate = useNavigate()
  const [stats, setStats] = useState({
    totalProducts: 0,
    lowStock: 0,
    todayTransactions: 0,
    todayRevenue: 0,
    totalDebts: 0,
    unpaidDebts: 0
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      const { count: productsCount } = await supabase
        .from('products')
        .select('*', { count: 'exact', head: true })

      // Get all products and filter client-side for low stock
      const { data: allProducts } = await supabase
        .from('products')
        .select('id, stock, min_stock')

      const lowStockData = allProducts?.filter(p => p.stock <= p.min_stock) || []

      const today = new Date().toISOString().split('T')[0]
      const { count: todayCount } = await supabase
        .from('transactions')
        .select('*', { count: 'exact', head: true })
        .gte('transaction_date', today)

      const { data: revenueData } = await supabase
        .from('transactions')
        .select('total_amount')
        .gte('transaction_date', today)

      const { count: totalDebts } = await supabase
        .from('debts')
        .select('*', { count: 'exact', head: true })

      const { count: unpaidDebts } = await supabase
        .from('debts')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'unpaid')

      setStats({
        totalProducts: productsCount || 0,
        lowStock: lowStockData.length,
        todayTransactions: todayCount || 0,
        todayRevenue: revenueData?.reduce((sum, t) => sum + parseFloat(t.total_amount), 0) || 0,
        totalDebts: totalDebts || 0,
        unpaidDebts: unpaidDebts || 0
      })
    } catch (error) {
      console.error('Error fetching stats:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    navigate('/login')
  }

  const menuItems = [
    { title: 'POS / Kasir', icon: BsCart3, path: '/pos', color: 'green' },
    { title: 'Produk', icon: BsBoxSeam, path: '/products', color: 'blue' },
    { title: 'Supplier', icon: BsPeople, path: '/suppliers', color: 'cyan' },
    { title: 'Hutang', icon: BsJournalText, path: '/debts', color: 'yellow' },
    { title: 'Laporan', icon: BsGraphUp, path: '/reports', color: 'red' },
    { title: 'Pengaturan', icon: BsGear, path: '/settings', color: 'gray' },
  ]

  const colorClasses = {
    green: 'bg-green-500 hover:bg-green-600 shadow-green-500/30',
    blue: 'bg-primary-500 hover:bg-primary-600 shadow-primary-500/30',
    cyan: 'bg-cyan-500 hover:bg-cyan-600 shadow-cyan-500/30',
    yellow: 'bg-yellow-500 hover:bg-yellow-600 shadow-yellow-500/30',
    red: 'bg-red-500 hover:bg-red-600 shadow-red-500/30',
    gray: 'bg-gray-500 hover:bg-gray-600 shadow-gray-500/30',
  }

  const iconBgClasses = {
    green: 'bg-green-100 text-green-600',
    blue: 'bg-primary-100 text-primary-600',
    cyan: 'bg-cyan-100 text-cyan-600',
    yellow: 'bg-yellow-100 text-yellow-600',
    red: 'bg-red-100 text-red-600',
    gray: 'bg-gray-100 text-gray-600',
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
      {/* Navigation */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center shadow-lg shadow-primary-600/30">
                  <BsBagCheck className="text-white text-xl" />
                </div>
                <span className="text-xl font-bold text-gray-900">Kasir Sembako</span>
              </div>
            </div>
            <div className="flex items-center">
              <button
                onClick={handleLogout}
                className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors px-4 py-2 rounded-lg hover:bg-gray-100"
              >
                <BsBoxArrowRight className="text-lg" />
                <span className="font-medium">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Total Products */}
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Total Produk</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{stats.totalProducts}</p>
                {stats.lowStock > 0 && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 mt-2">
                    {stats.lowStock} stok menipis
                  </span>
                )}
              </div>
              <div className="w-14 h-14 bg-primary-100 rounded-2xl flex items-center justify-center">
                <BsBoxSeam className="text-2xl text-primary-600" />
              </div>
            </div>
          </div>

          {/* Today's Transactions */}
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Transaksi Hari Ini</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{stats.todayTransactions}</p>
                <p className="text-sm text-green-600 font-medium mt-2">
                  Rp {stats.todayRevenue.toLocaleString('id-ID')}
                </p>
              </div>
              <div className="w-14 h-14 bg-green-100 rounded-2xl flex items-center justify-center">
                <BsCart3 className="text-2xl text-green-600" />
              </div>
            </div>
          </div>

          {/* Total Debts */}
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Total Hutang</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{stats.totalDebts}</p>
                {stats.unpaidDebts > 0 && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 mt-2">
                    {stats.unpaidDebts} belum lunas
                  </span>
                )}
              </div>
              <div className="w-14 h-14 bg-yellow-100 rounded-2xl flex items-center justify-center">
                <BsJournalText className="text-2xl text-yellow-600" />
              </div>
            </div>
          </div>

          {/* Quick Action */}
          <div className="card p-6">
            <div className="flex flex-col h-full justify-center">
              <p className="text-sm font-medium text-gray-500 mb-4">Menu Cepat</p>
              <button
                onClick={() => navigate('/pos')}
                className="w-full btn-primary py-3 flex items-center justify-center space-x-2"
              >
                <BsCart3 />
                <span>Buat Transaksi</span>
              </button>
            </div>
          </div>
        </div>

        {/* Menu Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {menuItems.map((item, index) => (
            <button
              key={index}
              onClick={() => navigate(item.path)}
              className={`card p-6 text-left transition-all duration-200 hover:shadow-lg hover:-translate-y-1 ${colorClasses[item.color]}`}
            >
              <div className={`w-14 h-14 ${iconBgClasses[item.color]} rounded-2xl flex items-center justify-center mb-4`}>
                <item.icon className="text-2xl" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">{item.title}</h3>
              <div className="flex items-center text-gray-500">
                <span className="text-sm font-medium">Open</span>
                <BsArrowRight className="ml-2 text-sm" />
              </div>
            </button>
          ))}
        </div>
      </main>
    </div>
  )
}

export default Dashboard
