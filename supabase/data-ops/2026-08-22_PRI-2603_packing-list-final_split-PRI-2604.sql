-- ============================================================================
-- Operacao de dados (NAO e migracao de schema) — 22/08/2026
-- Projeto Supabase: ovbormkocovunjqboiey · tabela: public.orders
--
-- CONTEXTO
-- Pedido PRI-2603 (PRISMATIC / exportador RCW / FOB) foi criado com estimativas.
-- A packing list FINAL da RCW (invoice PRI-2603, 24-MAR-2026) mostrou que
-- embarcaram 568 caixas das 575 previstas: sobraram 7 caixas do item PR-2040
-- (350 pcs) que nao entraram no conteiner.
--
-- O QUE FOI FEITO
-- 1) PRI-2603 atualizado do estimado para o REAL da packing list
--    (quantidades, peso bruto/caixa, CBM/caixa, NCM, totais, status Shipped).
-- 2) Saldo de 7 caixas movido para um pedido novo PRI-2604 (interno 011),
--    ligado ao original pela coluna split_from — mesma dinamica ja usada em
--    BT-2601 -> BT-2601-B.
--
-- REGRAS COMBINADAS COM O MILTON
-- - Frete (1.500 RMB) e custo FOB (6.000 RMB) ficam INTEIROS no PRI-2603.
-- - PRI-2603 = Shipped · PRI-2604 = In Production.
-- - Sem dados de conteiner/navio/HBL/ETD/ETA ainda (packing list veio em branco).
-- - total_value = valor da mercadoria x 1,05 (comissao 5%) + custos extras.
--   Confere: 183.993,94 + 2.352,00 = 186.345,94 = valor original do PRI-2603.
--
-- REAL vs ESTIMADO (peso bruto por caixa)
--   PR-2040: 12,5 -> 16,0 kg  ·  PR-2095: 24 -> 22 kg  ·  PR-2096: 21 -> 22 kg
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. PRI-2603 — aplicar a packing list final
-- ---------------------------------------------------------------------------
update orders set
  items = $j$[
    {"id":"wpb9eb","qty":9650,"unit":"pcs","model":"PR-2040","hs_code":"8529.10.90","item_no":"1","carton_cbm":0.0656,"unit_price":6.4,"description":"Antena interna com base magnética e cabo de 5m","carton_weight_kg":16,"units_per_carton":50},
    {"id":"jod5j8","qty":1575,"unit":"pcs","model":"PR-2095","hs_code":"7323.99.00","item_no":"2","carton_cbm":0.1066,"unit_price":30.25,"description":"Varal vertical de chão com múltiplos níveis (dobrável)","carton_weight_kg":22,"units_per_carton":9},
    {"id":"jut7w1","qty":2000,"unit":"pcs","model":"PR-2096","hs_code":"7323.99.00","item_no":"3","carton_cbm":0.18265,"unit_price":32.2,"description":"Varal de chão dobrável tipo asa","carton_weight_kg":22,"units_per_carton":10}
  ]$j$::jsonb,
  total_cartons          = 568,
  total_cbm              = 67.84,
  total_gross_weight_kg  = 11338.00,   -- liquido real: 10.717,5 kg (sem coluna propria)
  total_value            = 183993.94,
  operational_status     = 'Shipped',
  notes                  = 'Packing list FINAL da RCW (invoice PRI-2603, 24-MAR-2026) aplicada em 22/08/2026: embarcaram 568 caixas · 13.225 pçs · 67,84 CBM · 11.338 kg bruto / 10.717,5 kg líquido. Sobraram 7 caixas de PR-2040 (350 pçs) que não entraram no contêiner → transferidas para o pedido PRI-2604. Pesos e cubagens por caixa atualizados do estimado para o real. Frete (1.500 RMB) e custo FOB (6.000 RMB) permanecem integralmente neste pedido.',
  updated_at             = now()
where id = 'da840b38-91f6-458e-a480-c162efb0c265';

-- ---------------------------------------------------------------------------
-- 2. PRI-2604 — pedido do saldo (7 caixas de PR-2040)
--    id gerado: b3138ee3-a531-4a38-af4f-270020f16b8e
-- ---------------------------------------------------------------------------
insert into orders (
  internal_id, customer_id, customer_name, invoice_no, order_date,
  total_value, currency, status, operational_status, workflow_status,
  fob_cost, fob_currency, incoterm, exporter, commission_rate, advance_percentage,
  inland_cost_rmb, bank_account_id, split_from,
  items, suppliers, customer_payments, extra_costs, documents, shipping_info,
  total_cartons, total_cbm, total_gross_weight_kg,
  total_paid_by_customer, total_paid_to_suppliers, total_extra_costs, profit,
  notes
) values (
  '011',
  'f96757ac-536c-4c51-b7eb-0edd4832a855',
  'PRISMATIC',
  'PRI-2604',
  '2026-03-24',                       -- mantida a data do pedido de origem
  2352.00,
  'RMB',
  'Pending Customer Payment',
  'In Production',
  'QUOTATION',
  0, 'RMB', 'FOB', 'RCW', 5.00, 30.00,
  0.00,
  'f3baee43-4b76-4811-8adb-a929930fc64f',
  'da840b38-91f6-458e-a480-c162efb0c265',
  $j$[{"id":"sld040","qty":350,"unit":"pcs","model":"PR-2040","hs_code":"8529.10.90","item_no":"1","carton_cbm":0.0656,"unit_price":6.4,"description":"Antena interna com base magnética e cabo de 5m","carton_weight_kg":16,"units_per_carton":50}]$j$::jsonb,
  '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '{}'::jsonb,
  7, 0.46, 112.00,
  0, 0, 0, 0,
  'Saldo (embarque parcial) do pedido PRI-2603 — 7 caixas de PR-2040 (350 pçs) que não entraram no contêiner do embarque de 24/03/2026. Criado em 22/08/2026 a partir da packing list final da RCW. Atenção: essas 350 pçs JÁ FORAM PAGAS à ANTENA FACTORY dentro do PRI-2603 (custo ~2.100 RMB a 6,00/pç), por isso este pedido nasce sem custo de fornecedor. Frete e FOB deste embarque a lançar quando embarcar.'
);

-- ---------------------------------------------------------------------------
-- 3. Conferencia (rodar depois; totais devem bater com os itens)
-- ---------------------------------------------------------------------------
-- select o.invoice_no, o.total_cartons, o.total_value,
--   (select sum(ceil((i->>'qty')::numeric/(i->>'units_per_carton')::numeric)) from jsonb_array_elements(o.items) i) as ctn_calc,
--   (select sum((i->>'qty')::numeric*(i->>'unit_price')::numeric) from jsonb_array_elements(o.items) i) as mercadoria
-- from orders o where o.invoice_no in ('PRI-2603','PRI-2604');
-- Resultado em 22/08/2026: 568 ctn / 183.993,94  e  7 ctn / 2.352,00  — OK.

-- ---------------------------------------------------------------------------
-- 4. ROLLBACK — restaura o PRI-2603 exatamente como estava e apaga o PRI-2604.
--    Estado anterior completo em: 2026-08-22_PRI-2603_backup.json
-- ---------------------------------------------------------------------------
-- delete from orders where id = 'b3138ee3-a531-4a38-af4f-270020f16b8e';
-- update orders set
--   items = $j$[
--     {"id":"wpb9eb","qty":10000,"unit":"pcs","model":"PR-2040","hs_code":"","item_no":"1","carton_cbm":0.066,"unit_price":6.4,"description":"Antena interna com base magnética e cabo de 5m","carton_weight_kg":12.5,"units_per_carton":50},
--     {"id":"jod5j8","qty":1575,"unit":"pcs","model":"PR-2095","hs_code":"","item_no":"2","carton_cbm":0.107,"unit_price":30.25,"description":"Varal vertical de chão com múltiplos níveis (dobrável)","carton_weight_kg":24,"units_per_carton":9},
--     {"id":"jut7w1","qty":2000,"unit":"pcs","model":"PR-2096","hs_code":"","item_no":"3","carton_cbm":0.181,"unit_price":32.2,"description":"Varal de chão dobrável tipo asa","carton_weight_kg":21,"units_per_carton":10}
--   ]$j$::jsonb,
--   total_cartons = 575, total_cbm = 68.13, total_gross_weight_kg = 10900.00,
--   total_value = 186345.94, operational_status = 'Ready to Ship', notes = ''
-- where id = 'da840b38-91f6-458e-a480-c162efb0c265';
