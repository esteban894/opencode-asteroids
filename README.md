# Asteroids

Clon del clásico arcade **Asteroids** implementado en canvas HTML5 puro, sin dependencias ni bundler.

## Descripción

Nave espacial en un campo de asteroides con envolvimiento de bordes (el espacio es toroidal). Destruye asteroides para sumar puntos: los grandes se parten en medianos, los medianos en pequeños. Incluye power-ups especiales y tipos de asteroides únicos como la estrella fugaz.

## Tecnologías

- **HTML5 Canvas** — renderizado 2D
- **JavaScript (ES6+)** — lógica del juego en un solo archivo `game.js`
- Sin frameworks, sin bundler, sin dependencias

## Cómo correr

Abre `index.html` directamente en el navegador (doble clic), o usa un servidor local:

```bash
npx serve .
```

Luego visita `http://localhost:3000`.

## Controles

| Tecla     | Acción                  |
| --------- | ----------------------- |
| `←` `→`   | Rotar nave              |
| `↑`       | Propulsar               |
| `Espacio` | Disparar                |
| `C`       | Cambiar skin de la nave |

## Puntuación

| Asteroide                | Puntos |
| ------------------------ | ------ |
| Grande                   | 20     |
| Mediano                  | 50     |
| Pequeño                  | 100    |
| Estrella fugaz           | 300    |
| Estrella fugaz pequeña   | 150    |

## Características

- 3 vidas con invencibilidad temporal al reaparecer (parpadeo)
- Asteroides se parten en fragmentos más pequeños al ser destruidos
- Partículas de explosión al destruir asteroides
- Power-up **Velocidad**: al destruir asteroides puede soltarse un rayo cian que duplica el empuje de la nave durante 5 segundos. El efecto se cancela si la nave es destruida.
- Power-up **Disparo triple**: al destruir asteroides puede soltarse un icono magenta de tres líneas en abanico que hace que la nave dispare tres balas en abanico (±12°) durante 5 segundos. El efecto se cancela si la nave es destruida.
- Power-up **Escudo**: al destruir asteroides también puede soltarse un blasón verde que envuelve la nave en una burbuja durante 6 segundos. Los asteroides y estrellas fugaces que tocan la burbuja se destruyen como si les dispararas: suman sus puntos y se parten en fragmentos. El efecto se conserva al pasar de nivel.
- Puede haber hasta tres power-ups en pantalla a la vez, uno de cada tipo.
- **Estrella fugaz**: cada cierto tiempo (10 s de base, con una variación del ±20 % sorteada por nivel) aparece un cometa dorado con forma de gota, mucho más rápido que los asteroides. Un aviso de 2 segundos señala el borde por el que entrará. Si no lo destruyes, desaparece a los 6 s; al hacerlo se parte en dos estrellas fugaces pequeñas, que desaparecen a los 4 s. Ambas destruyen la nave al chocar.
- **Skins**: 5 diseños de nave (Clásica, Caza, Delta, Dardo y Estrella), cada uno con su silueta y color. Se alternan con `C` en cualquier momento, incluso en plena partida, y la elección se recuerda al reabrir el juego. Solo cambian la apariencia: la nave se comporta igual con todas.
