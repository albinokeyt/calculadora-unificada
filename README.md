# Sistema Unificado de Cotizaciones Gráficas

Este proyecto unifica la **Calculadora Digital y de Talonarios (Carioprint)** y la **Calculadora de Ploteo y Viniles (Gran Formato)** en una única interfaz web interactiva, moderna y 100% estática (frontend-only), libre de dependencias de servidor o API de IA.

## Módulos Incluidos

1. **Imprenta Carioprint (Digital & Blocks):**
   - Cotización geométrica para pliegos de imprenta (1/4 pliego, carta digital, etc.).
   - Modo especializado para bloques autocopiantes / talonarios.
   - Ajuste técnico de clic de máquina, constante de preimpresión y diferencial cambiario.

2. **Ploteo de Viniles (Gran Formato):**
   - Cotización por metro lineal o por m².
   - Adición dinámica de laminado protector y ploteo de contorno.
   - Algoritmo de sugerencia de rotación para optimización transversal del rollo.
   - Simulador visual interactivo escalado en SVG.
   - Historial de presupuestos persistentes en LocalStorage con capacidad para imprimir comprobantes PDF.

## Desarrollo Local

### Requisitos

- Node.js (versión 18 o superior)
- npm

### Instrucciones

1. Instalar las dependencias:
   ```bash
   npm install
   ```

2. Iniciar el servidor de desarrollo:
   ```bash
   npm run dev
   ```
   La aplicación estará disponible en `http://localhost:3000`.

3. Compilar para producción:
   ```bash
   npm run build
   ```
   Los archivos estáticos se generarán en la carpeta `dist`.

## Despliegue en Easypanel

Este proyecto se puede desplegar directamente en Easypanel de dos maneras:

### Opción 1: Como aplicación de Docker (Recomendado)
El proyecto incluye un `Dockerfile` optimizado que utiliza una construcción en dos etapas (Node.js para compilar y Nginx para servir los archivos estáticos en el puerto 80).
- Simplemente conecta el repositorio de GitHub a Easypanel.
- Selecciona el tipo de servicio como **App**.
- Especifica el puerto del contenedor como `80`.
- Easypanel detectará el `Dockerfile` y realizará la construcción automáticamente.

### Opción 2: Como servicio estático
- Configura el servicio en Easypanel como **Static Site** o **SPA**.
- Comando de construcción: `npm run build`
- Directorio de publicación: `dist`
