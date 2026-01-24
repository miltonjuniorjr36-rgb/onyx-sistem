import { useState } from 'react'
import { Upload, FileText, CheckCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import useOrderStore from '@/stores/orderStore'
import { toast } from 'sonner'

export default function OrderImport() {
  const { addOrder } = useOrderStore()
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
      setStatus('idle')
    }
  }

  const handleProcess = () => {
    if (!file) return
    setStatus('processing')

    // Simulate complex import
    setTimeout(() => {
      // Mocking adding an imported order
      addOrder({
        internal_id: 'IMP-' + Math.floor(Math.random() * 1000),
        customer_name: 'Imported Customer LLC',
        invoice_no: 'INV-IMP-001',
        order_date: new Date().toISOString().split('T')[0],
        total_value: 15000,
        currency: 'USD',
        exchange_rate: 7.2,
        status: 'Awaiting Payment',
        customer_payments: [],
        suppliers: [],
      })
      setStatus('success')
      toast.success('Arquivo processado com sucesso!')
    }, 1500)
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 mt-10">
      <div className="text-center">
        <h1 className="text-2xl font-bold">Importar Pedidos</h1>
        <p className="text-muted-foreground">
          Suporta arquivos CSV para criação em lote.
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
            <h3 className="text-xl font-medium text-green-800">Sucesso!</h3>
            <p className="text-green-600">Pedidos foram adicionados à fila.</p>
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
    </div>
  )
}
