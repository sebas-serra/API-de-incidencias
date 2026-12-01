# API de incidencias del aula

API REST para gestionar las incidencias del aula, hecha con **Express** y **TypeScript** y organizada por capas (ruta → controlador → servicio → repositorio). Los datos se guardan en un array en memoria, así que se restablecen cada vez que se reinicia el servidor.

Actividad autónoma individual · 2.º DAW · Sebastian Serrano

## Template de partida

Este proyecto se ha creado con **Use this template** a partir de:

<https://github.com/oriolcortes/template-node-ts-api-mongo>

Se ha conservado la configuración y las dependencias del template. Solo se ha cambiado en `tsconfig.json` `module` y `moduleResolution` a `NodeNext`, para que el JavaScript compilado sea compatible con `"type": "module"`.

## Requisitos

- Node.js 22 o superior
- pnpm

## Instalación y ejecución

```bash
# Clonar el repositorio y entrar en la rama de trabajo
git clone https://github.com/sebas-serra/daw2-api-incidencias-sebastian.git
cd daw2-api-incidencias-sebastian
git switch feat/incidents

# Instalar dependencias
pnpm install

# Crear el archivo de entorno (solo se usa PORT)
cp .env.example .env

# Desarrollo: ejecuta src/server.ts con tsx en modo watch
pnpm dev

# Compilar TypeScript a JavaScript en la carpeta dist/
pnpm build

# Ejecutar la versión compilada (detener antes pnpm dev)
pnpm start:local
```

Por defecto, el servidor escucha en `http://localhost:3000`.

## Configuración del template

- **`pnpm dev`** ejecuta `tsx watch --env-file=.env ./src/server.ts`. Lanza el TypeScript directamente, sin compilar, carga las variables del `.env` y reinicia el servidor cada vez que se guarda un archivo.
- **`pnpm build`** ejecuta `tsc`, que comprueba los tipos y compila el proyecto. Como el template tiene `noEmitOnError`, si hay errores de tipos no se genera nada.
- **`noImplicitAny`** impide que una variable o un parámetro sin tipo pase a ser `any` sin avisar. Obliga a tipar todo lo que TypeScript no pueda deducir.
- **El JavaScript compilado** se genera en la carpeta `dist/` (`outDir`), a partir del código de `src/` (`rootDir`).

## Estructura del proyecto

```text
src/
├── app.ts                         # Configura Express y exporta la app
├── server.ts                      # Arranca el servidor en PORT
├── routes/incident.routes.ts
├── controllers/incident.controller.ts
├── services/incident.service.ts
├── repositories/incident.repository.ts
├── interfaces/incident.interface.ts
├── errors/http-error.ts           # Clase de error con estado HTTP
└── middlewares/error.middleware.ts
```

### Función de las cinco carpetas

- **`routes/`**: asocia cada método HTTP y URL con la función del controlador que la atiende. No contiene lógica, solo dice qué petición va a cada sitio.
- **`controllers/`**: es la entrada HTTP. Lee los datos de la petición (`req.params`, `req.body`), valida que tengan el formato correcto, llama al servicio y construye la respuesta con `res`. Los errores los pasa al middleware con `next(error)`. Es la única capa que usa `Request` y `Response`.
- **`services/`**: contiene las reglas de negocio. Decide qué significa el resultado del repositorio (por ejemplo, que `null` es un 404) y aplica reglas como la de no permitir títulos duplicados. No sabe nada de HTTP y trabaja con los tipos del dominio.
- **`repositories/`**: es el acceso a los datos. Es la única capa que lee y modifica el array de incidencias. Si cambiara la forma de guardar los datos, solo habría que tocar esta capa.
- **`interfaces/`**: contiene los tipos e interfaces de TypeScript que describen el modelo (`IIncident`, `Priority`, `CreateIncidentInput`) y que comparten todas las capas.

## Modelo de incidencia

```ts
type Priority = 'low' | 'high';

interface IIncident {
  id: number;          // entero positivo generado por el servidor
  title: string;       // no vacío después de trim()
  priority: Priority;  // unión de literales
  resolved: boolean;   // false en cada alta
}

type CreateIncidentInput = Pick<IIncident, 'title' | 'priority'>;
```

Datos iniciales:

| id | title | priority | resolved |
|---|---|---|---|
| 1 | Proyector sin señal | high | false |
| 2 | Ratón sustituido | low | true |

## Endpoints

| Método | URL | Éxito | Errores |
|---|---|---|---|
| GET | `/health` | 200 `{"status":"ok"}` | — |
| GET | `/api/v1/incidents` | 200 `{"data":[...]}` | — |
| GET | `/api/v1/incidents/:id` | 200 `{"data":{...}}` | 400, 404 |
| POST | `/api/v1/incidents` | 201 `{"data":{...}}` | 400, 409 |

Todos los errores tienen el formato:

```json
{
  "error": "Mensaje descriptivo"
}
```

| Código | Cuándo |
|---|---|
| 400 | El id no es un entero positivo, el body no es un objeto JSON válido, `title` no es un string o está vacío, o `priority` no es `low` ni `high` |
| 404 | No existe ninguna incidencia con ese id |
| 409 | Ya existe una incidencia con ese título (sin tener en cuenta los espacios de los extremos ni las mayúsculas) |

## Resultados de las pruebas

Pruebas realizadas con Thunder Client, en este orden y sin reiniciar el servidor entre ellas.

### 1. Arranque — `GET /health` → **200**

```json
{ "status": "ok" }
```

### 2. Listado — `GET /api/v1/incidents` → **200**

```json
{
  "data": [
    { "id": 1, "title": "Proyector sin señal", "priority": "high", "resolved": false },
    { "id": 2, "title": "Ratón sustituido", "priority": "low", "resolved": true }
  ]
}
```

### 3. Consulta — `GET /api/v1/incidents/1` → **200**

```json
{
  "data": { "id": 1, "title": "Proyector sin señal", "priority": "high", "resolved": false }
}
```

### 4. ID ausente — `GET /api/v1/incidents/9999` → **404**

```json
{ "error": "No existe ninguna incidencia con id 9999" }
```

### 5. ID incorrecto — `GET /api/v1/incidents/abc` → **400**

```json
{ "error": "El id debe ser un número entero positivo" }
```

### 6. Alta — `POST /api/v1/incidents` → **201**

Body:

```json
{ "title": "Teclado del puesto 7", "priority": "high" }
```

Respuesta:

```json
{
  "data": { "id": 3, "title": "Teclado del puesto 7", "priority": "high", "resolved": false }
}
```

### 7. Duplicado — `POST /api/v1/incidents` → **409**

Body:

```json
{ "title": "  TECLADO DEL PUESTO 7  ", "priority": "high" }
```

Respuesta:

```json
{ "error": "Ya existe una incidencia con el título \"TECLADO DEL PUESTO 7\"" }
```

### 8. Título vacío — `POST /api/v1/incidents` → **400**

Body:

```json
{ "title": "   ", "priority": "low" }
```

Respuesta:

```json
{ "error": "title es obligatorio y no puede estar vacío" }
```

### 9. Prioridad inválida — `POST /api/v1/incidents` → **400**

Body:

```json
{ "title": "Silla rota", "priority": "urgent" }
```

Respuesta:

```json
{ "error": "priority debe ser 'low' o 'high'" }
```

### Comprobaciones adicionales

- El `id` de la incidencia creada es numérico y nuevo (`3`).
- El título se guarda sin espacios en los extremos.
- `resolved` empieza en `false`, aunque el cliente envíe otro valor.
- Los campos adicionales del body (por ejemplo `id` o `resolved`) se ignoran.
- Después de las altas rechazadas (pruebas 7, 8 y 9), `GET /api/v1/incidents` sigue devolviendo **3 incidencias**.
- `pnpm build` compila sin errores y `pnpm start:local` responde igual que `pnpm dev`.

## Recorrido de una petición POST

1. **`app.ts`**: `express.json()` convierte el body en un objeto. Si el JSON está mal escrito, el error llega al middleware y se responde con un 400.
2. **Ruta** (`incident.routes.ts`): `POST /api/v1/incidents` se asocia con la función `create` del controlador.
3. **Controlador** (`incident.controller.ts`): trata el body como `unknown` y comprueba que es un objeto, que `title` es un string no vacío después de `trim()` y que `priority` es `low` o `high`. Si algo falla, lanza un `HttpError(400)`. Después construye un `CreateIncidentInput` solo con `title` y `priority`, de modo que el resto de campos se ignoran.
4. **Servicio** (`incident.service.ts`): aplica `trim()` al título y pregunta al repositorio si ya existe uno igual. Si existe, lanza un `HttpError(409)` y el array no se modifica.
5. **Repositorio** (`incident.repository.ts`): genera el `id` con el contador, fija `resolved: false`, añade la incidencia al array y devuelve una copia.
6. El controlador responde con **201** y `{"data":{...}}`. Si en algún punto se lanza un error, el controlador lo pasa con `next(error)` y el middleware de errores responde `{"error":"..."}` con el estado correspondiente.

## Cambio a MongoDB

Solo habría que cambiar la capa de **repositorio**. En lugar de leer y escribir en el array, usaría un modelo de Mongoose (la carpeta `models/` del template), y el `id` lo generaría la base de datos en vez del contador.

Como las operaciones con MongoDB son asíncronas, las funciones del repositorio devolverían `Promise`. El servicio y el controlador tendrían que usar `async/await`, pero su lógica seguiría siendo la misma: las validaciones, la regla de títulos duplicados, las rutas y el formato de las respuestas no cambiarían. Esa es la ventaja de separar las capas.

## Commits

El código de la aplicación (puntos 4 a 7 del enunciado) se subió en un único commit. Los cambios posteriores (nombre del proyecto, formato y README) están en commits separados.
