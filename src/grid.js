(function (root) {
  const GRID_SIZE = 25;

  // 地形表：cost 表示进入该格子的代价。wall 的代价视为无穷大，
  // 实际搜索时会直接把 wall 当作不可通行节点过滤掉。
  const TERRAINS = {
    plain: { cost: 1, label: "普通" },
    grass: { cost: 2, label: "草地" },
    mud: { cost: 5, label: "泥地" },
    water: { cost: 10, label: "水域" },
    wall: { cost: Infinity, label: "障碍" }
  };

  // 创建二维网格。cells[row][col] 是一个格子节点，
  // 每个节点记录自己的行列坐标和当前地形。
  function createGrid(rows = GRID_SIZE, cols = GRID_SIZE) {
    const cells = [];
    for (let row = 0; row < rows; row += 1) {
      const line = [];
      for (let col = 0; col < cols; col += 1) {
        line.push({ row, col, terrain: "plain" });
      }
      cells.push(line);
    }

    return {
      rows,
      cols,
      cells,
      start: { row: 2, col: 2 },
      end: { row: rows - 3, col: cols - 3 }
    };
  }

  // 深拷贝网格数据，避免测试或算法比较时相互影响。
  function cloneGrid(grid) {
    return {
      rows: grid.rows,
      cols: grid.cols,
      start: { ...grid.start },
      end: { ...grid.end },
      cells: grid.cells.map((row) => row.map((cell) => ({ ...cell })))
    };
  }

  function keyOf(position) {
    return `${position.row},${position.col}`;
  }

  function samePosition(a, b) {
    return a.row === b.row && a.col === b.col;
  }

  function inBounds(grid, position) {
    return position.row >= 0 && position.row < grid.rows && position.col >= 0 && position.col < grid.cols;
  }

  function getCell(grid, position) {
    if (!inBounds(grid, position)) {
      return undefined;
    }
    return grid.cells[position.row][position.col];
  }

  function isWalkable(grid, position) {
    const cell = getCell(grid, position);
    return Boolean(cell) && cell.terrain !== "wall";
  }

  // 起点本身不需要“进入”，所以代价记为 0；其他格子按地形收费。
  function terrainCost(grid, position) {
    if (samePosition(position, grid.start)) {
      return 0;
    }
    const cell = getCell(grid, position);
    return cell ? TERRAINS[cell.terrain].cost : Infinity;
  }

  function neighborsOf(grid, position) {
    // 只允许上下左右四个方向移动，不允许斜向移动。
    const directions = [
      { row: -1, col: 0 },
      { row: 0, col: 1 },
      { row: 1, col: 0 },
      { row: 0, col: -1 }
    ];

    return directions
      .map((direction) => ({ row: position.row + direction.row, col: position.col + direction.col }))
      .filter((next) => inBounds(grid, next) && isWalkable(grid, next));
  }

  function setTerrain(grid, position, terrain) {
    // 起点和终点不能被普通绘制操作覆盖，否则搜索入口会丢失。
    if (!inBounds(grid, position) || samePosition(position, grid.start) || samePosition(position, grid.end)) {
      return false;
    }
    grid.cells[position.row][position.col].terrain = terrain;
    return true;
  }

  function setStart(grid, position) {
    if (!inBounds(grid, position) || samePosition(position, grid.end)) {
      return false;
    }
    grid.cells[position.row][position.col].terrain = "plain";
    grid.start = { ...position };
    return true;
  }

  function setEnd(grid, position) {
    if (!inBounds(grid, position) || samePosition(position, grid.start)) {
      return false;
    }
    grid.cells[position.row][position.col].terrain = "plain";
    grid.end = { ...position };
    return true;
  }

  function randomizeGrid(grid) {
    // 随机地图使用固定概率，保证多数格子可通行，同时保留足够障碍和带权地形。
    const weightedTerrains = [
      ["plain", 0.52],
      ["grass", 0.18],
      ["mud", 0.12],
      ["water", 0.08],
      ["wall", 0.10]
    ];

    for (const row of grid.cells) {
      for (const cell of row) {
        // 随机化不能覆盖起点和终点。
        if (samePosition(cell, grid.start) || samePosition(cell, grid.end)) {
          cell.terrain = "plain";
          continue;
        }
        const sample = Math.random();
        let acc = 0;
        for (const [terrain, probability] of weightedTerrains) {
          acc += probability;
          if (sample <= acc) {
            cell.terrain = terrain;
            break;
          }
        }
      }
    }
  }

  root.GraphPathGrid = {
    GRID_SIZE,
    TERRAINS,
    createGrid,
    cloneGrid,
    getCell,
    inBounds,
    isWalkable,
    keyOf,
    neighborsOf,
    randomizeGrid,
    samePosition,
    setEnd,
    setStart,
    setTerrain,
    terrainCost
  };

  if (typeof module !== "undefined") {
    module.exports = root.GraphPathGrid;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
