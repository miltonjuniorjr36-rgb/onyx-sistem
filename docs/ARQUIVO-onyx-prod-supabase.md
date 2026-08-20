> # ⛔ ARQUIVO — SISTEMA PAUSADO. NÃO É O SISTEMA DESTE REPOSITÓRIO.
>
> **Este documento descreve o `onyx-prod` (`ywabekbexcxhkcvmpdme`) — a plataforma de
> importação China→Brasil. O Milton PAUSOU esse sistema em 20/08/2026 e não vai
> dar continuidade nele.**
>
> **O sistema deste repositório é OUTRO: o ONYX System / ONYX SCM
> (`ovbormkocovunjqboiey`). Para trabalhar nele, leia o `CLAUDE.md` na raiz.**
>
> Este arquivo fica guardado só para consulta, caso um dia o `onyx-prod` volte.
> Nada aqui vale para o ONYX System — nem o esquema, nem as regras, nem a conta
> de imposto. Não use este documento como referência para escrever código aqui.

---

# CLAUDE.md — ONYX (importação) · Supabase `onyx-prod`

> Este arquivo é lido automaticamente no início de toda sessão. Ele existe para o Milton
> não precisar explicar o sistema de novo. Mantenha-o atualizado.
> **Nunca coloque senha, chave, token ou service_role aqui — este arquivo vai para o GitHub.**

---

## 0. ATENÇÃO ANTES DE QUALQUER COISA

### 0.1 São DOIS projetos Supabase. Não confunda.

| Projeto | Ref | O que é |
|---|---|---|
| **onyx-prod** | `ywabekbexcxhkcvmpdme` | **É ESTE.** Plataforma de importação China→Brasil (clientes com CNPJ). |
| `milton` | `ovbormkocovunjqboiey` | ONYX SCM — sistema **interno de exportação**. **NÃO TOCAR** salvo pedido explícito. |

Antes de qualquer consulta, confirme o ref com `get_project`. Já houve confusão entre os dois.

### 0.2 Este repositório NÃO é o código do onyx-prod

O repositório `miltonjuniorjr36-rgb/onyx-sistem` (onde este arquivo está) é uma app **React/Vite**
cujo `.env` aponta para `https://ovbormkocovunjqboiey.supabase.co` — ou seja, é o front do
**ONYX SCM (`milton`)**, não do `onyx-prod`. Não há nenhuma referência a `ywabekbexcxhkcvmpdme`
neste repositório, em nenhum branch.

O front do **onyx-prod** é um **site estático em HTML** (páginas `admin.html`, `pedido.html`),
publicado em `https://onyx-site-coral.vercel.app` — valor padrão da variável `PANEL_URL` nas
Edge Functions. **O repositório desse site ainda não foi localizado — pergunte ao Milton onde está.**
As 32 migrations existem registradas no banco, mas os arquivos `.sql` não estão em nenhum repo conhecido.

---

## 1. O que o sistema faz

Plataforma de **importação turnkey da China para o Brasil**, para empresas brasileiras (CNPJ).
A ONYX é o intermediário que compra, importa, nacionaliza e entrega com nota fiscal.

Fluxo desenhado no banco:

```
lead (landing)
   └─> cadastro (cria profile + empresa automaticamente)
         └─> busca no catálogo 1688 (via OTAPI, traduzido para PT)
               └─> COTAÇÃO (itens + frete + impostos = custo final "landed")
                     └─> PEDIDO
                           └─> PAGAMENTOS em 3 etapas
                                 └─> compra na China
                                       └─> armazém + QC (fotos)
                                             └─> embarque
                                                   └─> transporte internacional
                                                         └─> entrega confirmada
```

Em paralelo: **programa de afiliados** (cupom → desconto para o cliente + cashback para o afiliado)
e **notificações por WhatsApp** a cada mudança de status.

### Leitura alternativa considerada
Poderia ser apenas uma ferramenta interna de back-office (o admin faz tudo pelo cliente).
Há sinais disso: quase toda política de escrita exige `is_admin()`, e há só 5 usuários (2 admins).
**Mas a leitura mais provável é a de plataforma para o cliente final**, porque existem:
tabela `leads` alimentada por landing page pública, papel `cliente` como padrão no cadastro,
RLS por dono (cada empresa só vê o que é dela), página pública de acompanhamento
(`/pedido.html?id=`), templates de WhatsApp escritos na 2ª pessoa para o cliente, e
`pre_request_guard` que bloqueia usuário banido. Isso é produto voltado ao cliente,
em fase piloto — a parte "admin-pesada" é o back-office do mesmo produto.

---

## 2. Mapa das tabelas (schema `public`, 24 tabelas)

### Núcleo — identidade e empresa
| Tabela | Papel |
|---|---|
| `profiles` | 1‑para‑1 com `auth.users`. Campo `papel`: `cliente` \| `admin` \| `despachante` \| `afiliado`. |
| `empresas` | CNPJ do cliente. `owner_id → auth.users`. **É a raiz de todo o RLS.** `status_radar`: pendente/em_habilitacao/habilitado. |
| `enderecos` | `empresa_id`, tipo `fiscal` \| `entrega`. |

### Cotação e pedido
| Tabela | Papel |
|---|---|
| `cotacoes` | Cabeçalho com todos os valores calculados (ver §5). Status: rascunho, em_cotacao, aguardando_pagamento, aprovada, cancelada. |
| `cotacao_itens` | Itens. `preco_cny` = preço no 1688; `preco_unit` = mesmo preço **em USD**. `produto_id → produtos`. |
| `pedidos` | Nasce de uma cotação. Status: rascunho → em_cotacao → aguardando_pagamento → compra_andamento → compra_concluida → armazem_qc → embarcado → transporte_internacional → entrega_confirmada. |
| `pagamentos` | `etapa` 1, 2 ou 3. Status pendente/pago/falhou. |

### Pós-venda
| Tabela | Papel |
|---|---|
| `qc_fotos` | Fotos da conferência no armazém. |
| `documentos` | proforma / packing_list / invoice / outro. |
| `rastreio_eventos` | Timeline de transporte. |
| `mensagens` | Chat por pedido. |
| `notificacoes` | Log de WhatsApp enviado (ou só registrado). |

### Catálogo e produto
| Tabela | Papel |
|---|---|
| `produtos` | Registro interno de produto 1688: `preco_cny`, CBM, peso, MOQ, NCM, **`fornecedor_nome`/`fornecedor_contato`**. É a tabela usada pelas cotações. |
| `catalogo_produtos` | Vitrine curada (títulos PT/ZH, faixas de preço, variações, `fornecedor_visivel`). **Concorre com `produtos` — duas tabelas para a mesma coisa.** |
| `catalogo_cache` | Cache das respostas da OTAPI. Só service_role. |
| `fornecedores` | Cadastro de fornecedor. Nunca usada. |

### Motor de imposto (tabelas de referência, leitura pública)
| Tabela | Papel |
|---|---|
| `ncm_aliquotas` | 22 NCMs com `ii`, `ipi`, `pis` (2,10), `cofins` (9,65). Inclui `0000.00` = genérico (II 18 / IPI 5). |
| `uf_icms` | 27 UFs com alíquota de ICMS. |
| `cambio_dia` | **Linha única** (`CHECK id = 1`). USD→BRL. |

### Afiliados
| Tabela | Papel |
|---|---|
| `afiliados` | `cupom` único, `percentual_desconto` (cliente), `percentual_cashback` (afiliado), `saldo`, `total_indicado`. |
| `afiliado_pagamentos` | Repasses ao afiliado. |

### Operacional
| Tabela | Papel |
|---|---|
| `leads` | Landing page. Única tabela com INSERT público. |
| `app_logs` | Logs do front, gravados pela Edge Function `log-ingest`. |
| `rate_limit` | Contador por chave, usado por `rl_hit()`. Só service_role. |

### Chaves estrangeiras — o formato do RLS
Quase tudo pendura em `empresas.owner_id`:
```
auth.users ─< empresas ─< cotacoes ─< cotacao_itens
                  │            └─< pedidos ─< pagamentos, documentos, qc_fotos,
                  │                            rastreio_eventos, mensagens, notificacoes
                  └─< enderecos
afiliados ─< afiliado_pagamentos ;  afiliados ─< cotacoes/pedidos (afiliado_id)
```

---

## 3. Funções, gatilhos e rotinas

### Funções no banco
| Função | O que faz |
|---|---|
| `is_admin()` | Base de quase toda política. **Não é executável pelo `anon`** (ver §6). |
| `handle_new_user()` | Trigger em `auth.users`: cria `profiles` e, se veio `razao_social` no cadastro, cria `empresas`. |
| `pre_request_guard()` | Roda antes de **toda** requisição PostgREST (`pgrst.db_pre_request`). Barra usuário banido. |
| `admin_listar_usuarios()` | Lista usuários + empresa + contagens. Barra não-admin. |
| `admin_set_papel()` / `admin_set_acesso()` | Muda papel / bane usuário (e apaga sessões e refresh tokens). Protege o último admin. |
| `admin_cotacao_contato()` | Devolve nome/telefone/e-mail do dono da cotação, só para admin. |
| `cambio_hoje()` | Busca USD‑BRL na awesomeapi via extensão `http`, no máximo 1×/hora. Em erro, mantém o valor anterior. |
| `cambio_sync(p)` | Aceita cotação vinda do navegador se estiver entre 3 e 9 e o cache tiver +60min. |
| `cupom_afiliado(p_cupom)` | Resolve cupom → id do afiliado. |
| `rl_hit(k,max,janela)` | Rate limit. **Falha aberto** (erro ⇒ libera). |
| `contar_indicado()` | Trigger AFTER INSERT em `pedidos`: soma 1 em `afiliados.total_indicado`. |
| `creditar_cashback()` | Trigger AFTER UPDATE em `pagamentos`: quando etapa 1 vira `pago`, credita `subtotal_produto × percentual_cashback / 100` no saldo do afiliado. |

### pg_cron (3 rotinas ativas)
| Horário | Comando |
|---|---|
| 03:17 | apaga `catalogo_cache` com mais de 7 dias |
| 03:22 | apaga `app_logs` com mais de 30 dias |
| a cada 30 min | apaga `rate_limit` expirado |

### Extensões
`http` (usada pelo câmbio), `pg_cron`, `pgcrypto`, `uuid-ossp`, `pg_stat_statements`, `supabase_vault`.

---

## 4. Edge Functions (11 no ar)

| Função | JWT | Papel |
|---|---|---|
| `catalogo-buscar` | sim | Busca na OTAPI. Traduz PT→EN (com dicionário manual), busca, traduz títulos EN→PT. Cache 6h. Rate limit 80/min por IP. |
| `catalogo-produto` | sim | Detalhe do produto: preço, faixas por quantidade, SKUs/variações, atributos, embalagem, vídeos, relacionados, imagens da descrição. Cache 24h. Rate limit 60/min por IP. |
| `catalogo-imagem` | sim | Proxy/cache de imagem. |
| `notificar-whatsapp` | sim | **Só admin.** Envia mensagem de mudança de status do pedido e registra em `notificacoes`. |
| `notificar-cotacao` | sim | Avisa os admins que entrou cotação nova. |
| `log-ingest` | **não** | Recebe logs do navegador, mascara dados sensíveis, grava em `app_logs`. |
| `otapi-teste`, `otapi-rest-teste`, `otapi-diag`, `tmp-cats`, `tmp-fvprobe` | sim | **Sobras de teste em produção.** Candidatas a remoção. |

Provedores de WhatsApp suportados: `meta`, `twilio` ou `generic` (URL própria), escolhidos por
variável de ambiente. Se não houver provedor configurado, a função registra a notificação com
estado `registrado` e não envia nada — modo "teste".

---

## 5. A conta do custo final (landed cost)

**Onde vive:** não existe no banco. Nenhuma função Postgres calcula isso. O banco só **guarda o
resultado**. O cálculo está no front (site estático não localizado). A fórmula abaixo foi
**reconstruída a partir dos dados gravados** e bate com precisão exata nas duas cotações precificadas.

### Moedas
- `preco_cny` → preço no 1688, em yuan.
- `cambio_cny` → **quantos CNY valem 1 USD** (ex.: 6,8177).
- `preco_unit` e `subtotal_produto` → **em USD** (= CNY ÷ `cambio_cny`).
- `cambio` → **quantos BRL valem 1 USD** (ex.: 5,1924).
- `frete_estimado`, `frete_domestico`, `inland_cn`, `comissao_valor` → USD.
- `frete_rodoviario`, `impostos_estimados`, `total_landed` → **BRL**.

### Passo a passo
```
1) subtotal_produto (USD) = Σ (qtd × preco_cny) ÷ cambio_cny
2) comissao_valor  (USD) = subtotal_produto × comissao_pct / 100
3) BASE DE IMPOSTO (BRL) = (subtotal_produto + frete_estimado) × cambio
      ⚠ frete_domestico e inland_cn NÃO entram na base
4) II     = BASE × ii%
   IPI    = (BASE + II) × ipi%
   PIS    = BASE × pis%
   COFINS = BASE × cofins%
   ICMS   = ((BASE + II + IPI + PIS + COFINS) ÷ (1 − icms%)) × icms%     ← "por dentro"
   impostos_estimados = II + IPI + PIS + COFINS + ICMS
5) total_landed (BRL) =
      (subtotal_produto + frete_estimado + frete_domestico + inland_cn + comissao_valor) × cambio
      + impostos_estimados
      + frete_rodoviario
```

Fretes são por metro cúbico: internacional ≈ USD 200/m³, doméstico China ≈ USD 20/m³,
inland ≈ USD 20/m³. O rodoviário no Brasil parece tabelado por UF (SP 600, SC 800), não por m³.

### Exemplo real — cotação `3640dcd9` (aprovada, SP, 3,5 m³, NCM `0000.00`)
| Item | Valor |
|---|---|
| Produtos | 8.917,96 USD |
| Frete internacional | 700,00 USD |
| **Base de imposto** | (8.917,96 + 700) × 5,1924 = **R$ 49.940,31** |
| II 18% | R$ 8.989,26 |
| IPI 5% sobre (base+II) | R$ 2.946,48 |
| PIS 2,10% | R$ 1.048,75 |
| COFINS 9,65% | R$ 4.819,24 |
| ICMS 18% por dentro | R$ 14.870,64 |
| **Impostos** | **R$ 32.674,36** (gravado: 32.674,36388836769 ✔) |
| Mercadoria+fretes+comissão em BRL | R$ 54.834,76 |
| Frete rodoviário | R$ 600,00 |
| **TOTAL** | **R$ 88.109,12** (gravado: 88.109,12080099218 ✔) |

### Problemas conhecidos do cálculo
1. **NCM genérico**: as duas cotações usam `0000.00`. As 22 classificações reais não estão sendo aplicadas.
2. **Base subestimada**: `frete_domestico` e `inland_cn` entram no total mas ficam fora da base de imposto. Em DI real, custo até o porto compõe o valor aduaneiro.
3. **Faltam despesas aduaneiras** na base do ICMS: AFRMM, taxa Siscomex, armazenagem, honorários. Todos puxariam o imposto para cima.
4. `decl_pct` e `imposto_pct` existem em `cotacoes` (migration `cotacoes_add_decl_imposto_pct`) e estão **NULL em todas as linhas** — recurso começado e não terminado.
5. Como o cálculo está só no front, **qualquer tela que recalcule duplica a fórmula**. Não foi possível confirmar se está em um lugar só — o código não foi localizado.

---

## 6. Estado real da segurança

> Testado em 20/08/2026 assumindo os papéis `anon` e `authenticated` dentro do banco — que é
> exatamente o que o PostgREST faz. **Não foi possível testar por HTTP/curl**: a política de rede
> desta sessão bloqueia `*.supabase.co` (403 no proxy). Escritas **não** foram testadas — só análise.

### Leitura anônima (sem login)
| Resultado | Tabelas |
|---|---|
| **Lê de verdade** (`USING (true)`) | `ncm_aliquotas` (22), `uf_icms` (27), `cambio_dia` (1) — tabelas de referência, risco baixo |
| **Erro 42501** "permission denied for function is_admin" | todas as demais |

O erro acontece porque as políticas chamam `is_admin()`, e `anon` **não tem permissão de executar
essa função**. O dado fica protegido, mas a requisição **quebra com erro** em vez de devolver lista vazia.
**Consequência prática: qualquer vitrine pública quebra para visitante deslogado.**

### Leitura por cliente logado — testado com um usuário real
Isolamento funciona: viu **só** 1 empresa, 1 cotação, 4 itens e o próprio perfil.
Não enxergou dados de outro cliente, nem `leads`, nem `afiliados`, nem `app_logs`, nem `notificacoes`.

### ⚠ Problemas reais encontrados

1. **Bucket `documentos` vaza entre clientes — CONFIRMADO por teste.**
   A política `documentos_auth_read` é `bucket_id = 'documentos'`, sem amarrar ao dono.
   Simulei um cliente que não possui nenhum documento: **ele enxerga o arquivo do bucket**.
   Proforma e invoice de um cliente ficam legíveis por qualquer outro cliente logado.
   *O linter do Supabase NÃO acusa isso.*

2. **Bucket `qc-fotos` é PÚBLICO.** Qualquer pessoa com o link vê as fotos de QC, sem login.

3. **`produtos` expõe seu custo e seu fornecedor a qualquer cliente logado.**
   `produtos_select` é `USING (ativo OR is_admin())`, e a tabela tem `preco_cny` (seu custo de compra),
   `fornecedor_nome` e `fornecedor_contato`. 9 produtos ativos hoje.
   (`catalogo_produtos` tem `fornecedor_visivel` — a intenção de esconder existia.)

4. **`cambio_sync(p)` é executável pelo `anon` e escreve.** Um anônimo pode fixar a cotação do dólar
   (faixa 3–9, 1×/hora) que alimenta **todas** as cotações. Não testado (é escrita).

5. **`log-ingest` está sem JWT (`verify_jwt=false`) e sem rate limit.** Qualquer um pode inundar
   `app_logs`. O mascaramento de dados sensíveis é bom; o problema é volume/custo.

6. **`admin_set_papel`, `admin_set_acesso` e `admin_listar_usuarios` têm EXECUTE concedido ao `anon`.**
   Testei `admin_listar_usuarios()` como anônimo: **barrou** com "Acesso negado: apenas administradores."
   A guarda interna funciona, mas o GRANT é superfície desnecessária.

7. **Proteção contra senha vazada (HaveIBeenPwned) desligada** no Auth.

### Fechado e correto
- `catalogo_cache` e `rate_limit`: RLS ligado, zero políticas ⇒ só service_role. É o desenho certo.
- `leads`: INSERT liberado para anon/authenticated (formulário público), leitura só admin. Correto.
- `pre_request_guard` ativo em `pgrst.db_pre_request` — usuário banido é barrado em toda requisição.
- Chave da OTAPI e service_role nunca chegam ao navegador.

---

## 7. A parte da OTAPI (catálogo 1688)

### Como funciona hoje
```
navegador ──> Edge Function (catalogo-buscar / catalogo-produto)
                │  1. rl_hit()  → rate limit por IP  [service_role]
                │  2. catalogo_cache → tem? devolve   [service_role]
                │  3. otapi.net/service-json + rest.otapi.net   (chave no header/query)
                │  4. translate.googleapis.com  → traduz para PT
                │  5. grava em catalogo_cache
                └─> JSON normalizado
```

- A chave da OTAPI fica na variável de ambiente **`api1688`** da Edge Function. **Nunca sai do servidor** — o navegador só fala com a Edge Function. Isso está correto.
- O acesso ao `catalogo_cache` é feito com a service_role dentro da função, e a tabela não tem política nenhuma — portanto ninguém alcança o cache pela API pública. O comentário na tabela está correto.
- **Ressalva sobre `verify_jwt=true`**: a chave `anon` já é um JWT válido. Ou seja, `verify_jwt` garante que a chamada veio com uma chave do projeto, **não** que veio de um usuário logado. A proteção real contra abuso é o `rl_hit` — que **falha aberto**: qualquer erro ao consultar o rate limit libera a requisição.

### Se a OTAPI cair
1. Enquanto houver cache válido (6h busca / 24h produto), o catálogo continua respondendo.
2. Passado isso, a função devolve `{ok:false, error:...}` e **não há plano B** — não cai para `catalogo_produtos` nem para `produtos`. O catálogo simplesmente não mostra nada.
3. Agrava: `catalogo_cache` está **com 0 linhas hoje** (o cron de 7 dias já limpou tudo). Não há colchão nenhum neste momento.
4. Há uma segunda dependência externa sem plano B: o endpoint não oficial do Google Tradutor. Se ele bloquear, os títulos voltam em chinês/inglês (isso degrada, não quebra).

---

## 8. Estado real dos dados (contagem verdadeira, 20/08/2026)

> **Armadilha registrada:** `pg_class.reltuples` mente. `catalogo_cache` aparece com **27** na
> estimativa e tem **0** de verdade; 15 tabelas aparecem com `-1` (nunca passaram por ANALYZE).
> **Sempre use `select count(*)`.**

| Tabela | Linhas | Tabela | Linhas |
|---|---|---|---|
| uf_icms | 27 | afiliados | 1 |
| ncm_aliquotas | 22 | cambio_dia | 1 |
| cotacao_itens | 10 | enderecos | 1 |
| produtos | 9 | pagamentos | 1 |
| catalogo_produtos | 6 | pedidos | 1 |
| empresas | 5 | **todas as demais** | **0** |
| profiles | 5 | | |
| cotacoes | 4 | | |
| leads | 2 | | |

Zeradas: `afiliado_pagamentos`, `app_logs`, `catalogo_cache`, `documentos`, `fornecedores`,
`mensagens`, `notificacoes`, `qc_fotos`, `rastreio_eventos`, `rate_limit`.

Storage: `qc-fotos` 2 arquivos, `documentos` 1 arquivo (**sem linha correspondente na tabela
`documentos` — órfão**), `busca-imagens` 1, `deploytmp` 0.

Auth: 5 usuários (2 admins, 3 clientes). **Último login: 25/06/2026.** O sistema está parado desde então.

---

## 9. O que está pronto e o que está pela metade

### Funciona
- Cadastro → cria perfil e empresa automaticamente.
- Cotação com itens e cálculo completo de custo final (2 das 4 cotações totalmente precificadas).
- Tabelas de NCM, ICMS e câmbio populadas.
- Catálogo 1688 via OTAPI com cache, rate limit e tradução.
- Gestão de usuários pelo admin (listar, trocar papel, bloquear com revogação de sessão).
- Bloqueio de usuário banido em toda requisição.
- Faxina automática por pg_cron.

### Começou e parou
| O quê | Evidência |
|---|---|
| **Todo o pós-pagamento** | 1 pedido travado em `aguardando_pagamento`, 1 pagamento `pendente`. `qc_fotos`, `documentos`, `rastreio_eventos`, `mensagens` = 0. Nenhum pedido passou de "aguardando pagamento". |
| **WhatsApp** | `notificacoes` = 0. As duas funções nunca gravaram nada ⇒ nunca rodaram com sucesso. Provedor provavelmente não configurado. |
| **Vitrine curada** | `catalogo_produtos`: 6 linhas, **todas com `ativo = false`**. Ninguém vê nada. E anônimo nem consegue ler (erro do `is_admin`). |
| **Duas tabelas de produto** | `produtos` (9, usada nas cotações) × `catalogo_produtos` (6, inativas). Decidir qual é a oficial. |
| **Afiliados** | Cupom `MILTON1` existe com `user_id` NULL. `cupom_afiliado()` filtra por `user_id <> auth.uid()` — com NULL a comparação dá NULL e **a linha nunca é retornada**. Suspeita forte de que o cupom nunca valida. *Não testado — precisa de teste com login.* |
| **Cashback** | Trigger correto, mas depende de pagamento etapa 1 virar `pago`. Nunca aconteceu. Saldo 0, indicados 0. |
| **`fornecedores`** | Tabela criada, nunca usada, sem tela. |
| **`app_logs`** | `log-ingest` no ar, tabela vazia. |
| **`decl_pct` / `imposto_pct`** | Colunas criadas por migration, NULL em tudo. |
| **Status `nacionalizacao`** | Existe template de WhatsApp para ele, mas **não está na lista de status permitidos** de `pedidos`. Essa mensagem nunca pode ser disparada. |
| **Câmbio automático** | `cambio_hoje()` busca por HTTP, mas o valor gravado tem `fonte = 'navegador'` (veio de `cambio_sync`). A busca automática não está sendo a fonte real. |
| **Sobras em produção** | Edge Functions `otapi-teste`, `otapi-rest-teste`, `otapi-diag`, `tmp-cats`, `tmp-fvprobe`; bucket `deploytmp`. |

---

## 10. Como trabalhar com o Milton

- **Fale português.** Ele é dono do negócio, não desenvolvedor. Explique de forma didática, sem jargão.
- **Nunca publique nada sem aprovação — a cada vez.** Commit local pode; `git push`, deploy de Edge Function, migration e publicação exigem "sim" explícito naquele momento.
- **Mudança de RLS: mostre o SQL antes.** Ligar RLS sem política trava o app.
- **Alteração de dado: pergunte antes**, mesmo parecendo óbvia.
- **Verifique antes de afirmar.** Se não testou, diga que não testou.
- **Ao errar, corrija direto e siga** — sem rodeio, sem se desculpar demais.
- Antes de consultar, **confirme que está no `ywabekbexcxhkcvmpdme`**.

### Armadilhas já conhecidas (não caia de novo)
1. `reltuples` / contagem do painel mente. Use `count(*)`.
2. RLS ligado ≠ protegido. Leia a política; `USING (true)` é aberto. E política em tabela não cobre **Storage** — Storage tem políticas próprias em `storage.objects`.
3. O linter do Supabase fica em cache e **não pegou** o vazamento do bucket `documentos`.
4. Este repositório aponta para o **outro** projeto Supabase.
5. `anon` não executa `is_admin()` ⇒ leitura anônima em tabela com essa política **dá erro**, não lista vazia.
6. Nesta sessão o proxy bloqueia `*.supabase.co`; para testar RLS de fora, use outro ambiente, ou simule os papéis dentro do banco com `set local role`.

---

## 11. Pendências abertas

- [ ] **Onde está o repositório do front do onyx-prod** (site estático com `admin.html`/`pedido.html`)? E os arquivos das migrations?
- [ ] Corrigir a política do bucket `documentos` (vazamento entre clientes) — **precisa de aprovação e do SQL revisado antes**.
- [ ] Decidir se `qc-fotos` deve continuar público.
- [ ] Decidir se `produtos` pode continuar expondo custo e fornecedor a cliente logado.
- [ ] Decidir entre `produtos` e `catalogo_produtos`.
- [ ] Testar o cupom de afiliado com `user_id` nulo.
- [ ] Remover sobras (`tmp-*`, `otapi-*teste`, `otapi-diag`, bucket `deploytmp`).
- [ ] Aplicar NCM real nas cotações em vez de `0000.00`.
- [ ] Decidir se AFRMM/Siscomex/despesas entram na conta.
