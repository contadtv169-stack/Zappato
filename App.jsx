import { Routes, Route, Navigate } from 'react-router-dom'
import { useStore } from './lib/store'
import Landing from './pages/Landing'
import Dashboard from './pages/Dashboard'
import Admin from './pages/Admin'

function PrivateRoute({ children }) {
  const { user, authLoading } = useStore()
  if (authLoading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh', background:'#080D0B' }}>
      <div style={{ textAlign:'center' }}>
        <div style={{ fontSize:48, marginBottom:16 }}>🦆</div>
        <div className="spinner" style={{ width:32, height:32, margin:'0 auto' }} />
      </div>
    </div>
  )
  return user ? children : <Navigate to="/" replace />
}

function AdminRoute({ children }) {
  const { profile, authLoading } = useStore()
  if (authLoading) return null
  return profile?.role === 'admin' ? children : <Navigate to="/dashboard" replace />
}

export default function App() {
  const { user } = useStore()
  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to="/dashboard" replace /> : <Landing />} />
      <Route path="/dashboard/*" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
      <Route path="/admin/*" element={<PrivateRoute><AdminRoute><Admin /></AdminRoute></PrivateRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
