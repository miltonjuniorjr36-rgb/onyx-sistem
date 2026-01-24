import { useState } from 'react'
import { Upload, FileText, CheckCircle, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export default function OrderImport() {
  const [isDragging, setIsDragging] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [status, setStatus] = useState<
    'idle' | 'processing' | 'success' | 'error'
  >('idle')

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => {
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0])
      // Reset status on new file drop
      setStatus('idle')
    }
  }

  const handleProcess = () => {
    if (!file) return
    setStatus('processing')

    // Simulate parsing delay
    setTimeout(() => {
      setStatus('success')
    }, 2000)
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold">Importar Pedidos</h1>
        <p className="text-muted-foreground">
          Arraste seu arquivo CSV (ONYX Order amount details.csv) aqui.
        </p>
      </div>

      <div
        className={cn(
          'border-2 border-dashed rounded-lg p-12 flex flex-col items-center justify-center transition-colors min-h-[300px]',
          isDragging
            ? 'border-primary bg-primary/5'
            : 'border-muted-foreground/25',
          status === 'success' ? 'border-green-500 bg-green-50' : '',
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {status === 'success' ? (
          <div className="text-center space-y-4">
            <div className="bg-green-100 p-4 rounded-full inline-block">
              <CheckCircle className="h-10 w-10 text-green-600" />
            </div>
            <h3 className="text-xl font-medium text-green-800">
              Importação Concluída!
            </h3>
            <p className="text-green-600">
              32 pedidos foram importados com sucesso.
            </p>
            <Button
              variant="outline"
              onClick={() => {
                setFile(null)
                setStatus('idle')
              }}
            >
              Importar Outro
            </Button>
          </div>
        ) : file ? (
          <div className="text-center space-y-4">
            <div className="bg-blue-50 p-4 rounded-full inline-block">
              <FileText className="h-10 w-10 text-blue-500" />
            </div>
            <div>
              <h3 className="text-lg font-medium">{file.name}</h3>
              <p className="text-sm text-muted-foreground">
                {(file.size / 1024).toFixed(2)} KB
              </p>
            </div>
            <div className="flex gap-2 justify-center">
              <Button variant="outline" onClick={() => setFile(null)}>
                Cancelar
              </Button>
              <Button
                onClick={handleProcess}
                disabled={status === 'processing'}
              >
                {status === 'processing'
                  ? 'Processando...'
                  : 'Confirmar Importação'}
              </Button>
            </div>
          </div>
        ) : (
          <div className="text-center space-y-4 pointer-events-none">
            <div className="bg-muted p-4 rounded-full inline-block">
              <Upload className="h-10 w-10 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium">Arraste o arquivo aqui</h3>
            <p className="text-sm text-muted-foreground">
              ou clique para selecionar
            </p>
          </div>
        )}
      </div>

      <Card>
        <CardContent className="p-6">
          <h4 className="font-semibold mb-4">
            Mapeamento de Colunas (Preview)
          </h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="space-y-2">
              <div className="flex justify-between border-b pb-1">
                <span className="text-muted-foreground">CSV Header</span>
                <span className="font-medium">Sistema Field</span>
              </div>
              <div className="flex justify-between py-1">
                <span>Customer Name</span> <span>customer_name</span>
              </div>
              <div className="flex justify-between py-1">
                <span>Invoice</span> <span>customer_invoice</span>
              </div>
              <div className="flex justify-between py-1">
                <span>RECEIVED USD</span> <span>received_usd</span>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between border-b pb-1">
                <span className="text-muted-foreground">CSV Header</span>
                <span className="font-medium">Sistema Field</span>
              </div>
              <div className="flex justify-between py-1">
                <span>Supplier Name</span> <span>supplier_name</span>
              </div>
              <div className="flex justify-between py-1">
                <span>Pay 1</span> <span>pay_1_amount</span>
              </div>
              <div className="flex justify-between py-1">
                <span>Balance</span> <span>balance</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
