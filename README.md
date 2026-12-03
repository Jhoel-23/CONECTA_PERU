# Conecta Perú | SUNARP + FarmaCorp

Portal integrado de servicios digitales desarrollado como proyecto académico de Sistemas de Información Gerencial (S16). Permite acceder a servicios registrales y a una farmacia virtual mediante una identidad centralizada, con permisos independientes por entidad.

> Proyecto académico no oficial. Los pagos son simulados; no se realizan cargos bancarios ni dispensación real de medicamentos. Utilizar únicamente datos ficticios en las pruebas públicas.

## Funcionalidades

- Inicio de sesión unificado y detección automática de entidades y roles.
- Registro desde el portal global con acceso de cliente a SUNARP y FarmaCorp; registro independiente con acceso a la entidad correspondiente.
- Dashboard CRM, servicios autorizados, resumen operativo y perfil de usuario.
- Gestión de nombre, DNI y contraseña según las reglas de la cuenta.
- SUNARP: solicitudes, citas, seguimiento, pagos simulados y comprobantes.
- FarmaCorp: catálogo, carrito, pedidos, seguimiento y pagos de demostración.

## Arquitectura y tecnologías

| Componente | Tecnología / plataforma |
| --- | --- |
| Frontend | HTML, CSS, JavaScript, React y Vite; Vercel |
| Backend | Node.js y Express; Render |
| Base de datos | PostgreSQL; Neon, esquema `public` |
| Seguridad | Autenticación centralizada, sesiones y roles por entidad |
| Código fuente | GitHub |

Vercel sirve las interfaces del portal, SUNARP y FarmaCorp. Las solicitudes `/api/*` se reenvían a Render, que aplica las reglas de negocio y se conecta a Neon. Las URL se configuran mediante variables de entorno, sin editar el código fuente al cambiar de servidor.

- Portal web: [Conecta Perú](https://conectaperu-frontend.vercel.app)
- Backend: [Panel técnico Render](https://conecta-peru.onrender.com)
- API: [Estado del servicio](https://conecta-peru.onrender.com/api/salud)

## 1. Requisitos para instalar en otra computadora

- [Node.js 22 LTS](https://nodejs.org/) (22.12 o superior dentro de la serie 22), incluye npm.
- [Git](https://git-scm.com/) o [GitHub Desktop](https://desktop.github.com/).
- [Visual Studio Code](https://code.visualstudio.com/), recomendado.
- Conexión a Internet y acceso autorizado a la base de datos Neon existente.

Verificar desde PowerShell:

```powershell
node -v
npm -v
```

## 2. Descargar el proyecto

Clonar el repositorio actualizado:

```powershell
git clone https://github.com/Jhoel-23/CONECTA_PERU.git
cd CONECTA_PERU
```

También se puede usar **GitHub Desktop → File → Clone repository**, o descargar **Code → Download ZIP**, descomprimirlo y abrir la carpeta que contiene `backend`, `frontend` y `package.json` en Visual Studio Code.

Si se traslada una copia local, copiar el proyecto con todos los cambios y fotografías. No es necesario copiar `node_modules`, `dist` ni `.vercel`. Las dependencias y los archivos compilados se regeneran. Transferir el `.env` por un medio privado, nunca a GitHub.

## 3. Configurar la base de datos Neon

Desde la raíz del proyecto, crear el archivo local de configuración:

```powershell
Copy-Item backend/.env.example backend/.env
```

Si `backend/.env` ya existe, conservarlo y editarlo en lugar de sobrescribirlo. Abrir `backend/.env` y configurar:

```dotenv
DATABASE_URL=TU_CADENA_PRIVADA_DE_CONEXION_NEON
DB_SSL=true
PORT=3002
NODE_ENV=development
PUBLIC_ORIGIN=http://localhost:3002
API_ONLY=false
PAGOS_SIMULADOS=true
SIMULADOR_PAGOS=true
PAGOS_MODO=pruebas
NEON_RAMA=desarrollo
DB_RAMA=desarrollo
```

Sustituir `DATABASE_URL` por la cadena de conexión que entrega Neon para la base y rama autorizadas. Los valores `desarrollo` corresponden a un entorno de prueba; estas etiquetas no cambian la rama de Neon por sí solas: la conexión debe apuntar realmente a la rama elegida.

Para conservar los registros al cambiar de PC, usar la misma base de datos autorizada. No crear otra base ni ejecutar `npm run db:init` sobre la base existente. La instalación de dependencias no requiere importar los datos nuevamente.

## 4. Instalar y ejecutar localmente

Abrir la terminal de VS Code en la **raíz** del proyecto (`CONECTA_PERU`). Ejecutar en este orden:

```powershell
npm run instalar
npm run build
npm run db:check
npm run dev
```

- `instalar`: instala dependencias del backend y de los dos frontend.
- `build`: compila SUNARP y FarmaCorp para el servidor local.
- `db:check`: comprueba la conexión y estructura disponible en Neon.
- `dev`: inicia el servidor de desarrollo.

Si la copia no tiene el script `dev` en el `package.json` raíz, utilizar `npm --prefix backend run dev` como último comando. No utilizar el build de `frontend/` para esta instalación local: ese comando es el del despliegue Vercel y requiere `API_URL`.

Abrir en el navegador:

| Servicio | Dirección local |
| --- | --- |
| Portal global | http://localhost:3002/ |
| SUNARP | http://localhost:3002/sunarp/ |
| FarmaCorp | http://localhost:3002/farmacia/ |
| Estado API | http://localhost:3002/api/salud |

Para detener el servidor, presionar `Ctrl + C`. En ejecuciones posteriores basta con `npm run dev` (o el comando alternativo); repetir la instalación si cambian las dependencias y la compilación si cambian los frontend de SUNARP o FarmaCorp.

## 5. Publicación en Render (backend)

Crear o vincular un **Web Service** al repositorio GitHub, rama `main`.

| Campo | Valor |
| --- | --- |
| Root Directory | `backend` |
| Runtime | Node |
| Build Command | `npm ci --omit=dev` |
| Start Command | `npm start` |
| Health Check Path | `/api/salud` |
| Auto-Deploy | On Commit |

En **Environment**, configurar las variables privadas del servidor. Ejemplo para un despliegue académico con base de datos de demostración:

```dotenv
DATABASE_URL=TU_CADENA_PRIVADA_DE_CONEXION_NEON
DB_SSL=true
NODE_ENV=production
NODE_VERSION=22
API_ONLY=true
PUBLIC_ORIGIN=https://TU-SERVICIO.onrender.com
PUBLIC_ORIGINS=https://TU-PROYECTO.vercel.app
FRONTEND_URL=https://TU-PROYECTO.vercel.app
PAGOS_SIMULADOS=true
SIMULADOR_PAGOS=true
PAGOS_MODO=pruebas
NEON_RAMA=production
DB_RAMA=production
```

Reemplazar los dominios y las etiquetas de rama por los valores del despliegue. No agregar `PORT=3002` en Render: la plataforma asigna el puerto. Los pagos simulados deben habilitarse solo con datos y cuentas de demostración. Verificar su funcionamiento después de publicar.

La raíz de Render muestra el panel técnico y `/api/salud` devuelve el estado HTTP de la API; este endpoint no comprueba por sí solo la conexión a Neon.

## 6. Publicación en Vercel (frontend)

Importar el mismo repositorio como un único proyecto.

| Campo | Valor |
| --- | --- |
| Root Directory | `frontend` |
| Application Preset | Other |
| Install Command | `npm run instalar` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Node.js | 22.x |

En **Environment Variables**, añadir:

```dotenv
API_URL=https://TU-SERVICIO.onrender.com
```

Usar la URL de Render sin `/api` ni barra final. No configurar `DATABASE_URL` en Vercel. Los archivos `frontend/vercel.json`, `build-vercel.mjs` y `generar-rutas-vercel.mjs` preparan la salida estática y las rutas de la API a partir de `API_URL`.

Al obtener el dominio definitivo de Vercel, actualizar `PUBLIC_ORIGINS` y `FRONTEND_URL` en Render (sin barra final) y volver a desplegar. Si se cambia la URL de Render, actualizar `API_URL` en Vercel y realizar un nuevo despliegue. No es necesario editar el código.

## 7. Actualizaciones y pruebas

Subir los cambios desde GitHub Desktop con **Commit to main → Push origin**. Render y Vercel desplegarán las actualizaciones cuando sus despliegues automáticos estén habilitados y los cambios afecten a cada servicio.

Verificar con cuentas ficticias:

- Login global con acceso a ambas entidades y login independiente con acceso restringido.
- Perfil, nombre, DNI y cambio de contraseña.
- Solicitud y pago simulado SUNARP, con comprobante.
- Catálogo, pedido y pago simulado FarmaCorp.
- Persistencia de los registros en Neon y cierre de sesión.

## 8. Solución de problemas

| Problema | Solución |
| --- | --- |
| `Missing script: dev` | Desde la raíz, ejecutar `npm --prefix backend run dev`. |
| No carga SUNARP o FarmaCorp en local | Ejecutar `npm run build` desde la raíz y reiniciar. |
| `Origen no permitido` | Verificar `PUBLIC_ORIGIN` en local o `PUBLIC_ORIGINS` en Render. Usar el dominio exacto sin barra final y volver a desplegar. |
| Error de conexión a PostgreSQL | Revisar `backend/.env` o `DATABASE_URL` en Render y ejecutar `npm run db:check` en local. |
| Error de `API_URL` en Vercel | Configurar el origen HTTPS de Render y volver a desplegar. |
| Render muestra el login en vez del panel técnico | Comprobar `API_ONLY=true`, `FRONTEND_URL` y el FIX del panel técnico V4. |
| Pagos no disponibles | Comprobar las variables de simulación, permisos y estado de la solicitud o pedido. |

## 9. Seguridad y conservación de datos

No publicar archivos `.env`, contraseñas, tokens, respaldos SQL con registros personales ni archivos de accesos. Mantenerlos excluidos mediante `.gitignore` y verificar el historial de Git. Rotar cualquier credencial expuesta. Usar cuentas de prueba y no introducir datos bancarios reales. No desactivar los controles de origen ni los permisos para solucionar errores de despliegue.

La base de datos está alojada en Neon. Cambiar de computadora, clonar el repositorio o recompilar el proyecto no elimina los registros existentes si se conserva la conexión autorizada.

---

**Conecta Perú — Sistemas de Información Gerencial | Proyecto académico S16.** 


