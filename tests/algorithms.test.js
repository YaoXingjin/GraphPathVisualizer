const test = require("node:test");
const assert = require("node:assert/strict");

const gridApi = require("../src/grid.js");
require("../src/priority_queue.js");
const algorithms = require("../src/algorithms.js");

test("empty grid is solvable by all algorithms", () => {
  const grid = gridApi.createGrid(5, 5);
  grid.start = { row: 0, col: 0 };
  grid.end = { row: 4, col: 4 };

  for (const search of [algorithms.bfs, algorithms.dijkstra, algorithms.astar]) {
    const result = search(grid);
    assert.equal(result.found, true);
    assert.equal(result.steps, 8);
  }
});

test("blocked grid returns no path", () => {
  const grid = gridApi.createGrid(5, 5);
  grid.start = { row: 0, col: 0 };
  grid.end = { row: 4, col: 4 };
  for (let row = 0; row < 5; row += 1) {
    grid.cells[row][1].terrain = "wall";
  }

  for (const search of [algorithms.bfs, algorithms.dijkstra, algorithms.astar]) {
    const result = search(grid);
    assert.equal(result.found, false);
    assert.equal(result.path.length, 0);
  }
});

test("unit weights give the same path cost", () => {
  const grid = gridApi.createGrid(6, 6);
  grid.start = { row: 0, col: 0 };
  grid.end = { row: 5, col: 5 };

  const bfs = algorithms.bfs(grid);
  const dijkstra = algorithms.dijkstra(grid);
  const astar = algorithms.astar(grid);

  assert.equal(bfs.totalCost, dijkstra.totalCost);
  assert.equal(astar.totalCost, dijkstra.totalCost);
});

test("weighted grid makes Dijkstra and A* avoid expensive shortcut", () => {
  const grid = gridApi.createGrid(3, 5);
  grid.start = { row: 1, col: 0 };
  grid.end = { row: 1, col: 4 };
  grid.cells[1][1].terrain = "water";
  grid.cells[1][2].terrain = "water";
  grid.cells[1][3].terrain = "water";

  const bfs = algorithms.bfs(grid);
  const dijkstra = algorithms.dijkstra(grid);
  const astar = algorithms.astar(grid);

  assert.equal(bfs.found, true);
  assert.equal(dijkstra.found, true);
  assert.equal(astar.found, true);
  assert.equal(bfs.totalCost, 31);
  assert.equal(dijkstra.totalCost, 6);
  assert.equal(astar.totalCost, dijkstra.totalCost);
});

test("start equal to end returns zero-cost one-node path", () => {
  const grid = gridApi.createGrid(4, 4);
  grid.start = { row: 2, col: 2 };
  grid.end = { row: 2, col: 2 };

  for (const search of [algorithms.bfs, algorithms.dijkstra, algorithms.astar]) {
    const result = search(grid);
    assert.equal(result.found, true);
    assert.equal(result.path.length, 1);
    assert.equal(result.steps, 0);
    assert.equal(result.totalCost, 0);
  }
});
