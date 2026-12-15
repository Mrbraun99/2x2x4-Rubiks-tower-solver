# 2×2×4 Rubik's Tower Solver <sup>[Live Demo](https://mrbraun99.github.io/2x2x4-Rubiks-tower-solver/)</sup>

Optimal Half-Turn Metric (HTM) solver and interactive 3D visualizer for the shape-shifting 2×2×4 Rubik's Tower. It also includes a custom editor where you can input the state of your physical tower, even in a shape-shifted form, and follow step-by-step instructions to solve it.

<br>

<img src="assets/gif/main.gif" alt="2x2x4 Rubik's Tower Solver demo" width="480" />

<br>

<table>
  <tr><td><strong>Domain</strong></td><td>State-Space Search, 3D Visualization</td></tr>
  <tr><td><strong>Algorithm</strong></td><td>IDA*, BFS Precomputation, Symmetry Reduction, Move Pruning</td></tr>
  <tr><td><strong>Data Structures</strong></td><td>Pattern Databases, Transition Tables, Depth-7 Endgame Lookup</td></tr>
  <tr><td><strong>Stack</strong></td><td>Vanilla JS, Three.js</td></tr>
</table>

<br>

## ⚙️ How It Works

1. **Normalize & Encode:** A scramble or custom-entered physical tower is aligned to a fixed inner core piece via BFS so whole-puzzle rotations don't duplicate search states.
2. **Guided Search (`IDA*`):** Precomputed transition tables apply turns in `O(1)`, while move-order pruning and two separate Pattern Databases (core and outer corners) cut down the search tree.
3. **Endgame Lookup:** Once within 7 moves of solved, tree search stops and reads the exact remaining sequence from a precomputed BFS endgame table.
