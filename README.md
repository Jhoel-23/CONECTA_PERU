# Conecta Perú S16 · SUNARP + FarmaCorp

Inicio: lee **MANUAL_INSTALACION.md**. El proyecto integra ambos sistemas en un único dominio con autenticación centralizada y tablas con prefijos en el esquema `public`. No incluye Banco Andino ni credenciales reales. Versión de integración para pruebas, no producción.

- `backend/src/global/`: identidad, sesión y alcance por entidad.
- `backend/src/routes/`: lógica SUNARP.
- `backend/src/farmacia/`: API de tienda y gestión.
- `frontend/portal/`: acceso y panel global.
- `frontend/sunarp/`: portal registral original adaptado.
- `frontend/farmacia/`: tienda React FarmaCorp.
- `database/`: SQL limpio y estructura de migración.
- `POSTMAN/`: pruebas manuales de integración.
- `PRESENTACION_S16/`: guía de sustentación HTML individual y conjunta.
