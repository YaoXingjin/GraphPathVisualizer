(function (root) {
  const gridApi = root.GraphPathGrid || require("./grid.js");
  const PriorityQueue = root.GraphPathPriorityQueue || require("./priority_queue.js");

  // BFS：适合无权图最短路。在本项目的带权地图中，它只按“步数”搜索，
  // 因此保留为和 Dijkstra / A* 对比的基准算法。
  function bfs(grid) {
    const startedAt = performanceNow();
    const startKey = gridApi.keyOf(grid.start);
    const endKey = gridApi.keyOf(grid.end);
    // queue 保存即将扩展的格子；visited 防止同一个格子被重复入队。
    const queue = [grid.start];
    const visited = new Set([startKey]);
    // previous[next] = current，用于从终点反向回溯出完整路径。
    const previous = new Map();
    // visitOrder 记录搜索顺序，供可视化动画逐格播放。
    const visitOrder = [];

    if (startKey === endKey) {
      return buildResult(grid, previous, visitOrder, true, startedAt, 0);
    }

    while (queue.length > 0) {
      const current = queue.shift();
      visitOrder.push(current);

      if (gridApi.keyOf(current) === endKey) {
        const path = reconstructPath(previous, grid.start, grid.end);
        return buildResult(grid, previous, visitOrder, true, startedAt, pathCost(grid, path));
      }

      for (const next of gridApi.neighborsOf(grid, current)) {
        const nextKey = gridApi.keyOf(next);
        if (visited.has(nextKey)) {
          continue;
        }
        // BFS 第一次访问到某个节点时，已经得到到它的最少步数路径。
        visited.add(nextKey);
        previous.set(nextKey, current);
        queue.push(next);
      }
    }

    return buildResult(grid, previous, visitOrder, false, startedAt, Infinity);
  }

  // Dijkstra：适合所有边权非负的图。这里地形代价均为非负数，
  // 所以每次确定当前总代价最小的节点后，它的最短距离就不会再变。
  function dijkstra(grid) {
    const startedAt = performanceNow();
    const startKey = gridApi.keyOf(grid.start);
    const endKey = gridApi.keyOf(grid.end);
    // frontier 是最小堆优先队列，优先级为“从起点到该格子的当前最小总代价”。
    const frontier = new PriorityQueue();
    const previous = new Map();
    // distances 记录起点到每个格子的当前最优总代价。
    const distances = new Map([[startKey, 0]]);
    // settled 表示该格子的最短距离已经最终确定。
    const settled = new Set();
    const visitOrder = [];

    frontier.push(grid.start, 0);

    while (!frontier.isEmpty()) {
      const current = frontier.pop();
      const currentKey = gridApi.keyOf(current);
      if (settled.has(currentKey)) {
        continue;
      }
      settled.add(currentKey);
      visitOrder.push(current);

      if (currentKey === endKey) {
        return buildResult(grid, previous, visitOrder, true, startedAt, distances.get(endKey));
      }

      const currentDistance = distances.get(currentKey);
      for (const next of gridApi.neighborsOf(grid, current)) {
        const nextKey = gridApi.keyOf(next);
        // 进入 next 格子的代价由 next 的地形决定。
        const candidateDistance = currentDistance + gridApi.terrainCost(grid, next);
        // 松弛操作：如果经 current 到达 next 更便宜，就更新 next 的最优记录。
        if (candidateDistance < (distances.get(nextKey) ?? Infinity)) {
          distances.set(nextKey, candidateDistance);
          previous.set(nextKey, current);
          frontier.push(next, candidateDistance);
        }
      }
    }

    return buildResult(grid, previous, visitOrder, false, startedAt, Infinity);
  }

  // A*：在 Dijkstra 的累计代价 g(n) 上加入启发函数 h(n)。
  // 本项目只允许上下左右移动，曼哈顿距离不会高估真实代价，所以适合作为 h(n)。
  function astar(grid) {
    const startedAt = performanceNow();
    const startKey = gridApi.keyOf(grid.start);
    const endKey = gridApi.keyOf(grid.end);
    const frontier = new PriorityQueue();
    const previous = new Map();
    // gScore 记录从起点到某个格子的已知最小实际代价。
    const gScore = new Map([[startKey, 0]]);
    const closed = new Set();
    const visitOrder = [];

    // 优先级 f(n) = g(n) + h(n)。起点的 g 为 0。
    frontier.push(grid.start, heuristic(grid.start, grid.end));

    while (!frontier.isEmpty()) {
      const current = frontier.pop();
      const currentKey = gridApi.keyOf(current);
      if (closed.has(currentKey)) {
        continue;
      }
      closed.add(currentKey);
      visitOrder.push(current);

      if (currentKey === endKey) {
        return buildResult(grid, previous, visitOrder, true, startedAt, gScore.get(endKey));
      }

      for (const next of gridApi.neighborsOf(grid, current)) {
        const nextKey = gridApi.keyOf(next);
        const candidateG = gScore.get(currentKey) + gridApi.terrainCost(grid, next);
        if (candidateG < (gScore.get(nextKey) ?? Infinity)) {
          gScore.set(nextKey, candidateG);
          previous.set(nextKey, current);
          // 越可能接近终点、且累计代价越低的节点，会越早被扩展。
          frontier.push(next, candidateG + heuristic(next, grid.end));
        }
      }
    }

    return buildResult(grid, previous, visitOrder, false, startedAt, Infinity);
  }

  // 曼哈顿距离：在四方向网格中，从 a 到 b 至少需要的步数。
  function heuristic(a, b) {
    return Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
  }

  // previous 中存的是“当前格子从哪个格子走来”，因此要从终点一路反推到起点。
  function reconstructPath(previous, start, end) {
    const startKey = gridApi.keyOf(start);
    const path = [];
    let current = end;
    let currentKey = gridApi.keyOf(current);

    while (currentKey !== startKey) {
      path.push(current);
      current = previous.get(currentKey);
      if (!current) {
        return [];
      }
      currentKey = gridApi.keyOf(current);
    }

    path.push(start);
    path.reverse();
    return path;
  }

  // 路径总代价不包含起点，只统计进入后续格子的地形代价。
  function pathCost(grid, path) {
    if (path.length <= 1) {
      return 0;
    }
    return path.slice(1).reduce((sum, position) => sum + gridApi.terrainCost(grid, position), 0);
  }

  // 三种算法统一返回这个结构，方便 UI 层不用关心算法内部细节。
  function buildResult(grid, previous, visitOrder, found, startedAt, totalCost) {
    const path = found ? reconstructPath(previous, grid.start, grid.end) : [];
    return {
      found,
      visitOrder,
      path,
      steps: path.length > 0 ? path.length - 1 : 0,
      totalCost: found ? totalCost : Infinity,
      elapsedMs: performanceNow() - startedAt
    };
  }

  function performanceNow() {
    if (root.performance && typeof root.performance.now === "function") {
      return root.performance.now();
    }
    return Date.now();
  }

  root.GraphPathAlgorithms = { astar, bfs, dijkstra, heuristic, pathCost };
  if (typeof module !== "undefined") {
    module.exports = root.GraphPathAlgorithms;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
