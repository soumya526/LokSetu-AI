import { ArrowLeft } from 'lucide-react'
import DashboardLayout from './DashboardLayout.jsx'
import Button from './Button.jsx'
import './PlaceholderPage.css'

function PlaceholderPage({ title, icon, description }) {
  return (
    <DashboardLayout title={title}>
      <div className="placeholder">
        <div className="placeholder__icon">{icon}</div>
        <h2>{title}</h2>
        <p>{description}</p>
        <p className="placeholder__note">This screen will be built in a later stage.</p>
        <Button to="/dashboard" variant="secondary" icon={<ArrowLeft size={18} />}>
          Back to dashboard
        </Button>
      </div>
    </DashboardLayout>
  )
}

export default PlaceholderPage