/* Ponto de entrada da aplicação.
 *
 * DESATIVADO em 22/08/2026 — ver src/DesativadoAviso.tsx para o porquê.
 * O app real da ONYX é o ONYX SCM (repositório miltonjuniorjr36-rgb/onyx-scm).
 * O App original continua em src/App.tsx, intacto: para religar, basta voltar
 * o import abaixo e repor as credenciais no .env. */
import { createRoot } from 'react-dom/client'
import DesativadoAviso from './DesativadoAviso.tsx'
import './main.css'

createRoot(document.getElementById('root')!).render(<DesativadoAviso />)
