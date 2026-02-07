# 🔒 Guía de Seguridad - CrackCoder

## Mejoras de Seguridad Implementadas

### 1. **Protección de Credenciales Sensibles** ✅
- **Problema anterior**: API Key almacenada en texto plano en `config.json`
- **Solución**: 
  - Uso de `keytar` para almacenar claves en el keychain del sistema operativo
  - Uso de `electron-store` con encriptación para datos no sensibles
  - `.env` agregado a `.gitignore` para evitar commits accidentales

```typescript
// Antes: Inseguro
fs.writeFile(CONFIG_FILE, JSON.stringify({
  apiKey: 'sk-...' // ❌ Texto plano
}))

// Después: Seguro
await keytar.setPassword(SERVICE_NAME, ACCOUNT_NAME, apiKey);
```

### 2. **Mejora de Seguridad de Electron** ✅
- **Problem anterior**: `nodeIntegration: true` expone APIs peligrosas
- **Solución**:
```javascript
// ❌ ANTES
webPreferences: {
  nodeIntegration: true,  // CRÍTICO: Nunca usar en producción
  contextIsolation: true,
}

// ✅ DESPUÉS
webPreferences: {
  nodeIntegration: false,        // Deshabilitado
  enableRemoteModule: false,     // Deshabilitado
  contextIsolation: true,        // Aislamiento de contexto
  sandbox: true,                 // Sandbox de proceso
  preload: path.join(__dirname, 'preload.js'),
  devTools: false                // DevTools deshabilitado en producción
}
```

### 3. **Validación Rigurosa de Entrada** ✅
- **Nuevo servicio**: `validation.ts`
- **Validaciones implementadas**:
  - ✅ Formato de API Key (comienza con `sk-`)
  - ✅ Tamaño máximo de imagen (20MB)
  - ✅ Tipos MIME permitidos (PNG, JPEG, WebP)
  - ✅ Magic bytes de archivo para verificar tipos
  - ✅ Validación de lenguajes de programación
  - ✅ Sanitización de respuestas JSON

```typescript
// Validación de imagen
const validation = ValidationService.validateImageBuffer(buffer);
if (!validation.valid) {
  throw new Error(validation.error); // "Image size exceeds maximum limit"
}
```

### 4. **Manejo Seguro de Errores** ✅
- **Nuevo servicio**: `errorHandler.ts`
- **Características**:
  - Mensajes seguros para el usuario (sin detalles técnicos)
  - Logs internos detallados para debugging
  - Clasificación de severidad de errores
  - Rotación automática de logs (últimos 100 errores)

```typescript
// Antes: Expone detalles técnicos
"Error: Invalid API key format: sk-123..."

// Después: Mensaje seguro
"Invalid API key. Please check your settings."
```

### 5. **Almacenamiento Seguro Mejorado** ✅
- **Nuevo servicio**: `secureStorage.ts`
- **Schema Validation con Zod**:
  - Valida estructura de datos
  - Previene inyección de datos malformados

```typescript
const ConfigSchema = z.object({
  apiKey: z.string().min(1),
  language: z.string().min(1),
  timestamp: z.number().optional()
});
```

---

## 📋 Checklist de Mejores Prácticas

### Inmediato (CRÍTICO)
- [ ] **Revocar API Key actual** en OpenAI settings
  - Link: https://platform.openai.com/account/api-keys
  - Acción: Delete the exposed key
  
- [ ] **Instalar dependencias nuevas**:
  ```bash
  npm install
  ```

- [ ] **Usar `.env.example`** como referencia:
  ```bash
  cp .env.example .env
  # Luego editar .env con tu API key real
  ```

### Desarrollo
- [ ] Nunca hacer commit de `.env`
- [ ] Usar variables de entorno en CI/CD:
  ```bash
  export OPENAI_API_KEY="sk-..."
  npm start
  ```

- [ ] Habilitar DevTools solo en desarrollo:
  ```bash
  OPEN_DEVTOOLS=true npm run dev
  ```

### Distribución (Build)
- [ ] Verificar que `.env` NO está en `release/`
- [ ] Usar código fuente ofuscado si es posible
- [ ] Firmar el ejecutable (especialmente en macOS)
- [ ] Mantener actualizadas las dependencias:
  ```bash
  npm audit
  npm audit fix
  ```

---

## 🔐 Variantes de Almacenamiento de Credenciales

### Opción 1: Keychain (Recomendado) ✅ ACTUAL
```typescript
await keytar.setPassword(SERVICE_NAME, ACCOUNT_NAME, apiKey);
const password = await keytar.getPassword(SERVICE_NAME, ACCOUNT_NAME);
```
- ✅ Más seguro
- ✅ Integrado al SO
- ✅ Usuario friendly

### Opción 2: Credenciales en Memoria
```typescript
let apiKeyInMemory: string | null = null;
// Se pierde al cerrar app
```
- ✅ Seguro
- ❌ Usuario debe ingresar cada vez

### Opción 3: Electron-Store con Encriptación
```typescript
const store = new Store({ encryptionKey });
```
- ✅ Seguro
- ⚠️ Requiere gestión de claves

---

## 🚨 Vulnerabilidades Conocidas Mitigadas

| Vulnerabilidad | Antes | Después |
|---|---|---|
| API Key expuesta | ❌ Texto plano en `.env` | ✅ Keychain del SO |
| Node Integration | ❌ Habilitada | ✅ Deshabilitada |
| Validación de entrada | ❌ Mínima | ✅ Rigurosa |
| Errores técnicos expuestos | ❌ Sí | ✅ No (solo user-friendly) |
| DevTools en producción | ❌ Sí | ✅ No |
| Respuestas sin sanitizar | ❌ Sí | ✅ No (limpieza XSS) |

---

## 🔄 Actualizar Dependencias

```bash
# Verificar vulnerabilidades
npm audit

# Fixear automáticamente
npm audit fix

# Actualizar todo
npm update
```

---

## 📞 Reportar Vulnerabilidades

Si encuentras una vulnerabilidad de seguridad:
1. **NO** la publiques en issues públicos
2. **Contacta** al maintainer directamente
3. Proporciona detalles técnicos y pasos para reproducir

---

## 📚 Referencias de Seguridad

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Electron Security Best Practices](https://www.electronjs.org/docs/tutorial/security)
- [OpenAI API Security](https://platform.openai.com/docs/guides/safety-guidelines)
- [Node.js Security](https://nodejs.org/en/docs/guides/security/)

---

**Última actualización**: Febrero 2026
**Versión de seguridad**: 2.0
