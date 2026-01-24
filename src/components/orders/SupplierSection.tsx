import { useState } from 'react'
import { Order, Currency } from '@/types'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog'
import { Plus, Trash2, Box, Truck, User } from 'lucide-react'
import useOrderStore from '@/stores/orderStore'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'

interface SupplierSectionProps {
  order: Order
}

export function SupplierSection({ order }: SupplierSectionProps) {
  const {
    addSupplier,
    deleteSupplier,
    addSupplierPayment,
    deleteSupplierPayment,
    addExtraCost,
    deleteExtraCost,
  } = useOrderStore()
  const [isAddOpen, setIsAddOpen] = useState(false)

  // New Supplier State
  const [newSupplier, setNewSupplier] = useState({
    name: '',
    invoice_no: '',
    total_payable: '',
    currency: 'RMB' as Currency,
  })

  // Payment/Cost States
  const [activeSupplierId, setActiveSupplierId] = useState<string | null>(null)
  const [isPayOpen, setIsPayOpen] = useState(false)
  const [isCostOpen, setIsCostOpen] = useState(false)

  const [tempPayment, setTempPayment] = useState({
    date: new Date().toISOString().split('T')[0],
    amount: '',
    note: '',
  })
  const [tempCost, setTempCost] = useState({
    label: '',
    date: new Date().toISOString().split('T')[0],
    amount: '',
  })

  const handleAddSupplier = () => {
    if (!newSupplier.name || !newSupplier.total_payable) return
    addSupplier(order.id, {
      name: newSupplier.name,
      invoice_no: newSupplier.invoice_no,
      total_payable: parseFloat(newSupplier.total_payable),
      currency: newSupplier.currency,
      status: 'Unpaid',
      payments: [],
      extra_costs: [],
    })
    setIsAddOpen(false)
    setNewSupplier({
      name: '',
      invoice_no: '',
      total_payable: '',
      currency: 'RMB',
    })
  }

  const handleAddPayment = () => {
    if (!activeSupplierId || !tempPayment.amount) return
    const supplier = order.suppliers.find((s) => s.id === activeSupplierId)
    if (!supplier) return

    addSupplierPayment(order.id, activeSupplierId, {
      date: tempPayment.date,
      amount: parseFloat(tempPayment.amount),
      currency: supplier.currency,
      note: tempPayment.note,
    })
    setIsPayOpen(false)
    setTempPayment({
      date: new Date().toISOString().split('T')[0],
      amount: '',
      note: '',
    })
  }

  const handleAddCost = () => {
    if (!activeSupplierId || !tempCost.amount) return
    const supplier = order.suppliers.find((s) => s.id === activeSupplierId)
    if (!supplier) return

    addExtraCost(order.id, activeSupplierId, {
      label: tempCost.label,
      date: tempCost.date,
      amount: parseFloat(tempCost.amount),
      currency: supplier.currency,
    })
    setIsCostOpen(false)
    setTempCost({
      label: '',
      date: new Date().toISOString().split('T')[0],
      amount: '',
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Gestão de Fornecedores
          </h2>
          <p className="text-sm text-muted-foreground">
            Adicione fornecedores, fábricas e custos logísticos.
          </p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button className="shadow-sm">
              <Plus className="mr-2 h-4 w-4" /> Adicionar Fornecedor
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Novo Fornecedor / Custo</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label>Nome do Fornecedor</Label>
                <Input
                  placeholder="Ex: Fábrica X, DHL, Agente Y"
                  value={newSupplier.name}
                  onChange={(e) =>
                    setNewSupplier({ ...newSupplier, name: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Invoice (Referência)</Label>
                <Input
                  placeholder="Nº da Fatura ou Contrato"
                  value={newSupplier.invoice_no}
                  onChange={(e) =>
                    setNewSupplier({
                      ...newSupplier,
                      invoice_no: e.target.value,
                    })
                  }
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Total a Pagar</Label>
                  <Input
                    type="number"
                    placeholder="0.00"
                    value={newSupplier.total_payable}
                    onChange={(e) =>
                      setNewSupplier({
                        ...newSupplier,
                        total_payable: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Moeda</Label>
                  <Select
                    value={newSupplier.currency}
                    onValueChange={(v) =>
                      setNewSupplier({
                        ...newSupplier,
                        currency: v as Currency,
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="RMB">RMB (¥)</SelectItem>
                      <SelectItem value="USD">USD ($)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button
                onClick={handleAddSupplier}
                disabled={!newSupplier.name || !newSupplier.total_payable}
              >
                Salvar Fornecedor
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {order.suppliers.length === 0 ? (
        <Card className="border-dashed bg-muted/10">
          <CardContent className="flex flex-col items-center justify-center h-48 text-muted-foreground gap-3">
            <div className="bg-muted p-4 rounded-full">
              <User className="h-8 w-8 opacity-50" />
            </div>
            <div className="text-center">
              <p className="font-medium">Nenhum fornecedor registrado</p>
              <p className="text-sm">
                Clique em "Adicionar Fornecedor" para começar a rastrear custos.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Accordion type="single" collapsible className="w-full space-y-3">
          {order.suppliers.map((supplier) => {
            const totalPaid = supplier.payments.reduce(
              (acc, p) => acc + p.amount,
              0,
            )
            const totalExtra = supplier.extra_costs.reduce(
              (acc, c) => acc + c.amount,
              0,
            )
            const remaining = supplier.total_payable - totalPaid
            const isPaid = remaining <= 0 && supplier.total_payable > 0

            return (
              <AccordionItem
                key={supplier.id}
                value={supplier.id}
                className="border rounded-lg bg-card px-4 shadow-sm"
              >
                <AccordionTrigger className="hover:no-underline py-4">
                  <div className="flex items-center justify-between w-full pr-4 gap-4">
                    <div className="text-left flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{supplier.name}</span>
                        <Badge
                          variant="outline"
                          className="font-normal text-xs text-muted-foreground"
                        >
                          {supplier.currency}
                        </Badge>
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {supplier.invoice_no}
                      </div>
                    </div>

                    <div className="text-right mr-4 hidden sm:block">
                      <span className="text-xs text-muted-foreground uppercase tracking-wide">
                        Compromisso
                      </span>
                      <div className="font-mono font-medium">
                        {supplier.currency === 'USD' ? '$' : '¥'}{' '}
                        {supplier.total_payable.toLocaleString()}
                      </div>
                    </div>

                    <div className="text-right mr-4 hidden sm:block">
                      <span className="text-xs text-muted-foreground uppercase tracking-wide">
                        Restante
                      </span>
                      <div
                        className={cn(
                          'font-mono font-medium',
                          remaining > 0 ? 'text-red-600' : 'text-green-600',
                        )}
                      >
                        {remaining.toLocaleString()}
                      </div>
                    </div>

                    <Badge
                      className={cn(
                        'whitespace-nowrap',
                        isPaid
                          ? 'bg-green-500 hover:bg-green-600'
                          : supplier.status === 'Partial'
                            ? 'bg-blue-500'
                            : 'bg-gray-500',
                      )}
                    >
                      {isPaid
                        ? 'Pago'
                        : supplier.status === 'Partial'
                          ? 'Parcial'
                          : 'Pendente'}
                    </Badge>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pt-2 pb-6 border-t mt-2">
                  <div className="grid lg:grid-cols-2 gap-8">
                    {/* Payments Column */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold text-sm flex items-center gap-2 text-foreground/80">
                          <Truck className="h-4 w-4" /> Pagamentos ao Fornecedor
                        </h4>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs gap-1"
                          onClick={() => {
                            setActiveSupplierId(supplier.id)
                            setIsPayOpen(true)
                          }}
                        >
                          <Plus className="h-3 w-3" /> Pagar
                        </Button>
                      </div>
                      <div className="rounded-md border bg-muted/10 overflow-hidden">
                        <Table>
                          <TableHeader>
                            <TableRow className="h-8 hover:bg-transparent">
                              <TableHead className="h-8 text-xs font-medium">
                                Data
                              </TableHead>
                              <TableHead className="h-8 text-xs font-medium text-right">
                                Valor
                              </TableHead>
                              <TableHead className="h-8 w-[40px]"></TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {supplier.payments.length === 0 && (
                              <TableRow>
                                <TableCell
                                  colSpan={3}
                                  className="text-center text-xs text-muted-foreground py-4"
                                >
                                  Sem pagamentos registrados
                                </TableCell>
                              </TableRow>
                            )}
                            {supplier.payments.map((p) => (
                              <TableRow key={p.id} className="h-9">
                                <TableCell className="py-1 text-xs">
                                  {p.date}
                                </TableCell>
                                <TableCell className="py-1 text-xs text-right font-mono">
                                  {p.currency === 'USD' ? '$' : '¥'}{' '}
                                  {p.amount.toLocaleString()}
                                </TableCell>
                                <TableCell className="py-1 text-xs text-right">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-6 w-6"
                                    onClick={() =>
                                      deleteSupplierPayment(
                                        order.id,
                                        supplier.id,
                                        p.id,
                                      )
                                    }
                                  >
                                    <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </div>

                    {/* Extra Costs Column */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold text-sm flex items-center gap-2 text-foreground/80">
                          <Box className="h-4 w-4" /> Custos Extras
                          (Logística/Taxas)
                        </h4>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs gap-1"
                          onClick={() => {
                            setActiveSupplierId(supplier.id)
                            setIsCostOpen(true)
                          }}
                        >
                          <Plus className="h-3 w-3" /> Custo
                        </Button>
                      </div>
                      <div className="rounded-md border bg-muted/10 overflow-hidden">
                        <Table>
                          <TableHeader>
                            <TableRow className="h-8 hover:bg-transparent">
                              <TableHead className="h-8 text-xs font-medium">
                                Descrição
                              </TableHead>
                              <TableHead className="h-8 text-xs font-medium text-right">
                                Valor
                              </TableHead>
                              <TableHead className="h-8 w-[40px]"></TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {supplier.extra_costs.length === 0 && (
                              <TableRow>
                                <TableCell
                                  colSpan={3}
                                  className="text-center text-xs text-muted-foreground py-4"
                                >
                                  Sem custos extras
                                </TableCell>
                              </TableRow>
                            )}
                            {supplier.extra_costs.map((c) => (
                              <TableRow key={c.id} className="h-9">
                                <TableCell className="py-1 text-xs">
                                  {c.label}
                                </TableCell>
                                <TableCell className="py-1 text-xs text-right font-mono">
                                  {c.currency === 'USD' ? '$' : '¥'}{' '}
                                  {c.amount.toLocaleString()}
                                </TableCell>
                                <TableCell className="py-1 text-xs text-right">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-6 w-6"
                                    onClick={() =>
                                      deleteExtraCost(
                                        order.id,
                                        supplier.id,
                                        c.id,
                                      )
                                    }
                                  >
                                    <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                      {totalExtra > 0 && (
                        <div className="text-right text-xs font-semibold text-muted-foreground pt-1">
                          Total Extras:{' '}
                          {supplier.currency === 'USD' ? '$' : '¥'}{' '}
                          {totalExtra.toLocaleString()}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end mt-6 pt-4 border-t">
                    <Button
                      variant="destructive"
                      size="sm"
                      className="h-8 text-xs opacity-80 hover:opacity-100"
                      onClick={() => {
                        if (confirm('Remover fornecedor?'))
                          deleteSupplier(order.id, supplier.id)
                      }}
                    >
                      Remover Fornecedor
                    </Button>
                  </div>
                </AccordionContent>
              </AccordionItem>
            )
          })}
        </Accordion>
      )}

      {/* Dialogs reused for all items */}
      <Dialog open={isPayOpen} onOpenChange={setIsPayOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar Pagamento Realizado</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Data do Pagamento</Label>
              <Input
                type="date"
                value={tempPayment.date}
                onChange={(e) =>
                  setTempPayment({ ...tempPayment, date: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Valor Pago</Label>
              <Input
                type="number"
                placeholder="0.00"
                value={tempPayment.amount}
                onChange={(e) =>
                  setTempPayment({ ...tempPayment, amount: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Observação</Label>
              <Input
                placeholder="Opcional"
                value={tempPayment.note}
                onChange={(e) =>
                  setTempPayment({ ...tempPayment, note: e.target.value })
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleAddPayment} disabled={!tempPayment.amount}>
              Confirmar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isCostOpen} onOpenChange={setIsCostOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adicionar Custo Extra</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Descrição do Custo</Label>
              <Input
                placeholder="Ex: Frete Interno, Embalagem Especial"
                value={tempCost.label}
                onChange={(e) =>
                  setTempCost({ ...tempCost, label: e.target.value })
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Data</Label>
                <Input
                  type="date"
                  value={tempCost.date}
                  onChange={(e) =>
                    setTempCost({ ...tempCost, date: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Valor</Label>
                <Input
                  type="number"
                  placeholder="0.00"
                  value={tempCost.amount}
                  onChange={(e) =>
                    setTempCost({ ...tempCost, amount: e.target.value })
                  }
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={handleAddCost}
              disabled={!tempCost.amount || !tempCost.label}
            >
              Confirmar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
