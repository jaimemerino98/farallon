# Farallón: la escuela sitiada

Juego 3D de supervivencia por rondas en una isla abierta. Eres aprendiz en una escuela de fareros con magia y los ahogados suben del mar. Pensado para el móvil en horizontal; también va en ordenador.

## Publicarlo en GitHub Pages

1. Crea un repositorio público y sube estos archivos a la raíz: `index.html`, `juego.js`, `red.js`, `three.min.js` y `README.md`.
2. En **Settings → Pages**, elige **Deploy from a branch**, rama `main`, carpeta `/ (root)`, y guarda.
3. En un par de minutos estará en `https://jaimemerino98.github.io/farallon/`.

No hay que compilar nada. En iPhone, abre la dirección en Safari y usa **Compartir → Añadir a pantalla de inicio** para jugar a pantalla completa.

## Jugar con amigos

De 2 a 4 jugadores, cada uno con su móvil y contra los malos.

1. Abre la página de GitHub, toca **Con amigos**, pon tu nombre y **Crear sala**.
2. Los demás escanean el QR o abren el enlace. Se puede entrar con la partida empezada.
3. Toca **Empezar**.

- El móvil que crea la sala lleva la partida: tiene que seguir abierto y con la pantalla encendida.
- Funciona por internet, con datos o wifi. Los móviles se encuentran por dos servicios públicos (EMQX y HiveMQ), con mensajes cifrados, y luego intentan conectarse directamente. Va más fluido con todos en la misma wifi.
- Cada uno tiene sus puntos, hechizos y mejoras. Puertas, lentes y faro son de todos.
- Si alguien cae, quédate a su lado 3 segundos para levantarle. Si no llegáis, vuelve en la próxima ronda. La partida acaba cuando caéis todos.
- Pasa el enlace solo a quien vaya a jugar.

### Todos contra todos

En la sala, quien la crea elige **Contra los ahogados** o **Todos contra todos**. En este modo no hay enemigos: gana quien llegue a 15 bajas o lleve más a los 8 minutos. Cada partida toca en un lugar de la isla, dentro de un círculo; fuera pierdes vida. Se ajusta en `DUELO`, al principio de `juego.js`.

## Controles

| Acción | Móvil | Ordenador |
| --- | --- | --- |
| Moverte | Pulgar izquierdo | WASD o flechas |
| Lanzar (apunta solo) | Mantén el botón amarillo | Espacio |
| Escarcha, Ascua, Trueno | Botones pequeños | 1, 2, 3 |
| Mirar | Desliza por la derecha | Arrastra el ratón |
| Comprar o abrir | Botón que aparece abajo | E |
| Ver el mapa | Toca el mapa redondo | M |
| Pausa y misiones | Botón de pausa | P o Esc |

## Dónde está cada cosa

- **Patio:** Ascua (600) y Caldo de roca, doble de vida (1500).
- **Embarcadero:** Cofre errante, hechizo al azar (950), y Segunda llama, una resurrección (1000).
- **Invernadero** (abrir 750): Té de liebre, más velocidad (1000).
- **Biblioteca** (abrir 1250): Trueno (1500).
- **Observatorio** (abrir 2000): Yunque astral, más daño (desde 2000), y Sirope de eco, hechizos más rápidos (1500).
- **Mina de ámbar:** Coraza, un tercio menos de daño (2000). **Molino:** Miel de brezo, curación rápida (1200). **Fuerte:** otro Cofre errante (950).
- **Internado, pueblo, mina, fuerte, granja y galeón** tienen habitaciones: entra por las puertas y el tejado se aparta.
- **12 arcones** repartidos por la isla dan puntos y hechizos.
- **Arcos de marea:** viaje rápido entre patio, pueblo, fuerte, molino e internado.
- **Objetivo:** hay una lente en cada recinto sellado. Con las tres, enciende el gran faro.
- Cada 5 rondas sale el Rector Ahogado. Cuando veas el círculo rojo, sal de él.

## Cambiar la dificultad

Al principio de `juego.js` están `AJUSTES`, `ARMAS`, `ESPECIALES` y `TIPOS`, con la vida, el daño y la velocidad de todo.

Usa [three.js](https://threejs.org) y qrcode-generator de Kazuhiko Arase (licencia MIT).
