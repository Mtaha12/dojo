import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

const ProfilingWizardPage = () => {
  const navigate = useNavigate()

  useEffect(() => {
    // Redirect to first step of profiling wizard
    navigate('/profiling/professional-identity', { replace: true })
  }, [navigate])

  return <div>Redirecting to profiling wizard...</div>
}

export default ProfilingWizardPage
