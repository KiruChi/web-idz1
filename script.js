function Node(state, move, parent, g, h) {
    this.state = state;
    this.move = move;
    this.parent = parent;
    this.g = g;
    this.h = h;
    this.f = g + 2 * h;
}

function MinHeap() {
    this.items = [];
}

MinHeap.prototype.push = function (node) {
    this.items.push(node);
    var i = this.items.length - 1;

    while (i > 0) {
        var p = Math.floor((i - 1) / 2);
        if (this.items[i].f >= this.items[p].f) {
            break;
        }
        var tmp = this.items[i];
        this.items[i] = this.items[p];
        this.items[p] = tmp;
        i = p;
    }
};

MinHeap.prototype.pop = function () {
    if (this.items.length == 0) {
        return null;
    }
    if (this.items.length == 1) {
        return this.items.pop();
    }

    var minNode = this.items[0];
    this.items[0] = this.items.pop();
    var i = 0;

    while (true) {
        var l = 2 * i + 1;
        var r = 2 * i + 2;
        var min = i;

        if (l < this.items.length && this.items[l].f < this.items[min].f) {
            min = l;
        }
        if (r < this.items.length && this.items[r].f < this.items[min].f) {
            min = r;
        }
        if (min == i) {
            break;
        }

        var tmp = this.items[i];
        this.items[i] = this.items[min];
        this.items[min] = tmp;
        i = min;
    }

    return minNode;
};

MinHeap.prototype.isEmpty = function () {
    return this.items.length == 0;
};

function PuzzleGame() {
    var boardEl = document.getElementById("board");
    var statusEl = document.getElementById("status");
    var movesCountEl = document.getElementById("movesCount");

    var playManualBtn = document.getElementById("playManualBtn");
    var playBotBtn = document.getElementById("playBotBtn");
    var shuffleBtn = document.getElementById("shuffleBtn");

    var currentBoard = [];
    var movesCount = 0;
    var isManualMode = false;
    var botTimer = null;

    function isGoal(board) {
        for (var i = 0; i < 15; i++) {
            if (board[i] != i + 1) {
                return false;
            }
        }
        return board[15] == 0;
    }

    function isSolvable(board) {
        var inversions = 0;

        for (var i = 0; i < board.length; i++) {
            if (board[i] == 0) {
                continue;
            }
            for (var j = i + 1; j < board.length; j++) {
                if (board[j] != 0 && board[i] > board[j]) {
                    inversions++;
                }
            }
        }

        var zeroIndex = board.indexOf(0);
        var rowFromBottom = 4 - Math.floor(zeroIndex / 4);

        return (inversions + rowFromBottom) % 2 != 0;
    }

    function getManhattanDistance(board) {
        var dist = 0;

        for (var i = 0; i < board.length; i++) {
            var val = board[i];
            if (val == 0) {
                continue;
            }

            var row = Math.floor(i / 4);
            var col = i % 4;
            var targetIndex = val - 1;
            var targetRow = Math.floor(targetIndex / 4);
            var targetCol = targetIndex % 4;

            dist += Math.abs(row - targetRow) + Math.abs(col - targetCol);
        }

        return dist;
    }

    function getNextNodes(node) {
        var nodes = [];
        var zeroIndex = node.state.indexOf(0);
        var zeroRow = Math.floor(zeroIndex / 4);
        var zeroCol = zeroIndex % 4;

        var dirs = [
            { dr: -1, dc: 0 },
            { dr: 1, dc: 0 },
            { dr: 0, dc: -1 },
            { dr: 0, dc: 1 }
        ];

        for (var i = 0; i < dirs.length; i++) {
            var newRow = zeroRow + dirs[i].dr;
            var newCol = zeroCol + dirs[i].dc;

            if (newRow >= 0 && newRow < 4 && newCol >= 0 && newCol < 4) {
                var swapIndex = newRow * 4 + newCol;
                var newState = node.state.slice();
                var movedTile = newState[swapIndex];

                newState[zeroIndex] = movedTile;
                newState[swapIndex] = 0;

                var nextG = node.g + 1;
                var nextH = getManhattanDistance(newState);
                nodes.push(new Node(newState, movedTile, node, nextG, nextH));
            }
        }

        return nodes;
    }

    function reconstructPath(goalNode) {
        var path = [];
        var cur = goalNode;

        while (cur.parent != null) {
            path.push(cur.state);
            cur = cur.parent;
        }

        path.reverse();
        return path;
    }

    function solvePuzzle(startBoard) {
        var openQueue = new MinHeap();
        var visited = new Set();
        var maxVisited = 200000;

        var startH = getManhattanDistance(startBoard);
        var startNode = new Node(startBoard.slice(), null, null, 0, startH);
        openQueue.push(startNode);

        while (!openQueue.isEmpty()) {
            var cur = openQueue.pop();
            var curKey = cur.state.join(",");

            if (visited.has(curKey)) {
                continue;
            }
            visited.add(curKey);

            if (isGoal(cur.state)) {
                return reconstructPath(cur);
            }

            if (visited.size >= maxVisited) {
                return "LIMIT_EXCEEDED";
            }

            var nextNodes = getNextNodes(cur);
            for (var i = 0; i < nextNodes.length; i++) {
                var next = nextNodes[i];
                var nextKey = next.state.join(",");

                if (!visited.has(nextKey)) {
                    openQueue.push(next);
                }
            }
        }

        return null;
    }

    function generateRandomBoard() {
        var board = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0];

        for (var i = board.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = board[i];
            board[i] = board[j];
            board[j] = tmp;
        }

        return board;
    }

    function stopBot() {
        if (botTimer != null) {
            clearInterval(botTimer);
            botTimer = null;
        }
    }

    function handleManualMove(tileIndex) {
        if (!isManualMode) {
            return;
        }

        var zeroIndex = currentBoard.indexOf(0);
        var tileRow = Math.floor(tileIndex / 4);
        var tileCol = tileIndex % 4;
        var zeroRow = Math.floor(zeroIndex / 4);
        var zeroCol = zeroIndex % 4;

        var isAdjacent = Math.abs(tileRow - zeroRow) + Math.abs(tileCol - zeroCol) == 1;
        if (!isAdjacent) {
            return;
        }

        currentBoard[zeroIndex] = currentBoard[tileIndex];
        currentBoard[tileIndex] = 0;
        movesCount++;
        renderBoard();

        if (isGoal(currentBoard)) {
            isManualMode = false;
            statusEl.textContent = "Вітаю! Послідовність зібрано!";
            renderBoard();
        }
    }

    function renderBoard() {
        boardEl.innerHTML = "";
        movesCountEl.textContent = movesCount;

        for (var i = 0; i < currentBoard.length; i++) {
            var val = currentBoard[i];
            var tile = document.createElement("div");
            tile.classList.add("tile");

            if (val == 0) {
                tile.classList.add("empty");
            } 
            else {
                tile.textContent = val;
                if (isManualMode) {
                    tile.classList.add("clickable");
                    tile.dataset.index = i;
                    tile.addEventListener("click", function () {
                        handleManualMove(Number(this.dataset.index));
                    });
                }
            }

            boardEl.appendChild(tile);
        }
    }

    this.startBot = function () {
        stopBot();
        isManualMode = false;
        renderBoard();

        if (isGoal(currentBoard)) {
            statusEl.textContent = "Поле вже зібрано!";
            return;
        }

        if (!isSolvable(currentBoard)) {
            statusEl.textContent = "Цю позицію неможливо розв'язати!";
            return;
        }

        statusEl.textContent = "Бот шукає рішення...";

        setTimeout(function () {
            var path = solvePuzzle(currentBoard);

            if (path == "LIMIT_EXCEEDED") {
                statusEl.textContent = "Позиція занадто складна для чистого A* у браузері (перевищено ліміт станів). Натисніть 'Перегенерувати знову'.";
                return;
            }

            if (path == null) {
                statusEl.textContent = "Рішення не знайдено.";
                return;
            }

            statusEl.textContent = "Бот грає (знайдено ходів: " + path.length + ")...";
            var step = 0;

            botTimer = setInterval(function () {
                currentBoard = path[step];
                movesCount++;
                step++;
                renderBoard();

                if (step >= path.length) {
                    stopBot();
                    statusEl.textContent = "Бот успішно зібрав послідовність!";
                }
            }, 180);
        }, 50);
    };

    this.enableManualMode = function () {
        stopBot();

        if (isGoal(currentBoard)) {
            statusEl.textContent = "Поле вже зібрано!";
            return;
        }

        isManualMode = true;
        if (isSolvable(currentBoard)) {
            statusEl.textContent = "Режим гравця: натискайте на плитки біля порожньої.";
        } 
        else {
            statusEl.textContent = "Режим гравця (увага: ця позиція нерозв'язна!).";
        }
        renderBoard();
    };

    this.shuffle = function () {
        stopBot();
        isManualMode = false;
        currentBoard = generateRandomBoard();
        movesCount = 0;

        if (isSolvable(currentBoard)) {
            statusEl.textContent = "Нове поле згенеровано (розв'язне). Оберіть режим.";
        } 
        else {
            statusEl.textContent = "Нове поле згенеровано (нерозв'язне!).";
        }
        renderBoard();
    };

    this.init = function () {
        var self = this;

        playManualBtn.addEventListener("click", function () {
            self.enableManualMode();
        });

        playBotBtn.addEventListener("click", function () {
            self.startBot();
        });

        shuffleBtn.addEventListener("click", function () {
            self.shuffle();
        });

        currentBoard = generateRandomBoard();
        movesCount = 0;
        renderBoard();
        this.startBot();
    };
}

window.addEventListener("load", function () {
    var game = new PuzzleGame();
    game.init();
});