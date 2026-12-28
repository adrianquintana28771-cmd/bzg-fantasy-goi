# Pendiente
- [x] Aitor Sánchez Guinea: estado dudoso J1–J9 en las tres rarezas; 27 registros corregidos sin alterar puntos, dos comprobaciones SQL y nueve barras amarillas verificadas con lovable en móvil; estado actual y otros jugadores intactos.
- [x] Gráficas: inferir no disponible en jornadas cerradas con partido sin puntos ni participación, respetando descansos y estados registrados; 12 pruebas correctas y rojo J1/amarillo J10 comprobados en ficha cfb-12 en móvil sin modificar datos.
- [x] Disponibilidad congelada al primer cierre definitivo de cada jornada, en la jornada existente y sin cambiar puntos; diez pruebas de gráfica, cierre/lectura/inmutabilidad en una base aislada y lectura real en móvil/escritorio comprobados. Historial anterior no inventado; no se cerraron jornadas reales.
- [x] Gráficas de jugadores: jornadas cerradas/en curso, descansos vacíos y fondos difuminados por disponibilidad conocida; seis pruebas correctas y rojo/amarillo/descanso verificados en fichas reales y móvil, sin modificar puntos ni atribuir estados actuales al pasado.
- [x] Desempeño por equipo accesible desde Partidos: equipo/jornada/partido, totales e individuales de participantes reales, incluidos convocados; tres pruebas correctas, J1 con 14 participantes y un convocado, EUS/ESP y móvil comprobados; sin escrituras ni cambios Fantasy.
- [x] Predicción y premios retirados: 15 predicciones y 4 registros de premio eliminados; estructuras vacías y desactivadas por confirmación del usuario. Ideal oculto de Inicio, cálculo conservado (2 pruebas correctas); Misiones, Inicio y página retirada comprobadas sin errores ni cambios de inventario/puntuaciones.
- [x] Novedades en euskera: clasificaciones, posiciones de fichas/campo/historial, misiones añadidas y criterios de desempeño/auditoría; idioma inicial y cambio EUS/ESP comprobados con lovable sin modificar datos. Pantallas Super Admin sin verificación visual por falta de sesión autorizada.
- [x] Recompensas, 7 ideal y aciertos exigen cierre definitivo (bloqueada e inactiva); 13 pruebas correctas y rechazo comprobado con lovable sin guardar premios ni modificar cuentas reales.
- [x] Cuenta de pruebas lovable creada con rol usuario, oculta en clasificaciones generales/por jornada, detalles públicos y listados de perfiles. Acceso y exclusiones comprobados con su propia sesión; cuentas reales intactas.
- [x] Bonus por resultado por tramos (10%+→+1 … 50%+→+5) según goles encajados vs media de jornadas anteriores del equipo, editable en Criterios; sin bonus en J1 ni para entrenadores. 26 pruebas correctas, recálculo histórico verificado fila a fila (guardado = acciones + bonus). Guardado de tramos con sesión Super Admin pendiente de sesión autorizada.
- [x] Copia inmutable verificada: 157 usuarios, 6253 cartas, 618 alineaciones y 3888 posiciones congeladas. Las 6253 cartas de 147 propietarios quedan con un uso; sobres e inserciones nuevas inicializan un uso. Nueve comprobaciones SQL correctas y 78 fichas reales muestran 1/1 sin errores. Consumo existente comprobado sin cerrar jornadas ni abrir sobres reales.
- [x] Desempeño: etiquetas y desglose de porteros usan criterios editables y total de auditoría, sin cambiar datos ni cálculo; 16 pruebas correctas y compilación sin errores. Comprobación con sesión administradora pendiente del acceso autorizado ya indicado abajo.
- [x] Mostrar puntos negativos a Admin y Super Admin sin cambiar cálculos; 17 pruebas correctas. Clasificaciones abre alineación real de la jornada (Total/Media muestra historial), comprobado en escritorio y móvil sin errores.
- [ ] Comprobar visualmente puntos negativos con sesión Admin/Super Admin: no hay sesión autorizada disponible; las reglas de ambos roles están verificadas por pruebas.
- [x] Criterios editables de porteros sustituyen fórmula fija por confirmación del usuario; recálculo histórico, ficha y auditoría alineados, 105 puntuaciones sin diferencias, 14 pruebas correctas y puntos no porteros intactos. Ficha real muestra total 31; guardado mediante pantalla Super Admin sigue pendiente de sesión autorizada.
- [x] Recalcular puntos de jornadas cerradas con fórmula vigente; Desempeño reutiliza cálculo de auditoría y refresca lecturas al guardar. 14 pruebas correctas y 93 puntuaciones históricas de entrenadores sin diferencias.
- [ ] Verificar guardado de Desempeño y lectura posterior en auditoría con sesión Super Admin: no hay sesión autorizada disponible.
- [x] Auditoría de porteros alineada con última fórmula: 12 pruebas correctas y 105 puntuaciones de cartas J1–J4 sin diferencias, sin modificar puntos ni estadísticas.
- [x] Corregir regresión de resultados automáticos de entrenadores: 15 puntuaciones corregidas, 4 pruebas SQL y 6 pruebas de auditoría correctas; 897 filas de jugadores/porteros idénticas, ficha real comprobada.
- [x] Códigos por partido: programación desde Super Admin, activación en hora de Madrid y caducidad 4 horas después; siete pruebas de horarios correctas y acceso sin sesión bloqueado.
- [ ] Comprobar programación y canje completos con sesión Super Admin y usuario: no hay sesión disponible; pendiente de iniciar sesión en vista previa.
- [x] Fotos algo más bajas; limpieza de fondo de Aimar Temiño aplicada a común/raro/legendario, sin cambiar otras fotos; comprobar resultado visual antes de extender a otros jugadores.
- [x] Unificar fondo de Uxue detrás de todas las fotos y sin foto, centrar fotos con ajuste a todo el hueco; comprobadas Uxue y Peio en inventario real sin cambiar archivos originales.

- [x] Inicio: los nombres de las 6 clasificaciones (goles, paradas, asistencias, robos, % paradas y media de puntos) son enlaces a la ficha de cada jugador/a, con su identificador real; cálculos, orden y diseño intactos.

- [x] Añadir vista Admin de auditoría de puntos por jornada, origen registrado/autocalculado y diferencias, sin modificar datos; seis pruebas de cálculo correctas.
- [ ] Comprobar vista de auditoría con sesión super_admin (sesión actual es usuario normal, acceso denegado correctamente).

- [x] Revisar puntuaciones por jornada: retirados autocalculos de entrenadores, corregidos 5 casos (15 cartas); Eneko J3=0 verificado en ficha real, pruebas SQL correctas y 666 filas de jugadores/porteros intactas.

- [x] Equipo: usar solo la mitad derecha de cada plantilla, foto en su hueco y datos en el resto; tres fichas por fila en inventario y selector.

- [x] Equipo: reutilizar las fichas existentes por rareza con foto en su hueco e información actual (nombre y primer apellido, posiciones, usos, puntos de jornada y media), sin cambiar cálculos; comprobado con sesión real sin escrituras.

- [x] Selector de jugadores de Equipo: foto a la izquierda a altura completa de la tarjeta, info a la derecha y fondo gris/azul/dorado según rareza (solo en esas tarjetas; resto de vistas sin cambios).
- [ ] Publicar en bzgfantasy.app los cambios ya verificados en la vista previa (portada con última jornada cerrada, selector de jornadas en Mi equipo, tarjetas del selector).
- [x] Fichas visuales por rareza: las tres plantillas gráficas existentes se reutilizan en Mis jugadores y el selector de Equipo.
- [ ] Nora Aretxaga y Mario López tienen sus fotos guardadas como .jpeg pero su ficha apunta a .png: se ven con el marcador de reserva. Fuera del alcance actual, se corregirá si se pide.


- [x] Compatibilidad PNG/WebP, prioridad WebP y reserva común/placeholder (formatos, MIME y fallos verificados con respuestas locales simuladas; ficha real carga; sin escrituras reales).

- [x] Fondo de fotos con degradado y logo; fotos por rareza en huecos y selección de plantilla (verificado sin guardar alineaciones; cuenta actual sin fotos coincidentes, carga comprobada con respuesta local simulada).

- [x] Traducir Misiones al euskera y configurar tutorial, Federación y web BZG como las tres primeras misiones.
- [x] Dar a cada cuenta nueva 3 sobres normales y 1 premium.
# Roadmap
- [x] Mini-tutorial guiado para nuevas visitas, usuarios y administración
- [ ] Viernes: reiniciar sobres/cartas de usuarios como recién registrados (esperando aviso del usuario)
- [x] BZG Berde (senior femenino) con 15 jugadoras
- [x] Ficha jugador: desempeño por jornada + total (datos reales)
- [x] Web en euskera por defecto + ESP, acceso en panel lateral
- [ ] Traducir página de nueva contraseña y panel de admin
- [ ] Conectar Inicio, Partidos y ranking de jugadores a datos reales
- [ ] Resto de equipos y entrenadores reales
- [x] Listado de jugadores/entrenadores por equipo con datos que faltan
- [x] Inicio: las 6 clasificaciones tienen todo el rectángulo clicable (igual que los partidos), no solo el nombre.
- [x] Inicio «Jugador/a de la jornada»: solo la ficha completa (nombre, equipo, rareza y puntos ya van dentro); quitados los textos duplicados de fuera.
- [x] Móvil: «Mis jugadores» y el selector de la alineación muestran 2 fichas por fila (3 en pantalla mayor); texto compactado para que nada se corte ni se solape; comprobado a 375 px y 1280 px sin tocar cálculos.
- [x] Equipo: quitado el botón «Todos/Total» del historial de jornadas; solo se ve una jornada cada vez (la más reciente al entrar) y se cambia pulsando J1, J2…; comprobado con sesión real sin tocar datos.
- Security: player card photo downloads not tied to owner (fix)
- [x] Gorro navideño automático: se pone el 24 dic 00:00 y se quita el 7 ene 00:00 (hora de Madrid) solo, sin recargar; 5 pruebas de horario correctas.
- [ ] Comprobar el gorro en periodo real (24 dic–6 ene): verificar que aparece solo el 24 dic y desaparece solo el 7 ene, con la sesión y las fotos reales.
- [x] Barra lateral de perfil (estilo X) con logros y banners; el banner elegido se ve en la clasificación de usuarios y al abrir una alineación. Sin tablas nuevas.
- [x] Los 28 logros tienen imagen: 19 recortes de la hoja y 7 versiones con nombre de equipo subidos al almacenamiento privado (800×160 WebP); Debut y Todo el club existentes conservados. Las 28 imágenes cargan en la barra lateral con la cuenta de pruebas.
- [x] 28 logros del documento REGLAS_GENERALES guardados y calculados hacia atrás; sustituyen a los 9 iniciales. Recuentos comprobados contra las alineaciones congeladas.
- [x] Admin → Gestión de logros: añadir, eliminar y subir banners (solo Super Admin; rechazo comprobado con la cuenta de pruebas).
- [ ] Probar añadir/eliminar logro y subir banner con sesión Super Admin: no hay sesión autorizada disponible.
- [ ] Confirmar con el usuario: logros de equipo por temporada, «En racha» solo con jornadas existentes, entrenadores fuera de los logros de equipo.

- [x] Código olentzero del 25/12/2026: canje único, sobre separado 2 comunes + 1 rara y tres cartas nuevas comprobadas con lovable; revelado y bloqueo sin saldo correctos, sobres habituales intactos.

- [x] Inocentada 28/12/2026: un cambio visual por minuto desde las 08:00 Madrid, 214 eventos separados de nombre/foto con referencia exclusiva al jugador Adrian; gorros ocultos todo el día y restauración a las 00:00 del 29 sin recargar. 70 pruebas correctas y fichas, Equipo, Colección, Inicio, Rankings, Equipos, Temporadas y Desempeño comprobados; sin escrituras reales. Administración intacta; prueba visual admin no realizada sin sesión autorizada.
- [x] Código `inocente` del 28 de diciembre: sobre especial con una carta legendaria aleatoria asegurada, un canje por usuario; 5 comprobaciones de navegador y 5 de horarios correctas, 71 pruebas del proyecto y compilación sin errores.
