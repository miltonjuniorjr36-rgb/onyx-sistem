import { useState } from 'react'
import { Order, Supplier, Currency } from '@/types'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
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
import { Plus, Trash2, Box, Truck } from 'lucide-react'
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
        <h2 className="text-xl font-semibold tracking-tight">
          Gestão de Fornecedores
        </h2>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> Adicionar Fornecedor
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Novo Fornecedor</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label>Nome do Fornecedor</Label>
                <Input
                  value={newSupplier.name}
                  onChange={(e) =>
                    setNewSupplier({ ...newSupplier, name: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Invoice (Fatura)</Label>
                <Input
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
                      <SelectItem value="RMB">RMB</SelectItem>
                      <SelectItem value="USD">USD</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleAddSupplier}>Salvar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {order.suppliers.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center h-40 text-muted-foreground">
            <Box className="h-10 w-10 mb-2 opacity-20" />
            <p>Nenhum fornecedor vinculado a este pedido.</p>
          </CardContent>
        </Card>
      ) : (
        <Accordion type="single" collapsible className="w-full space-y-4">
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

            return (
              <AccordionItem
                key={supplier.id}
                value={supplier.id}
                className="border rounded-lg bg-card px-4"
              >
                <AccordionTrigger className="hover:no-underline py-4">
                  <div className="flex items-center justify-between w-full pr-4">
                    <div className="text-left">
                      <div className="font-semibold">{supplier.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {supplier.invoice_no}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right hidden sm:block">
                        <div className="text-xs text-muted-foreground">
                          Total / Restante
                        </div>
                        <div className="font-mono text-sm">
                          {supplier.currency}{' '}
                          {supplier.total_payable.toLocaleString()}
                          <span className="mx-1 text-muted-foreground">/</span>
                          <span
                            className={cn(
                              remaining > 0 ? 'text-red-600' : 'text-green-600',
                            )}
                          >
                            {remaining.toLocaleString()}
                          </span>
                        </div>
                      </div>
                      <Badge
                        variant={
                          supplier.status === 'Paid'
                            ? 'default'
                            : supplier.status === 'Partial'
                              ? 'secondary'
                              : 'outline'
                        }
                      >
                        {supplier.status === 'Paid'
                          ? 'Pago'
                          : supplier.status === 'Partial'
                            ? 'Parcial'
                            : 'Pendente'}
                      </Badge>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pt-2 pb-6 border-t mt-2">
                  <div className="grid md:grid-cols-2 gap-6">
                    {/* Payments Column */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium text-sm flex items-center gap-2">
                          <Truck className="h-4 w-4" /> Pagamentos
                        </h4>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 text-xs"
                          onClick={() => {
                            setActiveSupplierId(supplier.id)
                            setIsPayOpen(true)
                          }}
                        >
                          <Plus className="h-3 w-3 mr-1" /> Add
                        </Button>
                      </div>
                      <div className="rounded-md border bg-muted/20">
                        <Table>
                          <TableBody>
                            {supplier.payments.length === 0 && (
                              <TableRow>
                                <TableCell className="text-center text-xs text-muted-foreground">
                                  Sem pagamentos
                                </TableCell>
                              </TableRow>
                            )}
                            {supplier.payments.map((p) => (
                              <TableRow key={p.id}>
                                <TableCell className="py-2 text-xs">
                                  {p.date}
                                </TableCell>
                                <TableCell className="py-2 text-xs">
                                  {p.currency} {p.amount.toLocaleString()}
                                </TableCell>
                                <TableCell className="py-2 text-xs text-right">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-5 w-5"
                                    onClick={() =>
                                      deleteSupplierPayment(
                                        order.id,
                                        supplier.id,
                                        p.id,
                                      )
                                    }
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </div>

                    {/* Extra Costs Column */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium text-sm flex items-center gap-2">
                          <Box className="h-4 w-4" /> Custos Extras
                        </h4>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 text-xs"
                          onClick={() => {
                            setActiveSupplierId(supplier.id)
                            setIsCostOpen(true)
                          }}
                        >
                          <Plus className="h-3 w-3 mr-1" /> Add
                        </Button>
                      </div>
                      <div className="rounded-md border bg-muted/20">
                        <Table>
                          <TableBody>
                            {supplier.extra_costs.length === 0 && (
                              <TableRow>
                                <TableCell className="text-center text-xs text-muted-foreground">
                                  Sem custos extras
                                </TableCell>
                              </TableRow>
                            )}
                            {supplier.extra_costs.map((c) => (
                              <TableRow key={c.id}>
                                <TableCell className="py-2 text-xs">
                                  {c.date || '-'}
                                </TableCell>
                                <TableCell className="py-2 text-xs">
                                  {c.label}
                                </TableCell>
                                <TableCell className="py-2 text-xs">
                                  {c.currency} {c.amount.toLocaleString()}
                                </TableCell>
                                <TableCell className="py-2 text-xs text-right">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-5 w-5"
                                    onClick={() =>
                                      deleteExtraCost(
                                        order.id,
                                        supplier.id,
                                        c.id,
                                      )
                                    }
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                      {totalExtra > 0 && (
                        <div className="text-right text-xs font-medium text-muted-foreground">
                          Total Extras: {supplier.currency}{' '}
                          {totalExtra.toLocaleString()}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end mt-4 pt-4 border-t">
                    <Button
                      variant="destructive"
                      size="sm"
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
            <DialogTitle>Registrar Pagamento</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Data</Label>
              <Input
                type="date"
                value={tempPayment.date}
                onChange={(e) =>
                  setTempPayment({ ...tempPayment, date: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Valor</Label>
              <Input
                type="number"
                value={tempPayment.amount}
                onChange={(e) =>
                  setTempPayment({ ...tempPayment, amount: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Observação</Label>
              <Input
                value={tempPayment.note}
                onChange={(e) =>
                  setTempPayment({ ...tempPayment, note: e.target.value })
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleAddPayment}>Confirmar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isCostOpen} onOpenChange={setIsCostOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Custo Extra</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Data do Custo</Label>
              <Input
                type="date"
                value={tempCost.date}
                onChange={(e) =>
                  setTempCost({ ...tempCost, date: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Descrição (Label)</Label>
              <Input
                placeholder="Ex: Frete, Embalagem"
                value={tempCost.label}
                onChange={(e) =>
                  setTempCost({ ...tempCost, label: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Valor</Label>
              <Input
                type="number"
                value={tempCost.amount}
                onChange={(e) =>
                  setTempCost({ ...tempCost, amount: e.target.value })
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleAddCost}>Confirmar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
