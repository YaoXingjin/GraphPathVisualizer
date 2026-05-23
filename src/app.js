(function (root) {
  const gridApi = root.GraphPathGrid;
  const algorithms = root.GraphPathAlgorithms;
  const Visualizer = root.GraphPathVisualizer;

  const state = {
    grid: gridApi.createGrid(),
    activeTool: "plain",
    activeAlgorithm: "bfs",
    isPointerDown: false,
    isRunning: false,
    currentRun: null
  };

  const elements = {
    grid: document.querySelector("#grid"),
    status: document.querySelector("#run-status"),
    startButton: document.querySelector("#start-button"),
    stopButton: document.querySelector("#stop-button"),
    clearButton: document.querySelector("#clear-button"),
    randomButton: document.querySelector("#random-button"),
    resetButton: document.querySelector("#reset-button"),
    speedRange: document.querySelector("#speed-range"),
    tipsText: document.querySelector("#tips-text"),
    stats: {
      algorithm: document.querySelector("#stat-algorithm"),
      found: document.querySelector("#stat-found"),
      visited: document.querySelector("#stat-visited"),
      steps: document.querySelector("#stat-steps"),
      cost: document.querySelector("#stat-cost"),
      time: document.querySelector("#stat-time")
    }
  };

  const visualizer = new Visualizer(elements.grid, elements.status);
  const tips = [
    "BFS 找步数最少路径；带权地图上不一定总代价最低。",
    "Dijkstra 总是扩展当前总代价最低的节点。",
    "A* = Dijkstra + 曼哈顿距离启发，通常访问更少节点。",
    "随机地图后，手动画一条 S -> E 通道，再比较 Dijkstra 和 A*。",
    "草地、泥地、水域会提高通行代价；障碍不可通行。",
    "搜索过程中可点击“中断”，停止动画后继续调整地图。",
    "先跑 BFS，再切到 Dijkstra 或 A*，对比路径总代价。"
  ];
  let tipIndex = 0;

  function init() {
    bindControls();
    visualizer.renderGrid(state.grid, handlePaintCell);
    updateStats(null);
    startTips();
  }

  function bindControls() {
    document.querySelectorAll("input[name='tool']").forEach((input) => {
      input.addEventListener("change", () => {
        state.activeTool = input.value;
      });
    });

    document.querySelectorAll("input[name='algorithm']").forEach((input) => {
      input.addEventListener("change", () => {
        state.activeAlgorithm = input.value;
        updateStats(null);
      });
    });

    document.addEventListener("pointerup", () => {
      state.isPointerDown = false;
    });

    elements.startButton.addEventListener("click", runSearch);
    elements.stopButton.addEventListener("click", stopSearch);
    elements.clearButton.addEventListener("click", clearSearch);
    elements.randomButton.addEventListener("click", randomize);
    elements.resetButton.addEventListener("click", resetGrid);
  }

  function handlePaintCell(event, cell) {
    if (state.isRunning) {
      return;
    }
    if (event.type === "pointerdown") {
      state.isPointerDown = true;
    }
    if (!state.isPointerDown) {
      return;
    }

    const position = { row: cell.row, col: cell.col };
    if (state.activeTool === "start") {
      gridApi.setStart(state.grid, position);
    } else if (state.activeTool === "end") {
      gridApi.setEnd(state.grid, position);
    } else {
      gridApi.setTerrain(state.grid, position, state.activeTool);
    }
    visualizer.clearSearchMarks(state.grid);
    updateStats(null);
  }

  async function runSearch() {
    if (state.isRunning) {
      return;
    }

    state.isRunning = true;
    state.currentRun = { cancelled: false };
    setRunningControls(true);
    const algorithm = selectedAlgorithm();
    const result = algorithm(state.grid);
    updateStats(result);
    const animation = await visualizer.animateResult(
      state.grid,
      result,
      speedToDelayMs(),
      () => state.currentRun?.cancelled === true
    );
    if (animation.cancelled) {
      updateStats({ ...result, cancelled: true });
    }
    state.isRunning = false;
    state.currentRun = null;
    setRunningControls(false);
  }

  function stopSearch() {
    if (!state.isRunning || !state.currentRun) {
      return;
    }
    state.currentRun.cancelled = true;
    visualizer.setStatus("正在中断");
    elements.stopButton.disabled = true;
  }

  function selectedAlgorithm() {
    if (state.activeAlgorithm === "dijkstra") {
      return algorithms.dijkstra;
    }
    if (state.activeAlgorithm === "astar") {
      return algorithms.astar;
    }
    return algorithms.bfs;
  }

  function clearSearch() {
    if (state.isRunning) {
      return;
    }
    visualizer.clearSearchMarks(state.grid);
    visualizer.setStatus("已清空路径");
    updateStats(null);
  }

  function randomize() {
    if (state.isRunning) {
      return;
    }
    gridApi.randomizeGrid(state.grid);
    visualizer.clearSearchMarks(state.grid);
    visualizer.setStatus("已生成随机地图");
    updateStats(null);
  }

  function resetGrid() {
    if (state.isRunning) {
      return;
    }
    state.grid = gridApi.createGrid();
    visualizer.renderGrid(state.grid, handlePaintCell);
    visualizer.setStatus("已重置地图");
    updateStats(null);
  }

  function updateStats(result) {
    elements.stats.algorithm.textContent = algorithmLabel(state.activeAlgorithm);
    if (!result) {
      elements.stats.found.textContent = "未运行";
      elements.stats.visited.textContent = "0";
      elements.stats.steps.textContent = "0";
      elements.stats.cost.textContent = "0";
      elements.stats.time.textContent = "0 ms";
      return;
    }

    if (result.cancelled) {
      elements.stats.found.textContent = "已中断";
    } else {
      elements.stats.found.textContent = result.found ? "找到路径" : "无路径";
    }
    elements.stats.visited.textContent = String(result.visitOrder.length);
    elements.stats.steps.textContent = String(result.steps);
    elements.stats.cost.textContent = result.found ? String(result.totalCost) : "∞";
    elements.stats.time.textContent = `${result.elapsedMs.toFixed(2)} ms`;
  }

  function algorithmLabel(value) {
    return {
      bfs: "BFS",
      dijkstra: "Dijkstra",
      astar: "A*"
    }[value];
  }

  function setRunningControls(isRunning) {
    elements.startButton.disabled = isRunning;
    elements.clearButton.disabled = isRunning;
    elements.randomButton.disabled = isRunning;
    elements.resetButton.disabled = isRunning;
    elements.stopButton.disabled = !isRunning;
  }

  function speedToDelayMs() {
    const slowestDelayMs = 80;
    const fastestDelayMs = 0.5;
    const speedPercent = Number(elements.speedRange.value) / 100;
    const logSlowest = Math.log(slowestDelayMs);
    const logFastest = Math.log(fastestDelayMs);
    return Math.exp(logSlowest + (logFastest - logSlowest) * speedPercent);
  }

  function startTips() {
    if (!elements.tipsText) {
      return;
    }
    elements.tipsText.textContent = tips[tipIndex];
    setInterval(() => {
      tipIndex = (tipIndex + 1) % tips.length;
      elements.tipsText.classList.remove("is-entering");
      elements.tipsText.classList.add("is-leaving");

      setTimeout(() => {
        elements.tipsText.textContent = tips[tipIndex];
        elements.tipsText.classList.remove("is-leaving");
        elements.tipsText.classList.add("is-entering");
      }, 180);
    }, 5200);
  }

  init();
})(window);
