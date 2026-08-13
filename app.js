(() => {
  "use strict";

  const SIZE = 9;
  const BOX = 3;

  /** ヒント数（残すマス数）。多いほどかんたん */
  const CLUES_BY_LEVEL = {
    1: 48,
    2: 42,
    3: 36,
    4: 30,
    5: 26,
  };

  const LEVEL_LABELS = {
    1: "かんたん",
    2: "やさしい",
    3: "ふつう",
    4: "むずかしい",
    5: "とてもむずかしい",
  };

  const menuScreen = document.getElementById("menu-screen");
  const gameScreen = document.getElementById("game-screen");
  const boardEl = document.getElementById("board");
  const subtitle = document.getElementById("subtitle");
  const toastEl = document.getElementById("toast");
  const resultOverlay = document.getElementById("result-overlay");
  const resultTitle = document.getElementById("result-title");
  const resultText = document.getElementById("result-text");
  const resultCard = resultOverlay.querySelector(".overlay__card");
  const appEl = document.querySelector(".app");
  const sideLevel = document.getElementById("side-level");

  let puzzle = emptyGrid();
  let solution = emptyGrid();
  let given = emptyGridBool();
  let wrong = emptyGridBool();
  let selected = null;
  let currentLevel = 3;
  let toastTimer = null;
  let finished = false;

  function emptyGrid() {
    return Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
  }

  function emptyGridBool() {
    return Array.from({ length: SIZE }, () => Array(SIZE).fill(false));
  }

  function cloneGrid(grid) {
    return grid.map((row) => row.slice());
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function isValid(grid, row, col, num) {
    for (let i = 0; i < SIZE; i++) {
      if (grid[row][i] === num || grid[i][col] === num) return false;
    }
    const br = Math.floor(row / BOX) * BOX;
    const bc = Math.floor(col / BOX) * BOX;
    for (let r = br; r < br + BOX; r++) {
      for (let c = bc; c < bc + BOX; c++) {
        if (grid[r][c] === num) return false;
      }
    }
    return true;
  }

  function findEmpty(grid) {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (grid[r][c] === 0) return [r, c];
      }
    }
    return null;
  }

  function solve(grid, randomize = true) {
    const pos = findEmpty(grid);
    if (!pos) return true;
    const [row, col] = pos;
    const nums = randomize
      ? shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])
      : [1, 2, 3, 4, 5, 6, 7, 8, 9];
    for (const num of nums) {
      if (!isValid(grid, row, col, num)) continue;
      grid[row][col] = num;
      if (solve(grid, randomize)) return true;
      grid[row][col] = 0;
    }
    return false;
  }

  function countSolutions(grid, limit = 2) {
    const pos = findEmpty(grid);
    if (!pos) return 1;
    const [row, col] = pos;
    let found = 0;
    for (let num = 1; num <= 9; num++) {
      if (!isValid(grid, row, col, num)) continue;
      grid[row][col] = num;
      found += countSolutions(grid, limit);
      grid[row][col] = 0;
      if (found >= limit) return found;
    }
    return found;
  }

  function generateComplete() {
    const grid = emptyGrid();
    solve(grid, true);
    return grid;
  }

  function digHoles(complete, clueCount) {
    const board = cloneGrid(complete);
    const positions = shuffle(
      Array.from({ length: SIZE * SIZE }, (_, i) => [Math.floor(i / SIZE), i % SIZE])
    );
    let remaining = SIZE * SIZE;
    const freeUntil = Math.max(clueCount + 10, clueCount);

    for (const [r, c] of positions) {
      if (remaining <= freeUntil) break;
      board[r][c] = 0;
      remaining--;
    }

    for (const [r, c] of positions) {
      if (remaining <= clueCount) break;
      if (board[r][c] === 0) continue;
      const backup = board[r][c];
      board[r][c] = 0;
      const copy = cloneGrid(board);
      if (countSolutions(copy, 2) !== 1) {
        board[r][c] = backup;
      } else {
        remaining--;
      }
    }
    return board;
  }

  function newPuzzle(level) {
    const complete = generateComplete();
    const clues = CLUES_BY_LEVEL[level] ?? 34;
    const start = digHoles(complete, clues);
    solution = complete;
    puzzle = cloneGrid(start);
    given = emptyGridBool();
    wrong = emptyGridBool();
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        given[r][c] = start[r][c] !== 0;
      }
    }
    selected = null;
    finished = false;
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.remove("is-hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add("is-hidden");
    }, 2200);
  }

  function showResult(ok) {
    resultTitle.textContent = ok ? "おめでとう" : "残念";
    resultText.textContent = ok ? "ぜんもんせいとうです" : "まちがっているマスがあります";
    resultTitle.classList.toggle("overlay__title--sad", !ok);
    resultCard.classList.toggle("overlay__card--sad", !ok);
    resultOverlay.classList.remove("is-hidden");
  }

  function hideResult() {
    resultOverlay.classList.add("is-hidden");
  }

  function renderBoard() {
    boardEl.innerHTML = "";
    const frag = document.createDocumentFragment();

    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "cell";
        cell.setAttribute("role", "gridcell");
        cell.dataset.row = String(r);
        cell.dataset.col = String(c);
        cell.setAttribute(
          "aria-label",
          `${r + 1}行${c + 1}列${puzzle[r][c] ? ` ${puzzle[r][c]}` : " 空白"}`
        );

        const value = puzzle[r][c];
        cell.textContent = value ? String(value) : "";

        if (given[r][c]) cell.classList.add("cell--given");
        else if (value) cell.classList.add("cell--user");

        if (selected && selected[0] === r && selected[1] === c) {
          cell.classList.add("cell--selected");
        } else if (
          selected &&
          value &&
          puzzle[selected[0]][selected[1]] === value
        ) {
          cell.classList.add("cell--same");
        }

        if (wrong[r][c]) {
          cell.classList.add("cell--conflict");
        }

        cell.addEventListener("click", () => selectCell(r, c));
        frag.appendChild(cell);
      }
    }

    boardEl.appendChild(frag);
  }

  function selectCell(row, col) {
    if (finished) return;
    selected = [row, col];
    renderBoard();
  }

  function placeNumber(num) {
    if (finished || !selected) {
      if (!selected && !finished) showToast("マスを選んでください");
      return;
    }
    const [r, c] = selected;
    if (given[r][c]) {
      showToast("この数字はかえられません");
      return;
    }
    puzzle[r][c] = num;
    wrong[r][c] = false;
    renderBoard();
  }

  function submitAnswer() {
    if (finished) return;

    let allCorrect = true;
    wrong = emptyGridBool();

    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (given[r][c]) continue;
        if (puzzle[r][c] !== solution[r][c]) {
          wrong[r][c] = true;
          allCorrect = false;
        }
      }
    }

    renderBoard();

    if (allCorrect) {
      finished = true;
      selected = null;
      showResult(true);
    } else {
      showResult(false);
    }
  }

  function fillAnswer() {
    if (finished) return;
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        puzzle[r][c] = solution[r][c];
      }
    }
    wrong = emptyGridBool();
    renderBoard();
    showToast("正解を入れました");
  }

  function resetInputs() {
    if (finished) return;
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (!given[r][c]) {
          puzzle[r][c] = 0;
          wrong[r][c] = false;
        }
      }
    }
    selected = null;
    renderBoard();
    showToast("入力を消しました");
  }

  function showMenu() {
    finished = false;
    hideResult();
    appEl.classList.remove("app--playing");
    gameScreen.classList.add("is-hidden");
    menuScreen.classList.remove("is-hidden");
    subtitle.textContent = "むずかしさを選んでください";
  }

  function startGame(level) {
    currentLevel = level;
    const label = LEVEL_LABELS[level];
    subtitle.textContent = label;
    sideLevel.textContent = label;
    appEl.classList.add("app--playing");
    menuScreen.classList.add("is-hidden");
    gameScreen.classList.remove("is-hidden");
    hideResult();
    boardEl.innerHTML = "";
    showToast("もんだいをつくっています…");

    requestAnimationFrame(() => {
      setTimeout(() => {
        newPuzzle(level);
        renderBoard();
        toastEl.classList.add("is-hidden");
      }, 30);
    });
  }

  document.querySelectorAll(".diff-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      startGame(Number(btn.dataset.level));
    });
  });

  document.querySelectorAll(".pad__btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      placeNumber(Number(btn.dataset.num));
    });
  });

  document.getElementById("btn-menu").addEventListener("click", showMenu);
  document.getElementById("btn-submit").addEventListener("click", submitAnswer);
  document.getElementById("btn-reset").addEventListener("click", resetInputs);
  document.getElementById("btn-fill-answer").addEventListener("click", fillAnswer);
  document.getElementById("btn-result-ok").addEventListener("click", () => {
    if (finished) {
      showMenu();
    } else {
      hideResult();
    }
  });
  document.getElementById("btn-new").addEventListener("click", () => {
    startGame(currentLevel);
  });

  document.addEventListener("keydown", (e) => {
    if (gameScreen.classList.contains("is-hidden") || finished) return;
    if (e.key >= "1" && e.key <= "9") {
      placeNumber(Number(e.key));
    } else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") {
      placeNumber(0);
    } else if (selected && e.key.startsWith("Arrow")) {
      e.preventDefault();
      let [r, c] = selected;
      if (e.key === "ArrowUp") r = Math.max(0, r - 1);
      if (e.key === "ArrowDown") r = Math.min(8, r + 1);
      if (e.key === "ArrowLeft") c = Math.max(0, c - 1);
      if (e.key === "ArrowRight") c = Math.min(8, c + 1);
      selectCell(r, c);
    }
  });
})();
