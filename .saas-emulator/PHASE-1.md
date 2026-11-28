# BarControl SaaS — fase 1: diseño y preparación segura

## Estado actual verificado

- Firebase project: `marbellebar` (el `projectId` de la configuración web).
- Base actual: Cloud Firestore.
- Documento único: `barcontrol/state`.
- El documento contiene arreglos `products`, `tables`, `sales` y `expenses`.
- Las mesas guardan `items` y `orderLines`; cada línea incluye cantidad, precio/nombre capturados, hora `addedAt` y persona `addedBy`. Las ventas guardan también la copia de `orderLines`.
- Los perfiles actuales viven en `/users/{uid}` con `role` (`admin` o `waiter`), `status` y, para meseros, `codeAccess`.
- La aplicación actual continúa usando `firestore.rules` y `firebase.json`. Ninguno fue reemplazado por esta fase.

## Estructura propuesta

```text
businesses/{businessId}
  name, status, createdAt, timezone, currency
  members/{uid}
    role: owner | admin | employee
    status: active | disabled
    branchIds: ["principal"] o ["*"]
    name, email, createdAt, invitedBy
  branches/{branchId}
    name, status, createdAt
    products/{productId}
    tables/{tableId}
    orders/{orderId}
      events/{eventId}   # historial append-only de adiciones/retiros
    sales/{saleId}
    expenses/{expenseId}
    inventoryMovements/{movementId}

users/{uid}/businesses/{businessId}
  role, status, businessName, branchIds  # índice de selección, servidor lo mantiene
```

La ruta de cada dato operativo incluye primero el negocio y luego la sucursal; no se aceptan consultas globales para datos de un tenant. Las sucursales no comparten productos, mesas ni movimientos por defecto. El índice debajo de `/users` sirve para listar los negocios del usuario y no concede acceso por sí mismo: la autorización se comprueba contra `/businesses/{businessId}/members/{uid}`.

## Relación de las cuentas actuales con MarbelleBar

- Crear una sola empresa con ID fijo `marbellebar` y sucursal inicial `principal`.
- Relacionar el UID de la cuenta administradora actual como `owner`, activa y con `branchIds: ["*"]`.
- Para cada `/users/{uid}` aprobado con rol `waiter`, crear membresía `employee`, activa, en `marbellebar`; preservar el nombre y asociar el UID (el código de acceso actual sigue siendo credencial de Authentication, no se guarda como contraseña en Firestore).
- Cuentas `pending` o `disabled` no reciben una membresía activa automáticamente.
- No se debe decidir el UID a partir del correo en las reglas. Antes de migrar, exportar y revisar los UID reales de Firebase Authentication y sus perfiles.
- En el futuro, un usuario puede pertenecer a varios negocios por membresías distintas. El rol `superAdmin` debe asignarse como custom claim solo desde un proceso confiable con Firebase Admin SDK; nunca por un formulario web.

## Respaldo antes de migrar

1. Congelar una ventana de migración: cerrar temporalmente operaciones y registrar la hora; no cambiar las reglas productivas aún.
2. Hacer una exportación administrada de Firestore a un bucket de Cloud Storage con fecha/hora, o una copia de seguridad nativa si el plan y la región habilitan esa función. Guardarla fuera de Hosting y verificar que el trabajo finalizó correctamente.
3. Exportar además `barcontrol/state` y los perfiles `/users` a JSON como copia legible, incluyendo tipos de fecha, y calcular conteos/sumas de control. Esta copia complementaria no reemplaza el respaldo administrado.
4. Conservar la exportación sin editar y probar la restauración en una base/proyecto de prueba antes de cualquier corte.

No se ejecutó ningún respaldo real desde esta sesión: no se encontró Firebase CLI, `gcloud` ni Java configurado, y no hay credenciales administrativas disponibles aquí. No se leyó ni modificó el Firestore productivo.

## Plan de migración con historial preservado

1. **Solo lectura y manifiesto:** obtener snapshot de `barcontrol/state` y perfiles; registrar ruta, fecha, hash SHA-256 y conteos de productos, mesas, líneas de pedido, ventas y gastos. El origen no se borra ni actualiza.
2. **Destino aislado:** preparar `businesses/marbellebar`, `branches/principal`, membresías y el índice de usuario. Al copiar, usar IDs deterministas y una clave de migración para que una repetición no duplique documentos.
3. **Productos y mesas:** trasladar IDs como texto sin cambiar los IDs de producto referenciados por `items`; convertir cada mesa en documento propio y preservar su cuenta abierta.
4. **Historial:** trasladar cada venta y gasto a un documento independiente. Para pedidos abiertos, preservar cada `orderLines` como evento con cantidad, `addedAt`, `addedBy`, nombre y precio registrados en ese momento. Si un pedido histórico carece de línea temporal, conservar el arreglo completo original y marcar su hora como desconocida; nunca inventar una hora.
5. **Verificación antes de uso:** comparar conteos, suma de ventas/gastos, existencias, totales de mesas ocupadas y cada línea/hora/persona del historial. Revisar muestras manuales con el dueño.
6. **Convivencia controlada:** mantener `barcontrol/state` intacto como fuente histórica y no habilitar escrituras dobles del programa viejo y nuevo a la vez. El corte al nuevo esquema será una fase posterior, con aprobación explícita y un plan de reversión.

El script real de copia y la activación del nuevo esquema quedan para una fase siguiente, tras acordar y validar el manifiesto y el respaldo. Esta preparación no migra documentos.

## Reglas y pruebas

`.saas-emulator/firestore.rules` es una propuesta candidata y niega el esquema antiguo. No se publica ni sustituye a `firestore.rules`. El proyecto de pruebas usa el identificador `demo-barcontrol-saas` y el emulador local; las pruebas crean fixtures ficticios y comprueban aislamiento entre empresas, acceso de empleado y denegación sin sesión. SuperAdmin se reserva para provisioning confiable y no se prueba como privilegio del cliente.

Para correr la batería completa desde `.saas-emulator`: instalar dependencias con `npm install` y ejecutar `npm run test:emulator`. Ese comando usa `firebase emulators:exec` con `demo-barcontrol-saas`, inicia solo Firestore y detiene el emulador al terminar. El SDK del emulador requiere Java; la publicación al proyecto real no debe usarse para estas pruebas.
