/**
 * Tela única deste repositório desde 22/08/2026.
 *
 * Este app foi desativado. Ele nasceu no Skip ("Replicar Planilha Pedido"),
 * antes do ONYX SCM, e ficou ligado no MESMO banco de dados do sistema atual
 * (Supabase `ovbormkocovunjqboiey`) — com insert, update e delete na tabela
 * `orders`. Como o modelo de pedido daqui é bem menor (não conhece itens,
 * caixas, CBM, NCM, contêiner nem documentos), salvar um pedido por esta tela
 * escrevia por cima de um pedido real do ONYX SCM, e o delete apagava o pedido
 * inteiro.
 *
 * Decisão do Milton em 22/08/2026: desligar. O sistema é o ONYX SCM.
 *
 * O desligamento tem três camadas, de propósito — qualquer uma sozinha já
 * impede o acesso ao banco, e as três juntas cobrem o caso de alguém rodar uma
 * build antiga:
 *   1. `.env` sem credenciais
 *   2. `src/lib/supabase/client.ts` derruba qualquer chamada ao banco
 *   3. este aviso no lugar do app (`src/main.tsx`)
 */

export default function DesativadoAviso() {
  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        background: '#FFFFFF',
        color: '#1A1A1A',
        fontFamily:
          'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      }}
    >
      <div style={{ maxWidth: '460px', textAlign: 'center' }}>
        <div
          style={{
            width: '44px',
            height: '4px',
            background: '#D32F2F',
            borderRadius: '2px',
            margin: '0 auto 28px',
          }}
        />
        <h1
          style={{
            fontSize: '22px',
            fontWeight: 600,
            letterSpacing: '-0.01em',
            margin: '0 0 14px',
          }}
        >
          Este aplicativo foi desativado
        </h1>
        <p
          style={{
            fontSize: '15px',
            lineHeight: 1.6,
            color: '#52525B',
            margin: '0 0 10px',
          }}
        >
          Era uma versão antiga, anterior ao sistema atual, e estava ligada no
          mesmo banco de dados — o que podia alterar ou apagar pedidos de
          verdade.
        </p>
        <p style={{ fontSize: '15px', lineHeight: 1.6, color: '#52525B', margin: 0 }}>
          O sistema da ONYX é o <strong style={{ color: '#1A1A1A' }}>ONYX SCM</strong>.
        </p>
        <p
          style={{
            fontSize: '12px',
            color: '#A1A1AA',
            marginTop: '32px',
            letterSpacing: '0.02em',
          }}
        >
          Desativado em 22/08/2026
        </p>
      </div>
    </main>
  )
}
