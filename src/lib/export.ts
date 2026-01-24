import { toast } from 'sonner'
import { Order, Customer, LogEntry } from '@/types'
import { format } from 'date-fns'

type ExcelColumnType = 'String' | 'Number' | 'DateTime'

interface ExcelColumn {
  header: string
  key: string
  type: ExcelColumnType
  width?: number
  format?: string
}

interface ExcelSheet {
  name: string
  columns: ExcelColumn[]
  data: Record<string, any>[]
}

const escapeXML = (str: string | number | undefined | null): string => {
  if (str === undefined || str === null) return ''
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

const formatDate = (date: string | Date | undefined): string => {
  if (!date) return ''
  const d = new Date(date)
  if (isNaN(d.getTime())) return ''
  return d.toISOString()
}

export const exportToExcel = (sheets: ExcelSheet[], filename: string) => {
  try {
    let xml = '<?xml version="1.0"?>\n'
    xml += '<?mso-application progid="Excel.Sheet"?>\n'
    xml += '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"\n'
    xml += ' xmlns:o="urn:schemas-microsoft-com:office:office"\n'
    xml += ' xmlns:x="urn:schemas-microsoft-com:office:excel"\n'
    xml += ' xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"\n'
    xml += ' xmlns:html="http://www.w3.org/TR/REC-html40">\n'

    xml += ' <Styles>\n'
    xml += '  <Style ss:ID="Default" ss:Name="Normal">\n'
    xml += '   <Alignment ss:Vertical="Bottom"/>\n'
    xml += '   <Borders/>\n'
    xml +=
      '   <Font ss:FontName="Calibri" x:Family="Swiss" ss:Size="11" ss:Color="#000000"/>\n'
    xml += '   <Interior/>\n'
    xml += '   <NumberFormat/>\n'
    xml += '   <Protection/>\n'
    xml += '  </Style>\n'
    xml += '  <Style ss:ID="Header">\n'
    xml +=
      '   <Font ss:FontName="Calibri" x:Family="Swiss" ss:Size="11" ss:Color="#FFFFFF" ss:Bold="1"/>\n'
    xml += '   <Interior ss:Color="#4472C4" ss:Pattern="Solid"/>\n'
    xml += '  </Style>\n'
    xml += '  <Style ss:ID="Date">\n'
    xml += '   <NumberFormat ss:Format="Short Date"/>\n'
    xml += '  </Style>\n'
    xml += '  <Style ss:ID="DateTime">\n'
    xml += '   <NumberFormat ss:Format="yyyy-mm-dd hh:mm:ss"/>\n'
    xml += '  </Style>\n'
    xml += '  <Style ss:ID="Decimal">\n'
    xml += '   <NumberFormat ss:Format="#,##0.00"/>\n'
    xml += '  </Style>\n'
    xml += ' </Styles>\n'

    sheets.forEach((sheet) => {
      xml += ` <Worksheet ss:Name="${escapeXML(sheet.name)}">\n`
      xml += '  <Table>\n'

      sheet.columns.forEach((col) => {
        xml += `   <Column ss:Width="${col.width || 100}"/>\n`
      })

      xml += '   <Row>\n'
      sheet.columns.forEach((col) => {
        xml += `    <Cell ss:StyleID="Header"><Data ss:Type="String">${escapeXML(col.header)}</Data></Cell>\n`
      })
      xml += '   </Row>\n'

      sheet.data.forEach((row) => {
        xml += '   <Row>\n'
        sheet.columns.forEach((col) => {
          let value = row[col.key]
          let type = 'String'
          let styleID = ''

          if (col.type === 'Number') {
            type = 'Number'
            styleID = 'ss:StyleID="Decimal"'
            if (value === undefined || value === null || isNaN(Number(value))) {
              value = 0
            }
          } else if (col.type === 'DateTime') {
            type = 'DateTime'
            styleID = 'ss:StyleID="DateTime"' // Use DateTime style
            value = formatDate(value)
            if (!value) {
              type = 'String'
              value = ''
              styleID = ''
            }
          } else {
            type = 'String'
            if (value === undefined || value === null) value = ''
          }

          xml += `    <Cell ${styleID}><Data ss:Type="${type}">${escapeXML(value)}</Data></Cell>\n`
        })
        xml += '   </Row>\n'
      })

      xml += '  </Table>\n'

      if (sheet.data.length > 0) {
        xml +=
          '  <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">\n'
        xml += '   <Selected/>\n'
        xml += '   <FreezePanes/>\n'
        xml += '   <FrozenNoSplit/>\n'
        xml += '   <SplitHorizontal>1</SplitHorizontal>\n'
        xml += '   <TopRowBottomPane>1</TopRowBottomPane>\n'
        xml += `   <AutoFilter x:Range="R1C1:R1C${sheet.columns.length}" />\n`
        xml += '  </WorksheetOptions>\n'
      }

      xml += ' </Worksheet>\n'
    })

    xml += '</Workbook>'

    const blob = new Blob([xml], {
      type: 'application/vnd.ms-excel',
    })

    const link = document.createElement('a')
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)
      link.setAttribute(
        'download',
        filename.endsWith('.xls') ? filename : `${filename}.xls`,
      )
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

export const exportToCSV = (data: Record<string, any>[], filename: string) => {
  try {
    if (!data || data.length === 0) {
      toast.warning('No data to export')
      return
    }

    const headers = Object.keys(data[0])
    const csvContent = [
      headers.join(','),
      ...data.map((row) =>
        headers
          .map((header) => {
            let value = row[header]
            if (value === undefined || value === null) value = ''
            if (typeof value === 'string') {
              value = value.replace(/"/g, '""')
              if (
                value.includes(',') ||
                value.includes('"') ||
                value.includes('\n')
              ) {
                value = `"${value}"`
              }
            }
            return value
          })
          .join(','),
      ),
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)
      link.setAttribute(
        'download',
        filename.endsWith('.csv') ? filename : `${filename}.csv`,
      )
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      toast.success('CSV export started successfully')
    }
  } catch (error) {
    console.error('CSV Export failed', error)
    toast.error('Failed to export CSV')
  }
}

export const prepareGlobalExportData = (
  orders: Order[],
  customers: Customer[],
) => {
  const ordersData = orders.map((order) => ({
    internal_id: order.internal_id,
    customer_name: order.customer_name,
    order_date: order.order_date,
    total_value: order.total_value,
    currency: order.currency,
    status: order.status,
  }))

  const customersData = customers.map((c) => ({
    name: c.name,
    company: c.company_name,
  }))

  return [
    {
      name: 'Orders',
      columns: [
        { header: 'ID', key: 'internal_id', type: 'String' },
        { header: 'Customer', key: 'customer_name', type: 'String' },
        { header: 'Date', key: 'order_date', type: 'DateTime' },
        { header: 'Value', key: 'total_value', type: 'Number' },
      ] as ExcelColumn[],
      data: ordersData,
    },
    {
      name: 'Customers',
      columns: [
        { header: 'Name', key: 'name', type: 'String' },
        { header: 'Company', key: 'company', type: 'String' },
      ] as ExcelColumn[],
      data: customersData,
    },
  ]
}

export const exportLogsToExcel = (logs: LogEntry[]) => {
  const data = logs.map((log) => ({
    id: log.id,
    timestamp: log.timestamp,
    user: log.userName,
    role: log.userRole,
    action: log.action,
    module: log.module,
    target_id: log.targetId,
    target_name: log.targetName,
    summary: log.summary,
    changes: log.changes
      ? log.changes
          .map((c) => `${c.field}: ${c.oldValue} -> ${c.newValue}`)
          .join('; ')
      : '',
  }))

  const columns: ExcelColumn[] = [
    { header: 'Log ID', key: 'id', type: 'String', width: 80 },
    { header: 'Timestamp', key: 'timestamp', type: 'DateTime', width: 140 },
    { header: 'User', key: 'user', type: 'String', width: 120 },
    { header: 'Role', key: 'role', type: 'String', width: 80 },
    { header: 'Action', key: 'action', type: 'String', width: 100 },
    { header: 'Module', key: 'module', type: 'String', width: 100 },
    { header: 'Target ID', key: 'target_id', type: 'String', width: 100 },
    { header: 'Target Name', key: 'target_name', type: 'String', width: 150 },
    { header: 'Summary', key: 'summary', type: 'String', width: 250 },
    { header: 'Changes', key: 'changes', type: 'String', width: 300 },
  ]

  const filename = `audit_logs_${format(new Date(), 'yyyy-MM-dd')}.xls`
  exportToExcel([{ name: 'Activity Logs', columns, data }], filename)
}
