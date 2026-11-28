BARCONTROL — SISTEMA WEB PARA EL BAR
====================================

FUNCIONES
- Inicio de sesión con Firebase Authentication.
- Mesas, pedidos, cobro y registro de ventas.
- Inventario: crear, editar y eliminar productos; registrar entradas.
- Reportes de ventas e inventario bajo.
- Sincronización en tiempo real con Cloud Firestore.

ANTES DEL PRIMER USO REAL
1. Verifica que la cuenta de administrador en Firebase Authentication use el
   mismo correo autorizado en firestore.rules.
2. Si aún no lo hiciste, cambia la contraseña que aparecía en la captura por
   una contraseña nueva y única.
3. Publica las reglas de firestore.rules en Firestore > Reglas. También puedes
   desplegar Hosting y reglas con el comando de publicación indicado abajo.
4. El primer documento nuevo se crea con productos de ejemplo y 8 mesas vacías.
   Edita los productos para poner los nombres, precios, costos y existencias del
   negocio. Si el documento barcontrol/state ya existía de una prueba, revisa el
   inventario y cancela cualquier pedido de ejemplo antes de operar.

PRUEBA CON EL CLIENTE
La regla incluida en firestore.rules permite solo kalethsamadj7@gmail.com.
Antes de compartir la URL, crea una cuenta propia para el cliente en Firebase
Authentication y agrega su correo a la condición de firestore.rules. No compartas
la contraseña del administrador.

PROBAR EN ESTE COMPUTADOR
1. Abre esta carpeta BarControl_Web en Visual Studio Code.
2. Abre index.html con la extensión Live Server.
3. Inicia sesión con la cuenta administradora.

PUBLICAR PARA USAR DESDE OTROS DISPOSITIVOS
Firebase Hosting publica los archivos estáticos con una dirección HTTPS.
Requiere iniciar sesión en la cuenta de Google propietaria del proyecto.

1. En Firebase Console, abre Hosting y pulsa Comenzar si aún no está habilitado.
2. Instala Firebase CLI una sola vez: npm install -g firebase-tools
3. En una terminal, desde esta carpeta, inicia sesión: firebase login
4. Publica el sitio y las reglas: firebase deploy --only hosting,firestore
5. Abre la URL que muestra Firebase CLI, normalmente
   https://marbellebar.web.app

DATOS Y LIMITACIONES
Los datos están en Cloud Firestore, colección "barcontrol", documento "state".
El proyecto inicial incluye 8 mesas y productos de ejemplo. La cantidad de
mesas todavía se define en el código. La caja guarda gastos y resume ventas;
no incluye apertura/cierre formal de turno ni conciliación contable. Las
operaciones compartidas de pedidos, inventario, cobros y gastos usan
transacciones para no reemplazar cambios concurrentes de otro dispositivo.
Todo el estado sigue dentro de un documento; si el negocio crece mucho, conviene
separar ventas, mesas y productos en colecciones independientes.

La clave apiKey de Firebase identifica la app y es pública por diseño. No
incluyas contraseñas ni claves privadas de cuentas de servicio en el código.
