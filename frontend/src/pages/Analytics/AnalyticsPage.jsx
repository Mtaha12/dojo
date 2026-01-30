import React from 'react'
import DashboardLayout from '../../components/Dashboard/DashboardLayout'

const AnalyticsPage = ({ user }) => {
  return (
    <DashboardLayout user={user}>
      <div className="p-6">
        <div className="text-center py-20">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
            Analytics
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mb-8">
            Security analytics and insights dashboard
          </p>
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-8">
            <p className="text-gray-500 dark:text-gray-400">
              Analytics dashboard will be implemented here
            </p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}

export default AnalyticsPage
