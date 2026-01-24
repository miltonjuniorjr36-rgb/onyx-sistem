import { useLanguage } from '@/contexts/LanguageContext'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CatalogsTab } from '@/components/products/CatalogsTab'
import { QuotationsTab } from '@/components/products/QuotationsTab'

export default function ProductCategories() {
  const { t } = useLanguage()

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight">
          {t('products.title')}
        </h1>
        <p className="text-muted-foreground">{t('products.subtitle')}</p>
      </div>

      <Tabs defaultValue="catalogs" className="space-y-6">
        <TabsList>
          <TabsTrigger value="catalogs">
            {t('products.tabs.catalogs')}
          </TabsTrigger>
          <TabsTrigger value="quotations">
            {t('products.tabs.quotations')}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="catalogs" className="outline-none">
          <CatalogsTab />
        </TabsContent>
        <TabsContent value="quotations" className="outline-none">
          <QuotationsTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
