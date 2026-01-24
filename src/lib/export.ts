import { toast } from 'sonner'
import { Order, Customer } from '@/types'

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
  // Format for XML Spreadsheet: YYYY-MM-DDThh:mm:ss.sss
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

    // Styles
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
    xml += '  <Style ss:ID="Decimal">\n'
    xml += '   <NumberFormat ss:Format="#,##0.00"/>\n'
    xml += '  </Style>\n'
    xml += ' </Styles>\n'

    sheets.forEach((sheet) => {
      xml += ` <Worksheet ss:Name="${escapeXML(sheet.name)}">\n`
      xml += '  <Table>\n'

      // Column definitions
      sheet.columns.forEach((col) => {
        xml += `   <Column ss:Width="${col.width || 100}"/>\n`
      })

      // Header Row
      xml += '   <Row>\n'
      sheet.columns.forEach((col) => {
        xml += `    <Cell ss:StyleID="Header"><Data ss:Type="String">${escapeXML(col.header)}</Data></Cell>\n`
      })
      xml += '   </Row>\n'

      // Data Rows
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
            styleID = 'ss:StyleID="Date"'
            value = formatDate(value)
            if (!value) {
              type = 'String' // Fallback for invalid dates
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

      // AutoFilter
      if (sheet.data.length > 0) {
        // x:Range="R1C1:R1C{cols}"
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
      toast.error('No data to export')
      return
    }

    const headers = Object.keys(data[0])

    const csvContent = [
      headers.join(','),
      ...data.map((row) =>
        headers
          .map((header) => {
            const value = row[header]
            const stringValue =
              value === null || value === undefined ? '' : String(value)
            // Handle values containing commas, quotes, or newlines by wrapping in quotes and escaping existing quotes
            if (
              stringValue.includes(',') ||
              stringValue.includes('"') ||
              stringValue.includes('\n')
            ) {
              return `"${stringValue.replace(/"/g, '""')}"`
            }
            return stringValue
          })
          .join(','),
      ),
    ].join('\n')

    // Add BOM for UTF-8 compatibility in Excel
    const blob = new Blob(['\uFEFF' + csvContent], {
      type: 'text/csv;charset=utf-8;',
    })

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

      toast.success('CSV Export started successfully')
    }
  } catch (error) {
    console.error('CSV Export failed', error)
    toast.error('Failed to export CSV')
  }
}

// --- Data Preparation Helper ---

export const prepareGlobalExportData = (
  orders: Order[],
  customers: Customer[],
) => {
  // Orders Sheet Data
  const ordersData = orders.map((order) => {
    // Currency conversion helpers
    const toOrderCurrency = (
      amount: number,
      currency: string,
      rate: number = 7.2,
    ) => {
      if (currency === order.currency) return amount
      if (order.currency === 'USD' && currency === 'RMB') return amount / rate
      if (order.currency === 'RMB' && currency === 'USD') return amount * rate
      return amount
    }

    // Calculations
    const totalReceived = order.customer_payments.reduce((sum, p) => {
      return sum + toOrderCurrency(p.amount, p.currency, p.exchange_rate)
    }, 0)

    const outstanding = Math.max(0, order.total_value - totalReceived)

    // Costs
    const fobCost = toOrderCurrency(
      order.fob_cost || 0,
      order.fob_currency || order.currency,
    )

    const supplierPayments = order.suppliers.reduce((sum, s) => {
      return (
        sum +
        s.payments.reduce(
          (psum, p) =>
            psum + toOrderCurrency(p.amount, p.currency, p.exchange_rate),
          0,
        )
      )
    }, 0)

    const extraCosts = order.suppliers.reduce((sum, s) => {
      return (
        sum +
        s.extra_costs.reduce(
          (esum, c) => esum + toOrderCurrency(c.amount, c.currency),
          0,
        )
      )
    }, 0)

    const netProfit =
      order.total_value - fobCost - supplierPayments - extraCosts

    return {
      internal_id: order.internal_id,
      customer_name: order.customer_name,
      order_date: order.order_date,
      total_value: order.total_value,
      currency: order.currency,
      total_received: totalReceived,
      outstanding_balance: outstanding,
      fob_cost: order.fob_cost || 0,
      supplier_payments: supplierPayments,
      extra_costs: extraCosts,
      net_profit: netProfit,
      status: order.status,
    }
  })

  const ordersColumns: ExcelColumn[] = [
    { header: 'Order ID', key: 'internal_id', type: 'String', width: 100 },
    {
      header: 'Customer Name',
      key: 'customer_name',
      type: 'String',
      width: 150,
    },
    { header: 'Order Date', key: 'order_date', type: 'DateTime', width: 100 },
    { header: 'Total Value', key: 'total_value', type: 'Number', width: 100 },
    { header: 'Currency', key: 'currency', type: 'String', width: 60 },
    {
      header: 'Total Received',
      key: 'total_received',
      type: 'Number',
      width: 100,
    },
    {
      header: 'Outstanding Balance',
      key: 'outstanding_balance',
      type: 'Number',
      width: 120,
    },
    { header: 'FOB Cost', key: 'fob_cost', type: 'Number', width: 100 },
    {
      header: 'Supplier Payments',
      key: 'supplier_payments',
      type: 'Number',
      width: 120,
    },
    { header: 'Extra Costs', key: 'extra_costs', type: 'Number', width: 100 },
    { header: 'Net Profit', key: 'net_profit', type: 'Number', width: 100 },
    { header: 'Status', key: 'status', type: 'String', width: 120 },
  ]

  // Customers Sheet Data
  const customersData = customers.map((customer) => {
    const customerOrders = orders.filter((o) => o.customer_id === customer.id)
    const totalOrders = customerOrders.length

    let totalValueUSD = 0
    let totalReceivedUSD = 0
    let lastOrderDate = ''

    customerOrders.forEach((o) => {
      // Convert to USD for uniform reporting
      const valUSD = o.currency === 'USD' ? o.total_value : o.total_value / 7.2
      totalValueUSD += valUSD

      const recUSD = o.customer_payments.reduce((sum, p) => {
        if (p.currency === 'USD') return sum + p.amount
        return sum + p.amount / (p.exchange_rate || 7.2)
      }, 0)
      totalReceivedUSD += recUSD

      if (o.order_date > lastOrderDate) lastOrderDate = o.order_date
    })

    const outstanding = Math.max(0, totalValueUSD - totalReceivedUSD)

    return {
      name: customer.name,
      total_orders: totalOrders,
      total_value: totalValueUSD,
      total_received: totalReceivedUSD,
      outstanding_balance: outstanding,
      last_order_date: lastOrderDate,
      notes: customer.notes || '',
    }
  })

  const customersColumns: ExcelColumn[] = [
    { header: 'Customer Name', key: 'name', type: 'String', width: 150 },
    { header: 'Total Orders', key: 'total_orders', type: 'Number', width: 80 },
    {
      header: 'Total Value (USD)',
      key: 'total_value',
      type: 'Number',
      width: 120,
    },
    {
      header: 'Total Received (USD)',
      key: 'total_received',
      type: 'Number',
      width: 120,
    },
    {
      header: 'Outstanding Balance (USD)',
      key: 'outstanding_balance',
      type: 'Number',
      width: 150,
    },
    {
      header: 'Last Order Date',
      key: 'last_order_date',
      type: 'DateTime',
      width: 100,
    },
    { header: 'Notes', key: 'notes', type: 'String', width: 200 },
  ]

  return [
    { name: 'Orders', columns: ordersColumns, data: ordersData },
    { name: 'Customers', columns: customersColumns, data: customersData },
  ]
}
