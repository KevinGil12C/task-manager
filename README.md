# 🚀 Administrador de Tareas PRO

Un administrador de tareas completo y moderno para Windows con más de 40 funcionalidades avanzadas.

## 📋 Requisitos Previos

- Windows 10/11
- Python 3.7 o superior
- Permisos de administrador (para todas las funcionalidades)

## 🔧 Instalación

### Paso 1: Instalar las dependencias

```bash
pip install -r requirements.txt
```

O instalar manualmente:

```bash
pip install eel psutil pywin32 WMI
```

### Paso 2: Estructura del proyecto

```
task-manager/
│
├── main.py              (Backend Python)
├── requirements.txt     (Dependencias)
│
└── web/
    ├── index.html       (Interfaz)
    └── script.js        (Lógica JavaScript)
```

### Paso 3: Crear la carpeta web

1. Crea una carpeta llamada `web` en el mismo directorio que `main.py`
2. Coloca `index.html` y `script.js` dentro de la carpeta `web`

## ▶️ Ejecutar la Aplicación

### Ejecución normal:
```bash
python main.py
```

### Ejecución como administrador (RECOMENDADO):

**Windows:**
1. Haz clic derecho en el símbolo del sistema (CMD)
2. Selecciona "Ejecutar como administrador"
3. Navega a la carpeta del proyecto
4. Ejecuta: `python main.py`

O crea un acceso directo:
1. Clic derecho en `main.py` → Crear acceso directo
2. Clic derecho en el acceso directo → Propiedades
3. En la pestaña "Acceso directo" → Opciones avanzadas
4. Marca "Ejecutar como administrador"

## ✨ Funcionalidades Principales

### 1. 📊 Gestión de Procesos
- ✅ Ver todos los procesos en ejecución
- ✅ Finalizar procesos con un clic
- ✅ Monitoreo de CPU y memoria por proceso
- ✅ Búsqueda de procesos en tiempo real

### 2. 🚀 Programas de Inicio
- ✅ Ver programas que inician con Windows
- ✅ Habilitar/deshabilitar programas de inicio
- ✅ Identificar ubicación (Usuario/Sistema)

### 3. 🌐 Monitor de Red
- ✅ Ver procesos con conexiones activas
- ✅ Velocidad de descarga y subida en tiempo real
- ✅ Número de conexiones por proceso

### 4. 💻 Información de Hardware
- ✅ Información del procesador (modelo, núcleos, frecuencia)
- ✅ Temperaturas de CPU/GPU (requiere Open Hardware Monitor)
- ✅ Estado de la batería (laptops)
- ✅ Información de RAM y disco

### 5. ⚙️ Servicios de Windows
- ✅ Lista completa de servicios
- ✅ Iniciar/detener/reiniciar servicios
- ✅ Ver estado y tipo de inicio

### 6. 🧹 Limpieza del Sistema
- ✅ Limpiar archivos temporales
- ✅ Vaciar papelera de reciclaje
- ✅ Limpiar caché de navegadores (Chrome, Edge, Firefox)
- ✅ Mostrar espacio liberado

### 7. ⚡ Optimización
- ✅ Liberar memoria RAM
- ✅ Optimización automática del sistema

### 8. 📱 Aplicaciones Instaladas
- ✅ Lista de todas las aplicaciones
- ✅ Versiones de software instalado

### 9. 🔧 Herramientas de Red
- ✅ Ver puertos abiertos
- ✅ Identificar procesos por puerto
- ✅ Herramienta de Ping
- ✅ Diagnóstico de conexión

### 10. 🔋 Gestión de Energía
- ✅ Programar apagado del sistema
- ✅ Cancelar apagado programado
- ✅ Establecer tiempo personalizado

## 🎨 Características de la Interfaz

- ✅ Diseño moderno con gradientes y animaciones
- ✅ Bootstrap 5 para responsive design
- ✅ SweetAlert2 para notificaciones elegantes
- ✅ Navegación por pestañas intuitiva
- ✅ Indicador de permisos de administrador
- ✅ Actualización en tiempo real

## ⚠️ Notas Importantes

### Permisos de Administrador
Para usar todas las funcionalidades, especialmente:
- Finalizar procesos del sistema
- Gestionar servicios
- Limpiar archivos protegidos
- Optimización del sistema

**Debes ejecutar la aplicación como administrador.**

### Temperaturas del Hardware
Para ver temperaturas de CPU/GPU necesitas:
1. Instalar [Open Hardware Monitor](https://openhardwaremonitor.org/)
2. Ejecutarlo en segundo plano
3. La aplicación leerá los sensores automáticamente

### Compatibilidad
- ✅ Windows 10
- ✅ Windows 11
- ❌ No compatible con Linux/macOS

## 🐛 Solución de Problemas

### Error: "ModuleNotFoundError: No module named 'eel'"
```bash
pip install eel
```

### Error: "ModuleNotFoundError: No module named 'win32api'"
```bash
pip install pywin32
```

### Error al leer temperaturas
- Instala Open Hardware Monitor
- Ejecútalo antes de abrir el Administrador de Tareas PRO

### Funciones limitadas
- Ejecuta como administrador para acceso completo

## 📊 Monitoreo en Tiempo Real

La aplicación actualiza automáticamente:
- **Cada 3 segundos:** Monitor de red
- **Cada 5 segundos:** CPU, RAM y disco
- **Manual:** Procesos, servicios y otras secciones

## 🎯 Teclas de Acceso Rápido

- **Ctrl + R:** Actualizar procesos (en desarrollo)
- **Escape:** Cerrar alertas de SweetAlert2

## 💡 Consejos de Uso

1. **Rendimiento Óptimo:** Cierra programas no utilizados desde la pestaña de Procesos
2. **Limpieza Regular:** Usa la limpieza de sistema semanalmente
3. **Programas de Inicio:** Deshabilita programas innecesarios para arranque más rápido
4. **Monitor de Red:** Identifica qué aplicaciones consumen más ancho de banda

## 🔐 Seguridad

- La aplicación NO envía datos a internet
- Todas las operaciones son locales
- No requiere conexión a internet
- Código fuente completamente visible

## 📝 Actualizaciones Futuras

- [ ] Gráficos históricos de rendimiento
- [ ] Exportar reportes del sistema
- [ ] Modo oscuro
- [ ] Alertas personalizadas
- [ ] Desfragmentación de disco
- [ ] Test de velocidad de internet integrado

## 👨‍💻 Desarrollado con

- Python 3
- Eel (Python-JavaScript bridge)
- Bootstrap 5
- SweetAlert2
- Chart.js (para futuras gráficas)

## 📄 Licencia

Proyecto de código abierto. Úsalo libremente.

---

**¿Problemas o sugerencias?** Abre un issue en el repositorio.

**¡Disfruta de tu nuevo Administrador de Tareas PRO!** 🚀
