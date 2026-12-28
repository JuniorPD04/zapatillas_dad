# Skills y fuentes

Se inspeccionaron habilidades disponibles y las fuentes oficiales antes de instalar. No se ejecutaron
scripts contenidos en skills descargadas ni se concedió acceso a credenciales del negocio.

| Skill                            | Procedencia                         | Uso y estado                                                                                                                                              |
| -------------------------------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| find-skills                      | Skill local disponible              | Descubrimiento y revisión de procedencia; se consultó skills.sh y se prefirieron proveedores oficiales.                                                   |
| skill-installer                  | Codex, preinstalada                 | Se inspeccionó su mecanismo oficial. Sus helpers requieren Python; el equipo tiene lanzador sin intérprete, por lo que no se pudo usar ese instalador.    |
| supabase-postgres-best-practices | supabase/agent-skills               | Instalada en .agents/skills mediante la CLI recomendada por Supabase. Revisadas reglas de RLS, privilegios, índices y orden de bloqueos.                  |
| vercel-react-best-practices      | vercel-labs/agent-skills            | Instalada en .agents/skills. Lecturas independientes paralelas, datos derivados y carga diferida de gráficos.                                             |
| security-best-practices          | openai/skills, documentación remota | Consultadas guía y referencia React/TypeScript para revisión de frontend y secretos; no instalada globalmente.                                            |
| playwright                       | openai/skills, documentación remota | Consultada. El proyecto utiliza @playwright/test porque Instrucciones.md exige pruebas E2E versionadas. No se requiere el wrapper Bash de CLI en Windows. |
| cloudflare-deploy                | openai/skills, documentación remota | Consultada para elegir producto y separar autenticación CLI de publicación; no se ha desplegado.                                                          |
| plugin-management                | Plugin oficial preinstalado         | Se buscó la integración Supabase y se confirmó su existencia. No se conectaron cuentas ni se instalaron plugins sin necesidad.                            |

La skill local design-taste-frontend fue inspeccionada pero su alcance excluye dashboards y flujos de
producto: no se impusieron sus reglas de landing al sistema. No se encontró en el catálogo local una
skill PWA específica necesaria; se aplicó documentación de VitePWA/Workbox y estándares de manifest.

Instalación ejecutada, con ámbito del proyecto y copia de archivos de texto:

```powershell
npx.cmd --yes skills add supabase/agent-skills --skill supabase-postgres-best-practices --agent codex --project --yes --copy --audit --no-telemetry
npx.cmd --yes skills add vercel-labs/agent-skills --skill vercel-react-best-practices --agent codex --project --yes --copy --audit --no-telemetry
```

La CLI informó Gen Safe y Socket 0 alertas para ambas; Snyk clasificó Supabase Medium (1 aviso) y React
Low. Estas clasificaciones no garantizan seguridad. Se revisaron las instrucciones usadas y no se ejecutan
scripts de las skills ni se conceden accesos adicionales. skills-lock.json registra la procedencia para
revisión/reinstalación. Disponibles en próximos turnos; sus guías se leyeron durante esta implementación.

Fuentes: [skills Supabase](https://supabase.com/docs/guides/ai-tools/ai-skills),
[React de Vercel](https://github.com/vercel-labs/agent-skills),
[skills Codex](https://github.com/openai/skills).
