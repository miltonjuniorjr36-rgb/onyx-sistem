// DESATIVADO em 22/08/2026 — ver src/DesativadoAviso.tsx.
//
// Este arquivo era gerado pelo Skip e criava um cliente Supabase apontando
// para o MESMO banco do ONYX SCM. As telas daqui fazem insert, update e delete
// na tabela `orders`, com um modelo de pedido bem menor que o do sistema atual
// (sem itens, caixas, CBM, NCM, contêiner nem documentos) — salvar por aqui
// escrevia por cima de um pedido real, e apagar apagava de verdade.
//
// Em vez de um cliente que conecta, exportamos um objeto que derruba QUALQUER
// uso com uma mensagem clara. Assim, se sobrar uma tela antiga chamando o
// banco, o erro aparece na hora e diz o que fazer, em vez de a chamada sair
// silenciosamente. Se o Skip regerar este arquivo, o `.env` vazio e o
// `src/main.tsx` continuam bloqueando o acesso.
//
// Para religar (não é a intenção): repor as credenciais no .env e restaurar
// este arquivo do histórico do git.

const MOTIVO =
  'Este aplicativo foi desativado em 22/08/2026 e não acessa mais o banco de dados. ' +
  'O sistema da ONYX é o ONYX SCM (repositório miltonjuniorjr36-rgb/onyx-scm).'

function bloqueado(): never {
  throw new Error(MOTIVO)
}

/** Qualquer propriedade lida ou método chamado neste objeto lança o erro. */
export const supabase: any = new Proxy(
  {},
  {
    get: bloqueado,
    apply: bloqueado,
    set: bloqueado,
  },
)
