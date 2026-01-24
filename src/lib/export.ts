import { toast } from 'sonner'

export const exportToCSV = (data: Record<string, any>[], filename: string) => {
  try {
    if (!data || data.length === 0) {
      toast.warning('No data to export')
      return
    }

    // Extract headers
    const headers = Object.keys(data[0])

    // Convert data to CSV string
    const csvContent = [
      headers.join(','), // Header row
      ...data.map((row) =>
        headers
          .map((header) => {
            const value = row[header]
            // Handle strings with commas or quotes
            if (typeof value === 'string') {
              const escaped = value.replace(/"/g, '""')
              return `"${escaped}"`
            }
            return value
          })
          .join(','),
      ),
    ].join('\r\n')

    // Create Blob with BOM for UTF-8 compatibility in Excel
    const blob = new Blob(['\uFEFF' + csvContent], {
      type: 'text/csv;charset=utf-8;',
    })

    // Trigger download
    const link = document.createElement('a')
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)
      link.setAttribute('download', filename)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      toast.success('Export started successfully')
    }
  } catch (error) {
    console.error('Export failed', error)
    toast.error('Failed to export data')
  }
}
