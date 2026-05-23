(function (root) {
  // 最小堆优先队列：priority 越小，越早被 pop 出来。
  // Dijkstra 和 A* 都需要反复取出“当前最优先”的格子。
  class PriorityQueue {
    constructor() {
      this.items = [];
    }

    get size() {
      return this.items.length;
    }

    isEmpty() {
      return this.items.length === 0;
    }

    push(value, priority) {
      const node = { value, priority };
      this.items.push(node);
      // 新节点先放到末尾，再向上调整，恢复最小堆性质。
      this.#bubbleUp(this.items.length - 1);
    }

    pop() {
      if (this.items.length === 0) {
        return undefined;
      }

      const top = this.items[0];
      const last = this.items.pop();
      if (this.items.length > 0) {
        // 用末尾节点补到堆顶，再向下调整，恢复最小堆性质。
        this.items[0] = last;
        this.#sinkDown(0);
      }
      return top.value;
    }

    #bubbleUp(index) {
      while (index > 0) {
        const parent = Math.floor((index - 1) / 2);
        // 父节点优先级已经更小，说明堆性质成立。
        if (this.items[parent].priority <= this.items[index].priority) {
          break;
        }
        this.#swap(parent, index);
        index = parent;
      }
    }

    #sinkDown(index) {
      while (true) {
        const left = index * 2 + 1;
        const right = index * 2 + 2;
        let smallest = index;

        // 在当前节点、左孩子、右孩子中找到优先级最小者。
        if (left < this.items.length && this.items[left].priority < this.items[smallest].priority) {
          smallest = left;
        }
        if (right < this.items.length && this.items[right].priority < this.items[smallest].priority) {
          smallest = right;
        }
        if (smallest === index) {
          break;
        }

        this.#swap(index, smallest);
        index = smallest;
      }
    }

    #swap(a, b) {
      const temp = this.items[a];
      this.items[a] = this.items[b];
      this.items[b] = temp;
    }
  }

  root.GraphPathPriorityQueue = PriorityQueue;
  if (typeof module !== "undefined") {
    module.exports = PriorityQueue;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
