(function (root) {
  const gridApi = root.GraphPathGrid;

  class Visualizer {
    constructor(gridElement, statusElement) {
      this.gridElement = gridElement;
      this.statusElement = statusElement;
      this.cellElements = new Map();
      this.activeAnimations = [];
    }

    renderGrid(grid, onPaintCell) {
      this.gridElement.innerHTML = "";
      this.gridElement.style.setProperty("--grid-size", grid.cols);
      this.cellElements.clear();

      for (const row of grid.cells) {
        for (const cell of row) {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "cell";
          button.dataset.row = String(cell.row);
          button.dataset.col = String(cell.col);
          button.setAttribute("aria-label", `第 ${cell.row + 1} 行第 ${cell.col + 1} 列`);
          button.addEventListener("pointerdown", (event) => onPaintCell(event, cell));
          button.addEventListener("pointerenter", (event) => onPaintCell(event, cell));
          this.gridElement.appendChild(button);
          this.cellElements.set(gridApi.keyOf(cell), button);
        }
      }

      this.paintGrid(grid);
    }

    paintGrid(grid) {
      for (const row of grid.cells) {
        for (const cell of row) {
          const element = this.cellElements.get(gridApi.keyOf(cell));
          element.className = `cell terrain-${cell.terrain}`;
          element.textContent = "";
          if (gridApi.samePosition(cell, grid.start)) {
            element.classList.add("is-start");
            element.textContent = "S";
          } else if (gridApi.samePosition(cell, grid.end)) {
            element.classList.add("is-end");
            element.textContent = "E";
          }
        }
      }
    }

    clearSearchMarks(grid) {
      for (const element of this.cellElements.values()) {
        element.classList.remove("is-visited", "is-frontier", "is-path");
      }
      this.paintGrid(grid);
    }

    async animateResult(grid, result, delayMs, shouldStop = () => false) {
      this.clearSearchMarks(grid);
      this.setStatus("搜索中");

      for (const position of result.visitOrder) {
        if (shouldStop()) {
          this.setStatus("已中断");
          return { cancelled: true };
        }
        if (!this.#canMark(grid, position)) {
          continue;
        }
        const element = this.cellElements.get(gridApi.keyOf(position));
        element.classList.add("is-visited");
        await sleep(delayMs);
      }

      if (result.found) {
        for (const position of result.path) {
          if (shouldStop()) {
            this.setStatus("已中断");
            return { cancelled: true };
          }
          if (!this.#canMark(grid, position)) {
            continue;
          }
          const element = this.cellElements.get(gridApi.keyOf(position));
          element.classList.remove("is-visited");
          element.classList.add("is-path");
          await sleep(delayMs);
        }
        this.setStatus("已找到路径");
      } else {
        this.setStatus("没有可达路径");
      }

      return { cancelled: false };
    }

    setStatus(text) {
      this.statusElement.textContent = text;
    }

    #canMark(grid, position) {
      return !gridApi.samePosition(position, grid.start) && !gridApi.samePosition(position, grid.end);
    }
  }

  function sleep(ms) {
    return new Promise((resolve) => {
      const id = setTimeout(resolve, ms);
      root.GraphPathAnimationTimers = root.GraphPathAnimationTimers || [];
      root.GraphPathAnimationTimers.push(id);
    });
  }

  root.GraphPathVisualizer = Visualizer;
})(window);
