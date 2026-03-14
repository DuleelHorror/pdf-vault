# PDF Chulo - Guia de Usuario

## Que es PDF Chulo?

PDF Chulo es una aplicacion de escritorio para guardar, organizar y editar tus archivos PDF. Tus documentos se almacenan dentro de la propia aplicacion, asi que aunque borres el archivo original, tu copia sigue a salvo.

---

## Como abrir la aplicacion

Doble clic en el acceso directo **"PDF Chulo"** en la carpeta principal. La aplicacion se abre directamente sin mostrar ventana de consola.

---

## Subir PDFs

Hay dos formas de guardar un PDF:

- **Arrastra y suelta** el archivo desde una carpeta sobre la ventana de la app
- Haz clic en el boton **"Subir PDF"** en la esquina superior derecha

Puedes subir varios archivos a la vez. Solo se aceptan archivos PDF.

Una vez subido, el PDF se copia dentro de la aplicacion. Si borras el archivo original de tu ordenador, la copia sigue disponible en PDF Chulo.

---

## Pantalla principal

- **Barra superior**: logo, buscador, boton de subir, documentacion y toggle de tema (sol/luna)
- **Estadisticas**: cantidad de documentos, paginas totales y espacio usado
- **Barra de herramientas**: filtro de favoritos, etiquetas, ordenamiento y tipo de vista
- **Tus documentos**: en tarjetas con miniatura o en lista compacta

---

## Buscar documentos

Escribe en la barra de busqueda para encontrar documentos por nombre.

Para buscar **dentro del contenido** de los PDFs, haz clic en el icono de lupa con documento al lado del buscador. Esto activa la busqueda por contenido, que muestra en que documento y pagina aparece lo que buscas. Haz clic en un resultado para abrir el PDF en esa pagina.

---

## Ver un PDF

Haz clic en cualquier documento para abrirlo. Dentro del visor:

- **Navegar paginas**: flechas en la barra superior, o teclas izquierda/derecha
- **Hacer zoom**: botones + y -, o teclas + y -
- **Descargar**: icono de descarga en la barra
- **Cerrar**: boton X o tecla Escape

---

## Buscar y reemplazar texto

Dentro del visor de PDF:

1. Pulsa **Ctrl+H** (o haz clic en el icono de lupa en la barra del visor)
2. Escribe el texto a buscar — las coincidencias se resaltan en amarillo
3. La coincidencia activa se muestra en naranja
4. Usa las flechas arriba/abajo para navegar entre coincidencias
5. Escribe el texto de reemplazo y haz clic en:
   - **"Reemplazar"** — cambia solo la coincidencia actual
   - **"Reemplazar todo"** — cambia todas las coincidencias

El documento se guarda automaticamente con los cambios.

**Nota:** La fuente del texto reemplazado sera Helvetica, no necesariamente la fuente original del PDF.

---

## Favoritos

Haz clic en la estrella de cualquier documento para marcarlo como favorito. Filtra solo favoritos con el boton **"Favoritos"** en la barra de herramientas.

---

## Etiquetas

Organiza tus documentos con etiquetas (ejemplo: "trabajo", "facturas", "personal"):

1. Haz clic en el icono de etiqueta de un documento
2. Escribe el nombre o selecciona una etiqueta existente
3. La etiqueta aparece debajo del nombre del documento

Para filtrar por etiqueta, haz clic en ella en la barra de herramientas.

---

## Renombrar

Haz clic en el icono de lapiz de un documento para cambiarle el nombre.

---

## Eliminar

Haz clic en el icono de papelera. Se pide confirmacion antes de borrar.

---

## Descargar

Haz clic en el icono de descarga para guardar una copia del PDF en tu ordenador.

---

## Ordenar

Usa el selector en la barra de herramientas:

- **Recientes** — los mas nuevos primero
- **Nombre** — orden alfabetico
- **Tamano** — los mas grandes primero

---

## Cambiar vista

Alterna entre:

- **Cuadricula** — tarjetas con miniatura de la primera pagina
- **Lista** — filas compactas con informacion esencial

---

## Modo claro / noche

Haz clic en el icono de sol o luna en la esquina superior derecha para cambiar entre tema claro y oscuro. La preferencia se recuerda al cerrar y abrir la app.

---

## Documentacion integrada

Haz clic en el boton **"Docs"** en la barra superior para abrir la documentacion completa dentro de la app.

---

## Donde se guardan los archivos

En la carpeta `data/` dentro del proyecto:

- `data/pdfs/` — los archivos PDF
- `data/thumbs/` — las miniaturas
- `data/db.json` — la informacion de cada documento (nombre, etiquetas, etc.)

Si subes el proyecto a un repositorio, los PDFs viajan con el.

---

## Atajos de teclado

### En el visor de PDF

| Atajo | Accion |
|---|---|
| Flecha izquierda | Pagina anterior |
| Flecha derecha | Pagina siguiente |
| + | Acercar zoom |
| - | Alejar zoom |
| Ctrl+H | Abrir/cerrar buscar y reemplazar |
| Enter | Siguiente coincidencia |
| Shift+Enter | Coincidencia anterior |
| Escape | Cerrar panel o cerrar visor |

---

## Preguntas frecuentes

**Si borro el PDF original de mi ordenador, pierdo la copia?**
No. Al subir un PDF, la app crea una copia independiente en su carpeta `data/`. El original y la copia son independientes.

**Funciona en Windows 10?**
Si, funciona en Windows 10 y Windows 11.

**Puedo usarlo en el navegador sin instalar nada?**
Si. Ejecuta `npm run dev` y abre `http://localhost:5173`. En este modo los PDFs se guardan en el almacenamiento interno del navegador (IndexedDB), no en archivos.

**Hay un limite de archivos?**
No hay limite fijo. Depende del espacio en disco.

**Puedo subir archivos que no son PDF?**
No. Solo se aceptan archivos .pdf.
