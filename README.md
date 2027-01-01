# FinanzaPro

Anota lo que entra y lo que sale, ponle límite a tus gastos y ahorra para lo que quieres. Se ejecuta en tu propia computadora y tus datos no salen de ella.

![Resumen del mes con datos de ejemplo](docs/resumen.png)

- **Resumen:** balance, comparación con el mes anterior, ingresos y gastos de los últimos seis meses y en qué se fue el dinero.
- **Movimientos:** búsqueda, filtros por tipo, categoría y mes, y descarga para Excel. Escribe los montos con coma o con punto: la aplicación te muestra cómo los entendió.
- **Categorías propias:** agrega las que te falten, como Mascotas o Deudas.
- **Fijos de cada mes:** sueldo, alquiler o internet se registran solos en su fecha. Si la aplicación estaba cerrada, se ponen al día al abrirla.
- **Presupuestos:** un límite mensual por categoría, con aviso al llegar al 80 % y al pasarte.
- **Metas de ahorro:** cuánto falta y cuánto guardar al mes para llegar a tiempo.
- **Dinero con interés:** registra lo que tienes en un banco o una aplicación con su porcentaje anual, agrega o quita dinero cuando quieras, míralo subir en vivo con nueve decimales, en tu moneda y en dólares, y calcula cuánto llevas ganado y cuánto tendrías en 1, 5, 10 o 20 años.
- **Sin miedo a equivocarte:** lo que eliminas se puede deshacer, y toda tu información se guarda y se restaura con un archivo.
- **A tu gusto:** modo claro y oscuro, celular o computadora, y varias monedas.

<details>
<summary>Más capturas: interés, modo oscuro y celular</summary>

![Dinero con interés y su proyección](docs/interes.png)
![Modo oscuro](docs/resumen-oscuro.png)
![En el celular](docs/celular.png)
</details>

## Tecnologías

- **Backend:** Node.js, Express, Mongoose, JWT, bcryptjs, cors, dotenv
- **Base de datos:** MongoDB, en tu computadora o en Atlas
- **Frontend:** React + Vite, Tailwind CSS, Lucide-React, Axios
- **Infraestructura:** Docker y Docker Compose (`backend` + `frontend` → MongoDB Atlas)

## Úsala en tu computadora

Funciona en Windows, macOS y Linux. No hace falta registrarse en ningún sitio ni configurar nada: la cuenta que creas al abrirla solo existe en tu computadora.

### Con el paquete, sin instalar nada

En [Releases](../../releases/latest), descarga el archivo de tu sistema, descomprímelo y abre:

- **Windows:** `FinanzaPro.bat`. Con `Crear acceso directo.bat` la dejas en el escritorio con su icono. Si Windows avisa que no reconoce el programa, pulsa *Más información → Ejecutar de todas formas*.
- **macOS:** `FinanzaPro.command`. Si no deja abrirlo, permítelo en *Ajustes del Sistema → Privacidad y seguridad*.
- **Linux:** `finanzapro.sh`. Con `crear-acceso-directo.sh` aparece en el menú de aplicaciones.

Esos avisos salen porque el paquete no está firmado con un certificado de pago. También puedes crearlo tú desde el código con `npm run paquete`.

### Con el código

1. Instala [Node.js](https://nodejs.org) (versión LTS).
2. Descarga este proyecto: botón **Code → Download ZIP**, y descomprímelo.
3. Ábrela:
   - **Windows:** doble clic en `iniciar.bat`.
   - **macOS y Linux:** abre una terminal en la carpeta y ejecuta `npm start`.

### Lo que conviene saber

Se abre en el navegador. La primera vez necesita internet y tarda unos minutos, porque descarga MongoDB (y las librerías, si usas el código); después arranca en segundos.

- **Tus datos son solo tuyos.** Se guardan en esa computadora y no se puede entrar desde otra. La ventana dice en qué carpeta están. Si la borras, pierdes lo guardado.
- **Copia de seguridad:** en **Cuenta → Guardar copia**. El archivo no lleva contraseña: guárdalo en un lugar seguro. Con **Restaurar** lo recuperas, también en otra computadora.
- **Para actualizar el paquete,** reemplaza la carpeta por la nueva: los datos están aparte. Si usas el código, pasa tu carpeta `datos` a la versión nueva.
- **Si olvidas tu contraseña,** cierra la aplicación y abre `Recuperar clave` (en Linux, `recuperar-clave.sh`), o ejecuta `npm run clave` si usas el código. Te da una nueva sin borrar tus datos.
- **Para cerrarla,** pulsa `Ctrl+C` en la ventana donde la abriste.

MongoDB necesita un sistema de 64 bits y un procesador con AVX (la mayoría desde 2013).

## Estructura

```
finanzapro/
├── iniciar.js  iniciar.bat   Arranque en tu computadora
├── empaquetar.js  iconos/    Paquete con Node.js incluido
├── docker-compose.yml
├── .env.example
├── backend/    config/ models/ controllers/ routes/ services/ middleware/ utils/ pruebas/ app.js server.js Dockerfile
└── frontend/   src/{components,pages,context,hooks,services,utils} pruebas/ Dockerfile nginx.conf
```

## Publicarla en un servidor con Docker

Esta opción sirve para que varias personas entren por internet y usa MongoDB Atlas. Para uso personal basta con lo anterior.

1. **MongoDB Atlas**: crea un cluster gratuito, un usuario de base de datos y, en *Network Access*, permite tu IP (o `0.0.0.0/0` solo para pruebas). Copia la cadena de conexión (*Drivers → Node.js*).
2. **Variables de entorno**:
   ```bash
   cp .env.example .env
   ```
   Edita `.env` y completa `MONGO_URI` (con el nombre de BD, p. ej. `/finanzapro`) y `JWT_SECRET`.
   Genera un secreto con:
   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
3. **Levanta los servicios**:
   ```bash
   docker compose up --build -d
   ```
4. Abre **http://localhost:3000** (frontend). La API responde en **http://localhost:5000/api/health**.

Comandos útiles: `docker compose logs -f backend`, `docker compose down`.

### Cómo se conectan las variables

| Variable | Definida en | Usada por |
|---|---|---|
| `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `PORT`, `CORS_ORIGIN` | `.env` → `docker-compose.yml` (`environment`) | backend |
| `VITE_API_URL` | `.env` → `docker-compose.yml` (`build.args`) → `frontend/Dockerfile` (`ARG`/`ENV`) | frontend (se incrusta al compilar) |
| `FRONTEND_PORT` | `.env` → `docker-compose.yml` (`ports`) | mapeo del puerto del frontend |

> `VITE_API_URL` es la URL del API **vista desde el navegador**. Si cambias su valor, o despliegas en otro dominio, reconstruye con `docker compose up --build`. Si cambias el puerto o dominio del frontend, actualiza también `CORS_ORIGIN`.

## Desarrollo local (sin Docker)

Necesita Node.js 20.19 o superior.

```bash
# Backend  (lee ../.env o backend/.env)
cd backend && npm install && npm run dev

# Frontend
cd frontend && npm install && cp .env.example .env && npm run dev   # http://localhost:5173
```
Para desarrollo con Vite añade `http://localhost:5173` a `CORS_ORIGIN` (ya está permitido si no defines la variable).

## Pruebas

```bash
cd backend && npm install && npm test     # servidor
cd frontend && npm install && npm test    # interfaz
npm test                                  # instalación completa, desde la carpeta principal
```

Las del servidor levantan la API con una base MongoDB temporal, así que no usan `.env` ni tocan datos reales. La primera vez se descarga MongoDB. Cubren metas y abonos, copias de seguridad, deshacer, categorías, presupuestos, interés, movimientos fijos, búsqueda y exportación, el inicio de sesión y que nadie vea datos ajenos. Las de la interfaz usan los formularios como una persona. La de la instalación abre la aplicación, guarda datos, la cierra y comprueba que siguen ahí. GitHub ejecuta todo con cada cambio y prueba la instalación, `iniciar.bat` y el paquete en Windows, macOS y Linux.

## API REST (todas las rutas, salvo auth, requieren `Authorization: Bearer <token>`)

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/register` | Registro (`nombre`, `email`, `password`) |
| POST | `/api/auth/login` | Login → `{ token, user }` |
| GET | `/api/auth/me` | Usuario de la sesión |
| PUT | `/api/auth/me` | Cambiar `nombre`, o decir cuánto se tiene ahora (`balanceActual`) |
| PUT | `/api/auth/password` | Cambiar contraseña (`actual`, `nueva`); cierra las demás sesiones |
| GET | `/api/transactions?q=&tipo=&categoria=&mes=&anio=` | Lista filtrada (hasta 500) + resumen |
| GET | `/api/transactions/exportar` | CSV con los mismos filtros |
| POST / PUT / DELETE | `/api/transactions[/:id]` | CRUD de movimientos |
| GET | `/api/budgets?mes=&anio=` | Límite y gasto de cada categoría |
| PUT | `/api/budgets/:categoria` | Poner `limite`, o quitarlo con `null` |
| POST | `/api/categories` | Crear una categoría (`tipo`, `nombre`) |
| PUT / DELETE | `/api/categories/:tipo/:nombre` | Cambiar el nombre / eliminarla (lo anotado pasa a *Otros*) |
| GET / POST | `/api/backup` | Descargar / restaurar una copia de todo |
| POST | `/api/undo/:id` | Recuperar lo eliminado, con el `deshacer` que devuelve cada DELETE (hasta un día después) |
| GET / POST | `/api/recurring` | Listar / crear movimientos fijos |
| PUT / DELETE | `/api/recurring/:id` | Editar, pausar (`activo`) / eliminar un fijo |
| GET / POST | `/api/goals` | Listar / crear metas |
| PUT / DELETE | `/api/goals/:id` | Editar / eliminar meta |
| POST | `/api/goals/:id/contribute` | Abonar `{ monto, registrarMovimiento, fecha }` |
| GET / POST | `/api/savings` | Listar con su valor de hoy / crear un ahorro con interés (`nombre`, `tasa`, `pago`, `monto`, `fecha`) |
| PUT / DELETE | `/api/savings/:id` | Editar (`tasaDesde`: `hoy` o `inicio`) / eliminar |
| POST | `/api/savings/:id/movimientos` | `{ tipo: agregar o quitar, monto, fecha }` |
| DELETE | `/api/savings/:id/movimientos/:movId` | Eliminar un movimiento y recalcular |
| GET | `/api/savings/:id/proyeccion?anios=&plan=` | Valor futuro agregando (o quitando, si `plan` es negativo) esa cantidad cada mes |
| GET | `/api/dashboard?mes=&anio=` | KPIs, dinero con interés, evolución de seis meses, gastos por categoría, avisos, metas activas, últimos movimientos |

## Reglas de negocio y seguridad

- **Aislamiento de datos:** toda consulta incluye `usuario: req.user._id`; un recurso ajeno responde 404.
- **Validaciones:** `monto > 0`, categorías solo de la propia cuenta, contraseña de 8 caracteres o más (las cuentas anteriores siguen entrando con la suya), email único. Contraseñas con bcrypt; JWT con expiración configurable.
- **Intentos de inicio de sesión:** tras 10 fallos en una cuenta, o 50 desde una misma IP, hay que esperar 15 minutos. El conteo está en memoria: se reinicia con el servidor y no se comparte entre varias copias de la API.
- **Saldo inicial:** la persona dice cuánto tiene y se guarda la diferencia con sus movimientos, así que no aparece como ingreso de ningún mes.
- **Copias de seguridad:** al restaurar se valida todo antes de tocar nada, se crean identificadores nuevos y se reemplaza en una sola transacción. Si algo está mal, no cambia nada.
- **Abonos a metas:** incrementan `montoActual`. Si marcas "registrar movimiento", se crea un egreso (categoría *Otros*) vinculado a la meta. Ese egreso **reduce el Balance total** pero **no cuenta como gasto del mes** ni aparece en el desglose por categoría. Si editas o borras ese movimiento, la meta se corrige en la misma transacción. Las transacciones de MongoDB requieren un *replica set*; Atlas ya lo es.
- **Progreso y estado** de cada meta se calculan en el backend (`progreso`, `estado`: *En progreso* / *Completada*).
- **Dinero con interés:** se calcula día por día (`backend/utils/interes.js`), con la tasa vigente en cada fecha y un año de 365 días. Cambiar la tasa no altera lo ya ganado, y no se puede quitar más de lo que había. Es una estimación sin impuestos ni comisiones y no afecta al balance.
- **Total ahorrado** = suma de `montoActual` de todas las metas.
- Las fechas se guardan en UTC a medianoche para evitar desfases por zona horaria.

## Personalización

- Moneda: se elige en **Cuenta** (por defecto, bolivianos). Para agregar otra, `MONEDAS` en `frontend/src/utils/format.js`.
- Colores de los dos modos: `frontend/src/index.css`.
- Categorías: cada persona crea las suyas en **Cuenta**. Las de siempre están en `backend/utils/categorias.js` y sus iconos en `frontend/src/utils/constants.js`.

## Notas para producción

Pon el sitio detrás de HTTPS (proxy inverso o balanceador), usa un `JWT_SECRET` largo y único (la API no arranca con el valor de ejemplo), restringe en Atlas las IP que pueden conectarse y fija `CORS_ORIGIN` al dominio real del frontend. Con un proxy delante, pon en `TRUST_PROXY` cuántos hay; si no, todos los visitantes comparten el mismo límite de intentos.

## Licencia

[MIT](LICENSE)
